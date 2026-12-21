# Preserve stack trace line numbers (deobfuscated via mapping.txt in Play Console)
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Preserve WebView @JavascriptInterface methods (NativeAuthBridge & Capacitor Bridge)
-keepattributes *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.gittigimyerler.app.MainActivity {
    public <init>(...);
}
-keep class com.gittigimyerler.app.MainActivity$NativeAuthBridge {
    public <methods>;
}
-keep class com.gittigimyerler.app.MainActivity$NativeFileBridge {
    public <methods>;
}

# Preserve Capacitor plugins & reflection-invoked plugin methods
-keep @com.getcapacitor.annotation.CapacitorPlugin class * {
    public <init>(...);
    @com.getcapacitor.PluginMethod <methods>;
    @com.getcapacitor.annotation.ActivityCallback <methods>;
    @com.getcapacitor.annotation.PermissionCallback <methods>;
}
-keep class * extends com.getcapacitor.Plugin {
    public <init>(...);
    @com.getcapacitor.PluginMethod <methods>;
    @com.getcapacitor.annotation.ActivityCallback <methods>;
    @com.getcapacitor.annotation.PermissionCallback <methods>;
}
-keep class com.getcapacitor.Bridge {
    public <methods>;
}
-keep class io.capawesome.capacitorjs.plugins.firebase.analytics.FirebaseAnalyticsPlugin {
    public <init>(...);
    @com.getcapacitor.PluginMethod <methods>;
}
