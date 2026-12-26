import React, { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Check, Download, Moon, Sun } from 'lucide-react';
import { DevicePreview, FormFactor, PreviewConfigSnapshot } from './components/DevicePreview';
import { CodeExplorer } from './components/CodeExplorer';
import { ArchitectureView } from './components/ArchitectureView';
import { TubebifyLogo } from './components/TubebifyLogo';
import { downloadAndroidProjectZip } from './data/androidProject';
import {
  buildCliCommand,
  INITIAL_LIBRARY,
  LibraryEntry,
  OUTPUT_PRESETS,
  SAMPLE_SPOTIFY_PREVIEW,
  ThemePreference,
} from './data/sampleMedia';

type WorkspaceView = 'preview' | 'architecture' | 'files';

export default function App() {
  const [view, setView] = useState<WorkspaceView>('preview');
  const [studioDark, setStudioDark] = useState(true);
  const [deviceThemePref, setDeviceThemePref] = useState<ThemePreference>('SYSTEM');
  const [formFactor, setFormFactor] = useState<FormFactor>('phone');
  const [showNotificationShade, setShowNotificationShade] = useState(false);
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const [showDevTools, setShowDevTools] = useState(false);
  const [presetTrigger, setPresetTrigger] = useState<{
    key: number;
    kind: 'video' | 'playlist' | 'spotify';
  } | null>(null);
  const [library, setLibrary] = useState<LibraryEntry[]>(INITIAL_LIBRARY);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);

  const [config, setConfig] = useState<PreviewConfigSnapshot>({
    url: SAMPLE_SPOTIFY_PREVIEW.url,
    mode: 'PLAYLIST',
    preset: OUTPUT_PRESETS.find((p) => p.id === 'audio_mp3_320')!,
    playlistStart: '',
    playlistEnd: '',
    useAria2c: false,
    playlistTitle: SAMPLE_SPOTIFY_PREVIEW.title,
    isSpotify: true,
    spotifyQuery: SAMPLE_SPOTIFY_PREVIEW.sampleTrackQuery,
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
    { id: 'preview', label: 'App' },
    { id: 'architecture', label: 'Get APK' },
    { id: 'files', label: 'Files' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#141311] dark:bg-[#09090B] dark:text-[#F4F3EF] transition-colors">
      {/* Compact mobile-friendly 3-zone header */}
      <header className="sticky top-0 z-40 border-b border-[#E4DDD0] dark:border-[#27272E] bg-[#FAF8F4]/95 dark:bg-[#09090B]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6 h-14">
          <button
            type="button"
            onClick={() => setView('preview')}
            className="inline-flex items-center gap-2 font-display text-base sm:text-lg font-bold tracking-tight text-[#141311] dark:text-[#F4F3EF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <TubebifyLogo size={24} />
            Tubebify
          </button>

          <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => setView(link.id)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                  view === link.id
                    ? 'text-[#9A7432] dark:text-[#D4AF6A] border-b-2 border-[#9A7432] dark:border-[#D4AF6A]'
                    : 'text-[#69645A] hover:text-[#141311] dark:text-[#9C9A93] dark:hover:text-[#F4F3EF]'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloadingZip}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#9A7432] px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-white hover:bg-[#826026] dark:bg-[#D4AF6A] dark:text-[#141008] dark:hover:bg-[#E8CC92] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{downloadingZip ? 'Saving…' : 'Export ZIP'}</span>
            <span className="sm:hidden">{downloadingZip ? '…' : 'ZIP'}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-4 sm:px-6 py-6 sm:py-8">
        {view === 'preview' && (
          <div className="space-y-6">
            {/* Quick sample strip + theme switch — clean, zero jargon */}
            <div className="mx-auto flex max-w-[380px] flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['spotify', 'video', 'playlist'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setPresetTrigger({ key: Date.now(), kind })}
                    className="rounded-lg border border-[#E4DDD0] dark:border-[#27272E] bg-white dark:bg-[#111114] px-2.5 py-1.5 text-xs font-medium text-[#3A362E] dark:text-[#D8D6CF] hover:border-[#9A7432]/50 dark:hover:border-[#D4AF6A]/50 transition-colors cursor-pointer"
                  >
                    {kind === 'spotify' ? 'Spotify' : kind === 'video' ? 'Video' : 'Playlist'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStudioDark((v) => !v)}
                aria-label="Switch theme"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DDD0] dark:border-[#27272E] bg-white dark:bg-[#111114] px-2.5 py-1.5 text-xs font-medium text-[#3A362E] dark:text-[#D8D6CF] hover:bg-[#F1EDE5] dark:hover:bg-[#1A1A1F] transition-colors cursor-pointer"
              >
                {studioDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                {studioDark ? 'Light' : 'Dark'}
              </button>
            </div>

            {/* Centered Phone Preview */}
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

            {/* Single quiet link to Get APK */}
            <div className="mx-auto flex max-w-[380px] items-center justify-between pt-1 text-xs text-[#69645A] dark:text-[#9C9A93]">
              <span>Ready to install on Android?</span>
              <button
                type="button"
                onClick={() => setView('architecture')}
                className="font-semibold text-[#9A7432] dark:text-[#D4AF6A] hover:underline cursor-pointer"
              >
                Get APK from phone →
              </button>
            </div>

            {/* Optional Developer Details — collapsed by default */}
            <div className="mx-auto max-w-[680px] overflow-hidden rounded-2xl border border-[#E4DDD0] dark:border-[#27272E] bg-white dark:bg-[#111114]">
              <button
                type="button"
                onClick={() => setShowDevTools((v) => !v)}
                className="flex w-full items-center justify-between px-4 py-3 text-xs font-medium text-[#69645A] dark:text-[#9C9A93] hover:text-[#141311] dark:hover:text-[#F4F3EF] transition-colors cursor-pointer"
              >
                <span>Developer options</span>
                {showDevTools ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
              {showDevTools && (
                <div className="border-t border-[#E4DDD0] dark:border-[#27272E] p-4 space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setFormFactor((f) => (f === 'phone' ? 'tablet' : 'phone'))}
                      className="rounded-lg border border-[#E4DDD0] dark:border-[#2E2E36] px-3 py-1.5 text-xs font-medium cursor-pointer"
                    >
                      Layout: {formFactor === 'phone' ? 'Phone' : 'Tablet'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNotificationShade((v) => !v)}
                      className="rounded-lg border border-[#E4DDD0] dark:border-[#2E2E36] px-3 py-1.5 text-xs font-medium cursor-pointer"
                    >
                      Notification: {showNotificationShade ? 'Shown' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPermissionDialog(true)}
                      className="rounded-lg border border-[#E4DDD0] dark:border-[#2E2E36] px-3 py-1.5 text-xs font-medium cursor-pointer"
                    >
                      Preview permission prompt
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">Download command</span>
                      <button
                        type="button"
                        onClick={handleCopyCli}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E4DDD0] dark:border-[#2E2E36] px-2 py-1 text-[11px] font-medium cursor-pointer"
                      >
                        {copiedCli ? <Check className="h-3 w-3 text-[#D4AF6A]" /> : <Copy className="h-3 w-3" />}
                        {copiedCli ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <pre className="studio-scroll overflow-x-auto rounded-xl border border-[#27272E] bg-[#09090B] p-3 font-mono text-[11px] leading-relaxed text-[#E8CC92] whitespace-pre-wrap break-all">
                      {cliCommand}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {view === 'architecture' && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold tracking-tight">Get Your APK</h1>
              <p className="text-sm text-[#69645A] dark:text-[#9C9A93]">
                Build and install Tubebify straight from your phone—no computer needed.
              </p>
            </div>
            <ArchitectureView />
          </div>
        )}

        {view === 'files' && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold tracking-tight">App Source Files</h1>
              <p className="text-sm text-[#69645A] dark:text-[#9C9A93]">
                Complete native Android Kotlin &amp; Compose project ready to build in GitHub Actions.
              </p>
            </div>
            <CodeExplorer />
          </div>
        )}
      </main>
    </div>
  );
}
