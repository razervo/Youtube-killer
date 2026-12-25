import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Copy, Check, Download, Moon, Smartphone, Sun, Tablet } from 'lucide-react';
import { DevicePreview, FormFactor, PreviewConfigSnapshot } from './components/DevicePreview';
import { CodeExplorer } from './components/CodeExplorer';
import { ArchitectureView } from './components/ArchitectureView';
import { androidProjectFiles, downloadAndroidProjectZip } from './data/androidProject';
import {
  buildCliCommand,
  INITIAL_LIBRARY,
  LibraryEntry,
  OUTPUT_PRESETS,
  SAMPLE_VIDEO_PREVIEW,
  ThemePreference,
} from './data/sampleMedia';

type WorkspaceView = 'preview' | 'files' | 'architecture';

export default function App() {
  const [view, setView] = useState<WorkspaceView>('preview');
  const [studioDark, setStudioDark] = useState(false);
  const [deviceThemePref, setDeviceThemePref] = useState<ThemePreference>('SYSTEM');
  const [formFactor, setFormFactor] = useState<FormFactor>('phone');
  const [showNotificationShade, setShowNotificationShade] = useState(false);
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const [presetTrigger, setPresetTrigger] = useState<{ key: number; kind: 'video' | 'playlist' } | null>(null);
  const [library, setLibrary] = useState<LibraryEntry[]>(INITIAL_LIBRARY);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);

  const [config, setConfig] = useState<PreviewConfigSnapshot>({
    url: SAMPLE_VIDEO_PREVIEW.url,
    mode: 'SINGLE',
    preset: OUTPUT_PRESETS.find((p) => p.id === 'video_1080p')!,
    playlistStart: '',
    playlistEnd: '',
    useAria2c: false,
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', studioDark);
  }, [studioDark]);

  const effectiveDeviceDark =
    deviceThemePref === 'SYSTEM' ? studioDark : deviceThemePref === 'DARK';

  const handleConfigChange = useCallback((snapshot: PreviewConfigSnapshot) => {
    setConfig(snapshot);
  }, []);

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      await downloadAndroidProjectZip();
    } finally {
      setDownloadingZip(false);
    }
  };

  const cliCommand = buildCliCommand(config);

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(cliCommand);
      setCopiedCli(true);
      window.setTimeout(() => setCopiedCli(false), 1800);
    } catch {
      setCopiedCli(false);
    }
  };

  const navLinks: { id: WorkspaceView; label: string }[] = [
    { id: 'preview', label: 'Preview' },
    { id: 'files', label: 'Project Files' },
    { id: 'architecture', label: 'Architecture' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 h-16">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setView('preview')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            MediaConverter
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="flex items-center gap-6 text-sm font-medium">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => setView(link.id)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                  view === link.id
                    ? 'text-teal-700 dark:text-teal-300 border-b-2 border-teal-700 dark:border-teal-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloadingZip}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingZip ? 'Packaging…' : 'Download .zip'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-6 py-8">
        {view === 'preview' && (
          <div className="space-y-6">
            {/* Compact workspace toolbar below header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Interactive Material 3 Preview
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Simulated preview of the native Kotlin &amp; Jetpack Compose app · {androidProjectFiles.length} Gradle source files included in export
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5">
                  <button
                    type="button"
                    onClick={() => setFormFactor('phone')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      formFactor === 'phone'
                        ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Phone
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormFactor('tablet')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      formFactor === 'tablet'
                        ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <Tablet className="h-3.5 w-3.5" />
                    Tablet
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setStudioDark((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap transition-colors cursor-pointer"
                >
                  {studioDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  {studioDark ? 'Light' : 'Dark'}
                </button>
              </div>
            </div>

            {/* Stage + Right Inspector */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
              <div className={formFactor === 'tablet' ? 'xl:col-span-12' : 'xl:col-span-7 flex justify-center'}>
                <DevicePreview
                  formFactor={formFactor}
                  deviceDark={effectiveDeviceDark}
                  themePreference={deviceThemePref}
                  onDeviceThemeToggle={setDeviceThemePref}
                  showNotificationShade={showNotificationShade}
                  showPermissionDialog={showPermissionDialog}
                  onDismissPermissionDialog={() => setShowPermissionDialog(false)}
                  presetTrigger={presetTrigger}
                  onConfigChange={handleConfigChange}
                  library={library}
                  onLibraryChange={setLibrary}
                />
              </div>

              <aside
                className={`${
                  formFactor === 'tablet'
                    ? 'xl:col-span-12 grid grid-cols-1 lg:grid-cols-2 gap-6'
                    : 'xl:col-span-5 space-y-6'
                }`}
              >
                {/* Live YoutubeDLRequest Inspector */}
                <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Live Request Command
                    </h2>
                    <button
                      type="button"
                      onClick={handleCopyCli}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {copiedCli ? <Check className="h-3 w-3 text-teal-600" /> : <Copy className="h-3 w-3" />}
                      {copiedCli ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Matches the exact <span className="font-mono text-[11px]">YoutubeDLRequest</span> built by <span className="font-mono text-[11px]">DownloadEngine.kt</span> as you change options inside the preview.
                  </p>
                  <pre className="studio-scroll overflow-x-auto rounded-xl bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-teal-300 whitespace-pre-wrap break-all">
                    {cliCommand}
                  </pre>
                </section>

                {/* Interactive Scenario Controls */}
                <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Test Scenarios
                  </h2>
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPresetTrigger({ key: Date.now(), kind: 'video' })}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        Load Single Video
                      </button>
                      <button
                        type="button"
                        onClick={() => setPresetTrigger({ key: Date.now(), kind: 'playlist' })}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        Load Playlist (4)
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNotificationShade((v) => !v)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left flex items-center justify-between"
                    >
                      <span>ForegroundService notification banner</span>
                      <span className="text-[11px] text-teal-700 dark:text-teal-300 font-semibold">
                        {showNotificationShade ? 'Shown' : 'Hidden'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPermissionDialog(true)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left flex items-center justify-between"
                    >
                      <span>Trigger Android 13+ notification prompt</span>
                      <Bell className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  </div>

                  <div className="border-t border-slate-200 dark:border-slate-800 pt-3.5 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      Ready to open in Android Studio?
                    </span>
                    <button
                      type="button"
                      onClick={() => setView('files')}
                      className="text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Browse source files
                    </button>
                  </div>
                </section>
              </aside>
            </div>
          </div>
        )}

        {view === 'files' && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Standalone Android Project Files
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Single-activity, single-module Gradle project written in Kotlin and Jetpack Compose Material 3.
              </p>
            </div>
            <CodeExplorer />
          </div>
        )}

        {view === 'architecture' && (
          <div className="space-y-6">
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Architecture &amp; Build Notes
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Dependencies, permissions, Scoped Storage handling, and foreground service lifecycle.
              </p>
            </div>
            <ArchitectureView />
          </div>
        )}
      </main>
    </div>
  );
}
