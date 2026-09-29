# Proguard rules for MAUSAM+ Android Application

# Keep AndroidX WebKit & WebView interfaces
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

-keep class android.webkit.** { *; }
-keep class androidx.webkit.** { *; }

# Keep ViewBinding generated classes
-keep class com.mausamplus.app.databinding.** { *; }

# Preserve custom views and activities
-keep public class com.mausamplus.app.MainActivity
-keep public class com.mausamplus.app.webview.** { *; }
-keep public class com.mausamplus.app.network.** { *; }
-keep public class com.mausamplus.app.notifications.** { *; }

# Retain line numbers for debugging crash logs
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
