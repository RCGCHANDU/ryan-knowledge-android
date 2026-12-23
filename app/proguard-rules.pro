# Kotlinx Serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class com.rcgchandu.ryanknowledge.**$$serializer { *; }
-keepclassmembers class com.rcgchandu.ryanknowledge.** {
    *** Companion;
}
-keepclasseswithmembers class com.rcgchandu.ryanknowledge.** {
    kotlinx.serialization.KSerializer serializer(...);
}

# Room entities, DAOs, and generated implementations
-keep class * extends androidx.room.RoomDatabase { *; }
-keep @androidx.room.Entity class * { *; }
-keep @androidx.room.Fts4 class * { *; }
-dontwarn androidx.room.paging.**

# WebView JS bridges
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Glance AppWidget & WorkManager
-keep class * extends androidx.glance.appwidget.GlanceAppWidgetReceiver { *; }
-keep class * extends androidx.glance.appwidget.GlanceAppWidget { *; }
-keep class * extends androidx.work.ListenableWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}

# Media3 / OkHttp
-dontwarn okhttp3.**
-dontwarn okio.**
-keepclassmembers class com.rcgchandu.ryanknowledge.audio.** { *; }

# Keep source file & line numbers for stack traces
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
