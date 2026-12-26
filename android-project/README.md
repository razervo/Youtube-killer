# Tubebify (Android — Kotlin + Jetpack Compose)

Standalone on-device Video, Playlist, and Spotify Metadata Matcher & Media Converter built with Kotlin, Jetpack Compose, Material 3 (Obsidian & Brushed Champagne Gold), and `youtubedl-android` (`0.18.1`) with embedded `FFmpeg` and `Aria2c`.

## Features
- Single-activity (`MainActivity.kt`), single-module (`:app`) Gradle project, 100% Jetpack Compose UI.
- Adaptive obsidian & brushed champagne gold launcher icon + Android 13+ monochrome layer + AndroidX SplashScreen.
- YouTube/video/playlist downloads (`MP4` Best/1080p/720p/480p and `MP3`/`M4A`) + public Spotify track/album/playlist matching via `yt-dlp` search with embedded artwork and metadata tags (no DRM bypass, login, or API key).
- `DownloadForegroundService` (`dataSync`) with persistent notification and Cancel (`destroyProcessById`).
- Scoped Storage export to `Downloads/Tubebify/` (`MediaStore.Downloads` + `MediaScannerConnection.scanFile`) and `FileProvider` open/share.
- Production R8 minification & resource shrinking, persistent keystore signing via GitHub Secrets / `keystore.properties`, multi-ABI split APKs + universal APK with deterministic `versionCode` offsets.
- Vendor-neutral HTTPS `update.json` checker & ready-to-host static download portal (`distribution/`).

See `distribution/HOSTING.md` for keystore creation, CI secrets, and free static hosting instructions.
