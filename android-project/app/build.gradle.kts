import java.io.FileInputStream
import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

fun propOrEnv(name: String, defaultValue: String): String {
    val fromProp = project.findProperty(name)?.toString()?.trim()
    if (!fromProp.isNullOrEmpty()) return fromProp
    val fromEnv = System.getenv(name)?.trim()
    if (!fromEnv.isNullOrEmpty()) return fromEnv
    return defaultValue
}

val appDisplayName = propOrEnv("APP_NAME", "Tubebify")
val appId = propOrEnv("APP_ID", "app.tubebify.media")
val baseVersionCode = propOrEnv("VERSION_CODE", "1").toIntOrNull()?.coerceAtLeast(1) ?: 1
val appVersionName = propOrEnv("VERSION_NAME", "1.0.0")
val updateManifestUrl = propOrEnv("UPDATE_MANIFEST_URL", "")
val distributionBaseUrl = propOrEnv("DISTRIBUTION_BASE_URL", "")

// Load local untracked keystore.properties when building locally in Android Studio.
val keystoreProperties = Properties().apply {
    val localKeystoreFile = rootProject.file("keystore.properties")
    if (localKeystoreFile.exists()) {
        FileInputStream(localKeystoreFile).use { load(it) }
    }
}

val releaseStorePath = System.getenv("KEYSTORE_FILE")
    ?: keystoreProperties.getProperty("storeFile")
val releaseStorePassword = System.getenv("KEYSTORE_PASSWORD")
    ?: keystoreProperties.getProperty("storePassword")
val releaseKeyAlias = System.getenv("KEY_ALIAS")
    ?: keystoreProperties.getProperty("keyAlias")
val releaseKeyPassword = System.getenv("KEY_PASSWORD")
    ?: keystoreProperties.getProperty("keyPassword")
val hasReleaseSigning = !releaseStorePath.isNullOrBlank() &&
    !releaseStorePassword.isNullOrBlank() &&
    !releaseKeyAlias.isNullOrBlank() &&
    !releaseKeyPassword.isNullOrBlank() &&
    file(releaseStorePath).exists()
val allowDebugSigningFallback = propOrEnv("ALLOW_DEBUG_SIGNING", "false").equals("true", ignoreCase = true)

fun escapeBuildConfig(value: String): String =
    value.replace("\\", "\\\\").replace("\"", "\\\"")

android {
    namespace = "com.mediaconverter.app"
    compileSdk = 35

    defaultConfig {
        applicationId = appId
        minSdk = 24
        targetSdk = 35
        versionCode = baseVersionCode
        versionName = appVersionName

        resValue("string", "app_name", appDisplayName)
        buildConfigField("String", "APP_DISPLAY_NAME", "\"${escapeBuildConfig(appDisplayName)}\"")
        buildConfigField("int", "BASE_VERSION_CODE", "$baseVersionCode")
        buildConfigField("String", "UPDATE_MANIFEST_URL", "\"${escapeBuildConfig(updateManifestUrl)}\"")
        buildConfigField("String", "DISTRIBUTION_BASE_URL", "\"${escapeBuildConfig(distributionBaseUrl)}\"")
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = file(releaseStorePath!!)
                storePassword = releaseStorePassword
                keyAlias = releaseKeyAlias
                keyPassword = releaseKeyPassword
                enableV1Signing = true
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    // Split APKs per CPU ABI + Universal APK for smaller downloads.
    // Note: defaultConfig.ndk.abiFilters must stay unset when splits.abi is enabled.
    splits {
        abi {
            isEnable = true
            reset()
            include("armeabi-v7a", "arm64-v8a", "x86", "x86_64")
            isUniversalApk = true
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = when {
                hasReleaseSigning -> signingConfigs.getByName("release")
                allowDebugSigningFallback -> signingConfigs.getByName("debug")
                else -> null
            }
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        jniLibs {
            // Required alongside android:extractNativeLibs="true" so embedded
            // Python, yt-dlp, ffmpeg, and aria2c binaries execute on-device.
            useLegacyPackaging = true
        }
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
    val abiVersionOffsets = mapOf(
        "armeabi-v7a" to 1,
        "arm64-v8a" to 2,
        "x86" to 3,
        "x86_64" to 4
    )

    // Assign deterministic non-overlapping versionCodes per ABI and readable release APK names.
    applicationVariants.all {
        val variant = this
        variant.outputs.all {
            val output = this as com.android.build.gradle.internal.api.BaseVariantOutputImpl
            val abiName = output.getFilter(com.android.build.OutputFile.ABI)
            val offset = if (abiName != null) abiVersionOffsets[abiName] ?: 0 else 0
            output.versionCodeOverride = baseVersionCode * 10 + offset

            if (variant.buildType.name == "release") {
                val label = abiName ?: "universal"
                val safeName = appDisplayName.replace(Regex("[^A-Za-z0-9._-]"), "")
                output.outputFileName = "${safeName}-v${appVersionName}-${label}.apk"
            }
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.core.splashscreen)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)

    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)
    debugImplementation(libs.androidx.compose.ui.tooling)

    implementation(libs.androidx.navigation.compose)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.coil.compose)

    // On-device extraction, conversion, and accelerated download engine
    implementation(libs.youtubedl.library)
    implementation(libs.youtubedl.ffmpeg)
    implementation(libs.youtubedl.aria2c)
}
