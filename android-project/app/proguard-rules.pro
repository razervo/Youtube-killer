# Keep BuildConfig fields used for versioning and update checks
-keep class com.mediaconverter.app.BuildConfig { *; }

# youtubedl-android, FFmpeg, Aria2c native wrappers and runtime reflection
-keep class com.yausername.youtubedl_android.** { *; }
-keep class com.yausername.ffmpeg.** { *; }
-keep class com.yausername.aria2c.** { *; }
-keepclassmembers class com.yausername.** { *; }

# Jackson & Apache Commons dependencies used internally by youtubedl-android
-keep class com.fasterxml.jackson.** { *; }
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-dontwarn com.fasterxml.jackson.**
-dontwarn org.apache.commons.io.**
-dontwarn org.apache.commons.compress.**
-dontwarn java.lang.management.**

# Kotlin coroutines & Coil image loader
-keepnames class kotlinx.coroutines.internal.MainDispatcherFactory {}
-keepnames class kotlinx.coroutines.CoroutineExceptionHandler {}
-keepclassmembers class kotlinx.coroutines.** { volatile <fields>; }
-dontwarn coil.**

# AndroidX FileProvider and ForegroundService entry points
-keep class androidx.core.content.FileProvider { *; }
-keep class com.mediaconverter.app.engine.DownloadForegroundService { *; }

# Preserve readable stack traces for production troubleshooting
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
