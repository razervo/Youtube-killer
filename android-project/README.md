# MediaConverter (Android — Kotlin + Jetpack Compose)

Standalone on-device Video & Playlist Downloader and Media Converter built with Kotlin, Jetpack Compose, Material 3, and `youtubedl-android` (`0.18.1`) with embedded `FFmpeg` and `Aria2c`.

## Architecture
- Single-activity (`MainActivity.kt`), single-module (`:app`) Gradle project.
- 100% Jetpack Compose UI with Material 3 (no XML layouts, no Fragments).
- No custom C/C++ NDK code (only `abiFilters` + `useLegacyPackaging = true` for prebuilt engine binaries).
- Responsive phone (`NavigationBar`, single-column) and tablet (`NavigationRail`, two-pane) layouts.
- On-device engine init and STABLE channel updates on `Dispatchers.IO`.
- Background downloads via `DownloadForegroundService` (`foregroundServiceType="dataSync"`) with live progress notification and Cancel action (`destroyProcessById`).
- Scoped Storage export to `Downloads/MediaConverter/` (and `Downloads/MediaConverter/<PlaylistTitle>/`) using `MediaStore.Downloads` on API 29+, direct write on API <= 28, `MediaScannerConnection.scanFile`, and `FileProvider` for opening/sharing.

## How to Build
1. Open this folder (`android-project/`) in Android Studio Ladybug (2024.2+) or newer.
2. Let Gradle sync dependencies from Maven Central and Google Maven.
3. Connect an Android device or emulator (API 24+) and press **Run**.
