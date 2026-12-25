import React from 'react';

const DEPENDENCIES = [
  { artifact: 'io.github.junkfood02.youtubedl-android:library:0.18.1', purpose: 'Embedded Python + yt-dlp extraction runtime' },
  { artifact: 'io.github.junkfood02.youtubedl-android:ffmpeg:0.18.1', purpose: 'On-device MP4 muxing, MP3/M4A transcoding, thumbnails' },
  { artifact: 'io.github.junkfood02.youtubedl-android:aria2c:0.18.1', purpose: 'Optional multi-connection download accelerator' },
  { artifact: 'io.coil-kt:coil-compose:2.7.0', purpose: 'Async video and playlist thumbnail loading' },
  { artifact: 'androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7', purpose: 'ViewModel + StateFlow UI state management' },
  { artifact: 'androidx.navigation:navigation-compose:2.8.5', purpose: 'Single-activity navigation between Convert, Library, Settings' },
  { artifact: 'org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0', purpose: 'Off-main-thread IO initialization, analyze, and file export' },
];

const CHECKLIST = [
  {
    item: 'Single-activity, single-module project',
    detail: 'Only MainActivity.kt inside :app with Compose NavHost across three destinations.',
  },
  {
    item: '100% Jetpack Compose Material 3 UI',
    detail: 'No XML layouts and no Fragments. Only Manifest, FileProvider paths, strings, themes, and adaptive icon config.',
  },
  {
    item: 'No custom C/C++ NDK code',
    detail: 'abiFilters and useLegacyPackaging=true only package prebuilt youtubedl-android binaries.',
  },
  {
    item: 'AndroidManifest permissions & flags',
    detail: 'extractNativeLibs="true", INTERNET, POST_NOTIFICATIONS, FOREGROUND_SERVICE, FOREGROUND_SERVICE_DATA_SYNC, WRITE_EXTERNAL_STORAGE (maxSdkVersion=28).',
  },
  {
    item: 'Scoped Storage & MediaScanner export',
    detail: 'Stages muxing in app external files dir, exports via MediaStore.Downloads on API 29+ (direct copy on API <= 28), and calls MediaScannerConnection.scanFile.',
  },
  {
    item: 'ForegroundService persistence',
    detail: 'DownloadForegroundService uses foregroundServiceType="dataSync" with an ongoing progress notification and Cancel PendingIntent calling destroyProcessById.',
  },
];

export function ArchitectureView() {
  return (
    <div className="space-y-10 max-w-5xl">
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Gradle Dependencies
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          All dependencies resolve from Maven Central and Google Maven via <span className="font-mono text-xs">gradle/libs.versions.toml</span>.
        </p>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="px-4 py-3">Coordinate</th>
                <th className="px-4 py-3">Role in App</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {DEPENDENCIES.map((dep) => (
                <tr key={dep.artifact} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-mono text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {dep.artifact}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                    {dep.purpose}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Constraint Verification
        </h2>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
          {CHECKLIST.map((entry) => (
            <div key={entry.item} className="grid grid-cols-1 md:grid-cols-12 gap-2 px-5 py-4">
              <div className="md:col-span-4 text-sm font-medium text-slate-900 dark:text-slate-100">
                {entry.item}
              </div>
              <div className="md:col-span-8 text-sm text-slate-600 dark:text-slate-400">
                {entry.detail}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Building in Android Studio
        </h2>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
          <p>
            1. Click <strong>Download .zip</strong> in the top bar and extract the <span className="font-mono text-xs">MediaConverter/</span> folder.
          </p>
          <p>
            2. Open the extracted folder in Android Studio Ladybug (2024.2) or newer with JDK 17 configured.
          </p>
          <p>
            3. Allow Gradle Sync to fetch dependencies from Google Maven and Maven Central, then run on any device or emulator running Android 7.0 (API 24) through Android 15 (API 35).
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            Because this web preview runs in a browser container without an Android SDK or emulator, the Preview tab simulates the exact Compose UI and CLI flag generation client-side. All real Kotlin, Gradle, and Manifest files are inside the exported archive.
          </p>
        </div>
      </section>
    </div>
  );
}
