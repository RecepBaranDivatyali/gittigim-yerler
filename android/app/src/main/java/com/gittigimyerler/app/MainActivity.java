package com.gittigimyerler.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Dialog;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.InstallSourceInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Gravity;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.content.FileProvider;
import com.getcapacitor.BridgeActivity;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Comparator;
import java.util.Locale;
import java.util.UUID;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private static final int RC_GOOGLE_ACCOUNT_PICKER = 9001;
    private static final String GOOGLE_WEB_CLIENT_ID =
        "272484411443-ooum1jv00m9ih5do7s9htevmc0vrvn69.apps.googleusercontent.com";
    private static final String FIREBASE_REDIRECT_URI =
        "https://gezgin-app-c269d.firebaseapp.com/__/auth/handler";
    private static final String APP_ICON_PREFS_NAME = "roamo_app_icon_prefs";
    private static final String APP_ICON_KEY_DESIRED_VARIANT = "desired_variant";
    private static final String[] APP_ICON_VARIANTS = {
        "default",
        "sketch",
        "pixel",
        "neon",
        "vintage",
        "blueprint",
        "cutout"
    };
    private static final String[] APP_ICON_ALIASES = {
        ".LauncherDefault",
        ".LauncherSketch",
        ".LauncherPixel",
        ".LauncherNeon",
        ".LauncherVintage",
        ".LauncherBlueprint",
        ".LauncherCutout"
    };

    private Dialog oauthDialog;
    private GoogleSignInClient googleSignInClient;
    private OnBackPressedCallback backPressedCallback;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setupBackNavigation();
        attachNativeAuthBridge();
    }

    private void setupBackNavigation() {
        backPressedCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge != null && bridge.getWebView() != null) {
                    String js = "(function() { try { return window.__handleGezginBackButton ? window.__handleGezginBackButton() : 'exit'; } catch (e) { return 'exit'; } })()";
                    bridge.getWebView().evaluateJavascript(js, result -> runOnUiThread(() -> {
                        boolean consumed = false;
                        if (result != null) {
                            String clean = result.replace("\"", "").trim();
                            if ("consumed".equalsIgnoreCase(clean) || "true".equalsIgnoreCase(clean)) {
                                consumed = true;
                            }
                        }
                        if (!consumed) {
                            setEnabled(false);
                            getOnBackPressedDispatcher().onBackPressed();
                            setEnabled(true);
                        }
                    }));
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        };
        getOnBackPressedDispatcher().addCallback(this, backPressedCallback);
    }

    @Override
    public void onStart() {
        super.onStart();
        attachNativeAuthBridge();
    }

    private boolean suppressIconSwapForChildIntent = false;

    @Override
    public void onResume() {
        super.onResume();
        suppressIconSwapForChildIntent = false;
    }

    @Override
    public void onStop() {
        super.onStop();
        if (!isChangingConfigurations() && !suppressIconSwapForChildIntent) {
            applyPendingLauncherAliasIfNeeded();
        }
    }

    private void attachNativeAuthBridge() {
        try {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                WebView webView = this.bridge.getWebView();
                webView.removeJavascriptInterface("NativeAuthBridge");
                webView.addJavascriptInterface(new NativeAuthBridge(), "NativeAuthBridge");
                webView.removeJavascriptInterface("NativeFileBridge");
                webView.addJavascriptInterface(new NativeFileBridge(), "NativeFileBridge");
            }
        } catch (Exception ignored) {}
    }

    public class NativeFileBridge {

        private static final int MAX_IMAGE_BYTES = 15 * 1024 * 1024;
        private static final int MAX_TEXT_BYTES = 10 * 1024 * 1024;
        private static final long EXPORT_CACHE_TTL_MS = 60L * 60L * 1000L;
        private static final int EXPORT_CACHE_MAX_FILES = 10;

        @JavascriptInterface
        public String saveImageBase64(
            String base64OrDataUrl,
            String fileName,
            String mimeType,
            boolean openChooser
        ) {
            try {
                String safeMime = normalizeImageMime(mimeType);
                if (safeMime == null) {
                    return errorJson("UNSUPPORTED_IMAGE_MIME");
                }
                byte[] bytes = decodeBase64Payload(base64OrDataUrl, MAX_IMAGE_BYTES);
                if (bytes == null) {
                    return errorJson("INVALID_OR_OVERSIZED_IMAGE");
                }

                String safeName = sanitizeFileName(fileName, defaultNameForMime(safeMime));
                boolean savedToGallery = false;
                boolean openedChooser = false;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    savedToGallery = writeToMediaStore(
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                        Environment.DIRECTORY_PICTURES + "/Roamo",
                        safeName,
                        safeMime,
                        bytes
                    );
                }

                if (openChooser || Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                    openedChooser = writeCacheAndOpenChooser(bytes, safeName, safeMime, safeName);
                }

                if (!savedToGallery && !openedChooser) {
                    return errorJson("SAVE_IMAGE_FAILED");
                }

                JSONObject result = new JSONObject();
                result.put("ok", true);
                result.put("savedToGallery", savedToGallery);
                result.put("openedChooser", openedChooser);
                result.put("fileName", safeName);
                return result.toString();
            } catch (Exception e) {
                return errorJson("SAVE_IMAGE_EXCEPTION");
            }
        }

        @JavascriptInterface
        public String saveTextFile(
            String textContent,
            String fileName,
            String mimeType,
            boolean openChooser
        ) {
            try {
                String safeMime = normalizeTextMime(mimeType);
                if (safeMime == null) {
                    return errorJson("UNSUPPORTED_TEXT_MIME");
                }
                if (textContent == null || textContent.length() > MAX_TEXT_BYTES) {
                    return errorJson("INVALID_OR_OVERSIZED_TEXT");
                }
                byte[] bytes = textContent.getBytes(StandardCharsets.UTF_8);
                if (bytes.length > MAX_TEXT_BYTES) {
                    return errorJson("OVERSIZED_TEXT");
                }

                String safeName = sanitizeFileName(fileName, defaultNameForMime(safeMime));
                boolean savedToDownloads = false;
                boolean openedChooser = false;

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    savedToDownloads = writeToMediaStore(
                        MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                        Environment.DIRECTORY_DOWNLOADS + "/Roamo",
                        safeName,
                        safeMime,
                        bytes
                    );
                }

                if (openChooser || Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                    openedChooser = writeCacheAndOpenChooser(bytes, safeName, safeMime, safeName);
                }

                if (!savedToDownloads && !openedChooser) {
                    return errorJson("SAVE_TEXT_FAILED");
                }

                JSONObject result = new JSONObject();
                result.put("ok", true);
                result.put("savedToDownloads", savedToDownloads);
                result.put("openedChooser", openedChooser);
                result.put("fileName", safeName);
                return result.toString();
            } catch (Exception e) {
                return errorJson("SAVE_TEXT_EXCEPTION");
            }
        }

        @JavascriptInterface
        public String shareFileBase64(
            String base64OrDataUrl,
            String fileName,
            String mimeType,
            String shareTitle
        ) {
            try {
                String safeMime = normalizeAllowedMime(mimeType);
                if (safeMime == null) {
                    return errorJson("UNSUPPORTED_MIME");
                }
                int maxBytes = isImageMime(safeMime) ? MAX_IMAGE_BYTES : MAX_TEXT_BYTES;
                byte[] bytes = decodeBase64Payload(base64OrDataUrl, maxBytes);
                if (bytes == null) {
                    return errorJson("INVALID_OR_OVERSIZED_PAYLOAD");
                }

                String safeName = sanitizeFileName(fileName, defaultNameForMime(safeMime));
                String title = sanitizeShareTitle(shareTitle, safeName);
                boolean openedChooser = writeCacheAndOpenChooser(bytes, safeName, safeMime, title);
                if (!openedChooser) {
                    return errorJson("SHARE_FAILED");
                }

                JSONObject result = new JSONObject();
                result.put("ok", true);
                result.put("openedChooser", true);
                result.put("fileName", safeName);
                return result.toString();
            } catch (Exception e) {
                return errorJson("SHARE_EXCEPTION");
            }
        }

        private String sanitizeFileName(String raw, String fallback) {
            String safeFallback = (fallback != null && !fallback.isEmpty()) ? fallback : "roamo-export";
            if (raw == null) {
                return safeFallback;
            }
            String base = raw.replace('\\', '/');
            int slashIdx = base.lastIndexOf('/');
            if (slashIdx >= 0) {
                base = base.substring(slashIdx + 1);
            }
            base = base.replaceAll("[\\x00-\\x1F\\x7F]", "");
            while (base.contains("..")) {
                base = base.replace("..", "");
            }
            base = base.replaceAll("[^a-zA-Z0-9._-]", "");
            base = base.replaceAll("^\\.+", "");
            if (base.length() > 80) {
                int dotIdx = base.lastIndexOf('.');
                if (dotIdx > 0 && dotIdx > base.length() - 12) {
                    String ext = base.substring(dotIdx);
                    int maxNameLen = Math.max(1, 80 - ext.length());
                    base = base.substring(0, Math.min(dotIdx, maxNameLen)) + ext;
                } else {
                    base = base.substring(0, 80);
                }
            }
            if (base.isEmpty()) {
                return safeFallback;
            }
            return base;
        }

        private String sanitizeShareTitle(String rawTitle, String fallback) {
            if (rawTitle == null) {
                return fallback;
            }
            String cleaned = rawTitle.replaceAll("[\\x00-\\x1F\\x7F]", " ").trim();
            if (cleaned.isEmpty()) {
                return fallback;
            }
            return cleaned.length() > 80 ? cleaned.substring(0, 80) : cleaned;
        }

        private String normalizeImageMime(String mimeType) {
            if (mimeType == null) {
                return null;
            }
            String normalized = mimeType.trim().toLowerCase(Locale.ROOT);
            switch (normalized) {
                case "image/png":
                case "image/jpeg":
                case "image/webp":
                    return normalized;
                default:
                    return null;
            }
        }

        private String normalizeTextMime(String mimeType) {
            if (mimeType == null) {
                return null;
            }
            String normalized = mimeType.trim().toLowerCase(Locale.ROOT);
            switch (normalized) {
                case "application/json":
                case "text/plain":
                    return normalized;
                default:
                    return null;
            }
        }

        private String normalizeAllowedMime(String mimeType) {
            String img = normalizeImageMime(mimeType);
            return img != null ? img : normalizeTextMime(mimeType);
        }

        private boolean isImageMime(String mimeType) {
            return (
                "image/png".equals(mimeType) ||
                "image/jpeg".equals(mimeType) ||
                "image/webp".equals(mimeType)
            );
        }

        private String defaultNameForMime(String mimeType) {
            switch (mimeType) {
                case "image/png":
                    return "roamo-export.png";
                case "image/jpeg":
                    return "roamo-export.jpg";
                case "image/webp":
                    return "roamo-export.webp";
                case "application/json":
                    return "roamo-backup.json";
                case "text/plain":
                    return "roamo-export.txt";
                default:
                    return "roamo-export";
            }
        }

        private byte[] decodeBase64Payload(String base64OrDataUrl, int maxDecodedBytes) {
            if (base64OrDataUrl == null) {
                return null;
            }
            String payload = base64OrDataUrl.trim();
            if (payload.isEmpty()) {
                return null;
            }
            if (payload.regionMatches(true, 0, "data:", 0, 5)) {
                int commaIdx = payload.indexOf(',');
                if (commaIdx <= 5) {
                    return null;
                }
                String header = payload.substring(0, commaIdx).toLowerCase(Locale.ROOT);
                if (!header.contains(";base64")) {
                    return null;
                }
                payload = payload.substring(commaIdx + 1).trim();
            }
            // Pre-decode length guard against OOM (base64 expands 3 bytes -> 4 chars, plus possible line breaks)
            long maxEncodedChars = ((long) maxDecodedBytes * 4L) / 3L + (maxDecodedBytes / 16L) + 64L;
            if (payload.isEmpty() || payload.length() > maxEncodedChars) {
                return null;
            }
            try {
                byte[] decoded = Base64.decode(payload, Base64.DEFAULT);
                if (decoded == null || decoded.length == 0 || decoded.length > maxDecodedBytes) {
                    return null;
                }
                return decoded;
            } catch (IllegalArgumentException e) {
                return null;
            }
        }

        private boolean writeToMediaStore(
            Uri collectionUri,
            String relativePath,
            String safeName,
            String safeMime,
            byte[] bytes
        ) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
                return false;
            }
            ContentResolver resolver = MainActivity.this.getContentResolver();
            if (resolver == null) {
                return false;
            }
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
            values.put(MediaStore.MediaColumns.MIME_TYPE, safeMime);
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, relativePath);
            values.put(MediaStore.MediaColumns.IS_PENDING, 1);

            Uri itemUri = null;
            try {
                itemUri = resolver.insert(collectionUri, values);
                if (itemUri == null) {
                    return false;
                }
                try (OutputStream out = resolver.openOutputStream(itemUri)) {
                    if (out == null) {
                        resolver.delete(itemUri, null, null);
                        return false;
                    }
                    out.write(bytes);
                    out.flush();
                }
                ContentValues doneValues = new ContentValues();
                doneValues.put(MediaStore.MediaColumns.IS_PENDING, 0);
                resolver.update(itemUri, doneValues, null, null);
                return true;
            } catch (Exception e) {
                if (itemUri != null) {
                    try {
                        resolver.delete(itemUri, null, null);
                    } catch (Exception ignored) {}
                }
                return false;
            }
        }

        private boolean writeCacheAndOpenChooser(
            byte[] bytes,
            String safeName,
            String safeMime,
            String chooserTitle
        ) {
            try {
                File exportsDir = new File(MainActivity.this.getCacheDir(), "exports");
                if (!exportsDir.exists() && !exportsDir.mkdirs()) {
                    return false;
                }
                cleanupOldExports(exportsDir);

                File outFile = new File(exportsDir, safeName);
                String canonicalDir = exportsDir.getCanonicalPath() + File.separator;
                if (!outFile.getCanonicalPath().startsWith(canonicalDir)) {
                    return false;
                }

                try (FileOutputStream fos = new FileOutputStream(outFile, false)) {
                    fos.write(bytes);
                    fos.flush();
                }

                Uri contentUri = FileProvider.getUriForFile(
                    MainActivity.this,
                    MainActivity.this.getPackageName() + ".fileprovider",
                    outFile
                );

                Intent sendIntent = new Intent(Intent.ACTION_SEND);
                sendIntent.setType(safeMime);
                sendIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                sendIntent.putExtra(Intent.EXTRA_SUBJECT, safeName);
                sendIntent.setClipData(ClipData.newRawUri(safeName, contentUri));
                sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                Intent chooser = Intent.createChooser(sendIntent, chooserTitle);
                chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

                MainActivity.this.runOnUiThread(() -> {
                    try {
                        if (!MainActivity.this.isFinishing() && !MainActivity.this.isDestroyed()) {
                            suppressIconSwapForChildIntent = true;
                            MainActivity.this.startActivity(chooser);
                        }
                    } catch (Exception ignored) {
                        suppressIconSwapForChildIntent = false;
                    }
                });
                return true;
            } catch (IOException | IllegalArgumentException e) {
                return false;
            }
        }

        private void cleanupOldExports(File exportsDir) {
            File[] files = exportsDir.listFiles();
            if (files == null || files.length == 0) {
                return;
            }
            long now = System.currentTimeMillis();
            for (File f : files) {
                if (f.isFile() && (now - f.lastModified()) > EXPORT_CACHE_TTL_MS) {
                    //noinspection ResultOfMethodCallIgnored
                    f.delete();
                }
            }
            File[] remaining = exportsDir.listFiles(File::isFile);
            if (remaining != null && remaining.length >= EXPORT_CACHE_MAX_FILES) {
                Arrays.sort(remaining, Comparator.comparingLong(File::lastModified));
                int toDelete = remaining.length - (EXPORT_CACHE_MAX_FILES - 1);
                for (int i = 0; i < toDelete; i++) {
                    //noinspection ResultOfMethodCallIgnored
                    remaining[i].delete();
                }
            }
        }

        private String errorJson(String code) {
            try {
                JSONObject err = new JSONObject();
                err.put("ok", false);
                err.put("error", code);
                return err.toString();
            } catch (Exception e) {
                return "{\"ok\":false,\"error\":\"UNKNOWN\"}";
            }
        }
    }

    public class NativeAuthBridge {

        @JavascriptInterface
        public void signInWithGoogle() {
            runOnUiThread(() -> {
                try {
                    GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                        .requestIdToken(GOOGLE_WEB_CLIENT_ID)
                        .requestEmail()
                        .build();
                    googleSignInClient = GoogleSignIn.getClient(MainActivity.this, gso);
                    // signOut first so the real Google account chooser is always shown
                    googleSignInClient.signOut().addOnCompleteListener(t -> {
                        suppressIconSwapForChildIntent = true;
                        startActivityForResult(googleSignInClient.getSignInIntent(), RC_GOOGLE_ACCOUNT_PICKER);
                    });
                } catch (Exception e) {
                    openGoogleOAuthWebViewDialog();
                }
            });
        }
        @JavascriptInterface
        public void openGoogleOAuthModal() {
            runOnUiThread(() -> openGoogleOAuthWebViewDialog());
        }

        @JavascriptInterface
        public String getInstallEnvironmentJson() {
            try {
                String installerPkg = resolveInstallerPackageName();
                String installSource = classifyInstallSource(installerPkg);
                boolean hasGms = checkHasGms();
                JSONObject payload = new JSONObject();
                payload.put("install_source", installSource);
                payload.put("has_gms", hasGms);
                return payload.toString();
            } catch (Exception e) {
                return "{\"install_source\":\"android_unknown\",\"has_gms\":true}";
            }
        }

        @JavascriptInterface
        public void setAppIconVariant(String variant) {
            try {
                String normalized = normalizeAppIconVariant(variant);
                SharedPreferences prefs = getSharedPreferences(APP_ICON_PREFS_NAME, MODE_PRIVATE);
                prefs.edit().putString(APP_ICON_KEY_DESIRED_VARIANT, normalized).apply();
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public String getAppIconVariant() {
            try {
                SharedPreferences prefs = getSharedPreferences(APP_ICON_PREFS_NAME, MODE_PRIVATE);
                return normalizeAppIconVariant(prefs.getString(APP_ICON_KEY_DESIRED_VARIANT, "default"));
            } catch (Exception e) {
                return "default";
            }
        }
    }

    private static String normalizeAppIconVariant(String variant) {
        if (variant == null) {
            return "default";
        }
        String normalized = variant.trim().toLowerCase(Locale.ROOT);
        for (String allowed : APP_ICON_VARIANTS) {
            if (allowed.equals(normalized)) {
                return allowed;
            }
        }
        return "default";
    }

    private static int resolveAppIconVariantIndex(String normalizedVariant) {
        for (int i = 0; i < APP_ICON_VARIANTS.length; i++) {
            if (APP_ICON_VARIANTS[i].equals(normalizedVariant)) {
                return i;
            }
        }
        return 0;
    }

    private static boolean isAliasEffectivelyEnabled(
        PackageManager pm,
        ComponentName cn,
        boolean manifestDefaultEnabled
    ) {
        int state = pm.getComponentEnabledSetting(cn);
        if (state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {
            return true;
        }
        if (state == PackageManager.COMPONENT_ENABLED_STATE_DISABLED) {
            return false;
        }
        return manifestDefaultEnabled;
    }

    private void applyPendingLauncherAliasIfNeeded() {
        try {
            SharedPreferences prefs = getSharedPreferences(APP_ICON_PREFS_NAME, MODE_PRIVATE);
            String desiredVariant = prefs.getString(APP_ICON_KEY_DESIRED_VARIANT, null);
            if (desiredVariant == null) {
                return;
            }
            PackageManager pm = getPackageManager();
            String packageName = getPackageName();
            if (pm == null || packageName == null) {
                return;
            }

            String normalized = normalizeAppIconVariant(desiredVariant);
            int targetIdx = resolveAppIconVariantIndex(normalized);
            ComponentName[] components = new ComponentName[APP_ICON_ALIASES.length];
            boolean[] enabledStates = new boolean[APP_ICON_ALIASES.length];

            boolean alreadyConsistent = true;
            for (int i = 0; i < APP_ICON_ALIASES.length; i++) {
                components[i] = new ComponentName(packageName, packageName + APP_ICON_ALIASES[i]);
                boolean manifestDefaultEnabled = (i == 0);
                enabledStates[i] = isAliasEffectivelyEnabled(pm, components[i], manifestDefaultEnabled);
                boolean shouldBeEnabled = (i == targetIdx);
                if (enabledStates[i] != shouldBeEnabled) {
                    alreadyConsistent = false;
                }
            }
            if (alreadyConsistent) {
                return;
            }

            // Enable target alias first so there are never 0 launcher entries
            if (!enabledStates[targetIdx]) {
                pm.setComponentEnabledSetting(
                    components[targetIdx],
                    PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
                    PackageManager.DONT_KILL_APP
                );
            }
            for (int i = 0; i < components.length; i++) {
                if (i != targetIdx && enabledStates[i]) {
                    pm.setComponentEnabledSetting(
                        components[i],
                        PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                        PackageManager.DONT_KILL_APP
                    );
                }
            }
        } catch (Exception ignored) {}
    }

    private String resolveInstallerPackageName() throws PackageManager.NameNotFoundException {
        PackageManager pm = getPackageManager();
        String packageName = getPackageName();
        if (pm == null || packageName == null) {
            return null;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            InstallSourceInfo info = pm.getInstallSourceInfo(packageName);
            if (info != null) {
                String installing = info.getInstallingPackageName();
                if (installing != null && !installing.trim().isEmpty()) {
                    return installing;
                }
                String initiating = info.getInitiatingPackageName();
                if (initiating != null && !initiating.trim().isEmpty()) {
                    return initiating;
                }
            }
            return null;
        }
        return getLegacyInstallerPackageName(pm, packageName);
    }

    @SuppressWarnings("deprecation")
    private String getLegacyInstallerPackageName(PackageManager pm, String packageName) {
        return pm.getInstallerPackageName(packageName);
    }

    private static String classifyInstallSource(String installerPkg) {
        if (installerPkg == null) {
            return "direct_apk";
        }
        String normalized = installerPkg.trim().toLowerCase(Locale.ROOT);
        if (normalized.isEmpty()) {
            return "direct_apk";
        }
        switch (normalized) {
            case "com.android.vending":
                return "google_play";
            case "com.huawei.appmarket":
                return "huawei_appgallery";
            case "com.hihonor.appmarket":
                return "honor_appmarket";
            case "com.sec.android.app.samsungapps":
                return "samsung_galaxy_store";
            case "com.amazon.venezia":
                return "amazon_appstore";
            case "com.google.android.packageinstaller":
            case "com.android.packageinstaller":
            case "com.android.shell":
                return "direct_apk";
            default:
                if (
                    normalized.contains("browser") ||
                    normalized.contains("chrome") ||
                    normalized.contains("firefox") ||
                    normalized.contains("documentsui") ||
                    normalized.contains("download") ||
                    normalized.contains("files") ||
                    normalized.contains("miui.packageinstaller") ||
                    normalized.contains("huawei.android.packageinstaller")
                ) {
                    return "direct_apk";
                }
                return "other_android_store";
        }
    }

    private boolean checkHasGms() {
        try {
            return (
                GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(MainActivity.this) ==
                ConnectionResult.SUCCESS
            );
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == RC_GOOGLE_ACCOUNT_PICKER) {
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
            try {
                GoogleSignInAccount account = task.getResult(ApiException.class);
                String idToken = account != null ? account.getIdToken() : null;
                if (idToken != null && !idToken.isEmpty()) {
                    JSONObject payload = new JSONObject();
                    payload.put("idToken", idToken);
                    payload.put("provider", "google");
                    sendGoogleResultToJs(payload.toString());
                } else {
                    sendGoogleErrorToJs("NO_ID_TOKEN", -1);
                }
            } catch (ApiException e) {
                int code = e.getStatusCode();
                if (code == 12501) {
                    // User closed the account chooser
                    sendGoogleResultToJs("{\"cancelled\":true}");
                } else if (code == 10 || code == 12500) {
                    // SHA-1 / OAuth client not registered for this build: fall back to web OAuth dialog
                    openGoogleOAuthWebViewDialog();
                } else {
                    sendGoogleErrorToJs("GOOGLE_SIGN_IN_" + code, code);
                }
            } catch (Exception e) {
                sendGoogleErrorToJs("GOOGLE_SIGN_IN_EXCEPTION", -1);
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    private void sendGoogleErrorToJs(String message, int code) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("error", message);
            payload.put("code", code);
            sendGoogleResultToJs(payload.toString());
        } catch (Exception e) {
            sendGoogleResultToJs("{\"error\":\"unknown\"}");
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void openGoogleOAuthWebViewDialog() {
        try {
            if (oauthDialog != null && oauthDialog.isShowing()) {
                oauthDialog.dismiss();
            }

            oauthDialog = new Dialog(this, android.R.style.Theme_DeviceDefault_NoActionBar);
            oauthDialog.requestWindowFeature(Window.FEATURE_NO_TITLE);

            LinearLayout root = new LinearLayout(this);
            root.setOrientation(LinearLayout.VERTICAL);
            root.setBackgroundColor(Color.WHITE);
            root.setLayoutParams(
                new ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                )
            );

            // Top header bar with Cancel button
            LinearLayout header = new LinearLayout(this);
            header.setOrientation(LinearLayout.HORIZONTAL);
            header.setGravity(Gravity.CENTER_VERTICAL);
            header.setBackgroundColor(Color.parseColor("#F8F9FA"));
            int padH = (int) (16 * getResources().getDisplayMetrics().density);
            int padV = (int) (12 * getResources().getDisplayMetrics().density);
            header.setPadding(padH, padV, padH, padV);

            TextView titleView = new TextView(this);
            titleView.setText("Google ile Oturum Açın");
            titleView.setTextColor(Color.parseColor("#202124"));
            titleView.setTextSize(16f);
            LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f
            );
            header.addView(titleView, titleParams);

            TextView closeBtn = new TextView(this);
            closeBtn.setText("Vazgeç");
            closeBtn.setTextColor(Color.parseColor("#1A73E8"));
            closeBtn.setTextSize(15f);
            closeBtn.setOnClickListener(v -> {
                if (oauthDialog != null && oauthDialog.isShowing()) {
                    oauthDialog.dismiss();
                }
                sendGoogleResultToJs("{\"cancelled\":true}");
            });
            header.addView(closeBtn);
            root.addView(header);

            WebView oauthWebView = new WebView(this);
            WebSettings settings = oauthWebView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            // Strip "; wv" so Google OAuth allows sign-in inside the dialog WebView
            String defaultUa = settings.getUserAgentString();
            String cleanUa = defaultUa != null
                ? defaultUa.replace("; wv", "").replace("Version/4.0 ", "")
                : "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
            settings.setUserAgentString(cleanUa);

            oauthWebView.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    if (request != null && request.getUrl() != null) {
                        if (handleOAuthRedirectUrl(request.getUrl().toString())) {
                            return true;
                        }
                    }
                    return false;
                }

                @SuppressWarnings("deprecation")
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, String url) {
                    if (url != null && handleOAuthRedirectUrl(url)) {
                        return true;
                    }
                    return false;
                }
            });

            FrameLayout.LayoutParams webParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            );
            root.addView(oauthWebView, webParams);

            oauthDialog.setContentView(root);
            oauthDialog.setOnCancelListener(d -> sendGoogleResultToJs("{\"cancelled\":true}"));
            oauthDialog.show();

            String nonce = UUID.randomUUID().toString();
            String authUrl =
                "https://accounts.google.com/o/oauth2/v2/auth" +
                "?response_type=id_token" +
                "&client_id=" + Uri.encode(GOOGLE_WEB_CLIENT_ID) +
                "&redirect_uri=" + Uri.encode(FIREBASE_REDIRECT_URI) +
                "&scope=" + Uri.encode("openid email profile") +
                "&prompt=select_account" +
                "&nonce=" + Uri.encode(nonce);

            oauthWebView.loadUrl(authUrl);
        } catch (Exception e) {
            sendGoogleResultToJs("{\"cancelled\":true}");
        }
    }

    private boolean handleOAuthRedirectUrl(String url) {
        if (url != null && url.startsWith(FIREBASE_REDIRECT_URI)) {
            try {
                if (oauthDialog != null && oauthDialog.isShowing()) {
                    oauthDialog.dismiss();
                }
                int hashIdx = url.indexOf('#');
                if (hashIdx != -1) {
                    String fragment = url.substring(hashIdx + 1);
                    String[] pairs = fragment.split("&");
                    for (String pair : pairs) {
                        int eq = pair.indexOf('=');
                        if (eq > 0) {
                            String key = Uri.decode(pair.substring(0, eq));
                            String val = Uri.decode(pair.substring(eq + 1));
                            if ("id_token".equals(key) && val != null && !val.isEmpty()) {
                                JSONObject payload = new JSONObject();
                                payload.put("idToken", val);
                                payload.put("provider", "google");
                                sendGoogleResultToJs(payload.toString());
                                return true;
                            }
                        }
                    }
                }
            } catch (Exception ignored) {}
            sendGoogleResultToJs("{\"cancelled\":true}");
            return true;
        }
        return false;
    }

    private void sendGoogleResultToJs(final String jsonPayload) {
        runOnUiThread(() -> {
            try {
                if (this.bridge != null && this.bridge.getWebView() != null) {
                    String js =
                        "window.__onNativeGoogleAuthResult && window.__onNativeGoogleAuthResult(" +
                        jsonPayload +
                        ");";
                    this.bridge.getWebView().evaluateJavascript(js, null);
                }
            } catch (Exception ignored) {}
        });
    }
}
