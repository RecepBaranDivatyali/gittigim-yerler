package com.gittigimyerler.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Dialog;
import android.content.Intent;
import android.content.pm.InstallSourceInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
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
import com.getcapacitor.BridgeActivity;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;
import java.util.Locale;
import java.util.UUID;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private static final int RC_GOOGLE_ACCOUNT_PICKER = 9001;
    private static final String GOOGLE_WEB_CLIENT_ID =
        "272484411443-ooum1jv00m9ih5do7s9htevmc0vrvn69.apps.googleusercontent.com";
    private static final String FIREBASE_REDIRECT_URI =
        "https://gezgin-app-c269d.firebaseapp.com/__/auth/handler";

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

    private void attachNativeAuthBridge() {
        try {
            if (this.bridge != null && this.bridge.getWebView() != null) {
                WebView webView = this.bridge.getWebView();
                webView.removeJavascriptInterface("NativeAuthBridge");
                webView.addJavascriptInterface(new NativeAuthBridge(), "NativeAuthBridge");
            }
        } catch (Exception ignored) {}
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
                    googleSignInClient.signOut().addOnCompleteListener(t ->
                        startActivityForResult(googleSignInClient.getSignInIntent(), RC_GOOGLE_ACCOUNT_PICKER)
                    );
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
