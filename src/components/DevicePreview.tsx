import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  Download,
  FileAudio,
  FileVideo,
  Folder,
  FolderOpen,
  ListVideo,
  Play,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  DownloadMode,
  formatFileSize,
  LibraryEntry,
  LibraryFileItem,
  LibraryFolderItem,
  MediaCategory,
  MediaPreview,
  OUTPUT_PRESETS,
  OutputPreset,
  SAMPLE_DRONE_THUMB,
  SAMPLE_PLAYLIST_PREVIEW,
  SAMPLE_VIDEO_PREVIEW,
  ThemePreference,
} from '../data/sampleMedia';

export type PreviewTab = 'convert' | 'library' | 'settings';
export type FormFactor = 'phone' | 'tablet';

export interface PreviewConfigSnapshot {
  url: string;
  mode: DownloadMode;
  preset: OutputPreset;
  playlistStart: string;
  playlistEnd: string;
  useAria2c: boolean;
  playlistTitle?: string;
}

interface DevicePreviewProps {
  formFactor: FormFactor;
  deviceDark: boolean;
  onDeviceThemeToggle: (pref: ThemePreference) => void;
  themePreference: ThemePreference;
  showNotificationShade: boolean;
  showPermissionDialog: boolean;
  onDismissPermissionDialog: () => void;
  presetTrigger: { key: number; kind: 'video' | 'playlist' } | null;
  onConfigChange: (snapshot: PreviewConfigSnapshot) => void;
  library: LibraryEntry[];
  onLibraryChange: React.Dispatch<React.SetStateAction<LibraryEntry[]>>;
}

interface ActiveDownload {
  isRunning: boolean;
  processId: string;
  title: string;
  mode: DownloadMode;
  preset: OutputPreset;
  progress: number;
  etaSeconds: number;
  trackIndex: number | null;
  totalTracks: number | null;
  statusLine: string;
}

export function DevicePreview({
  formFactor,
  deviceDark,
  onDeviceThemeToggle,
  themePreference,
  showNotificationShade,
  showPermissionDialog,
  onDismissPermissionDialog,
  presetTrigger,
  onConfigChange,
  library,
  onLibraryChange,
}: DevicePreviewProps) {
  const [activeTab, setActiveTab] = useState<PreviewTab>('convert');
  const [urlInput, setUrlInput] = useState(SAMPLE_VIDEO_PREVIEW.url);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [preview, setPreview] = useState<MediaPreview | null>(SAMPLE_VIDEO_PREVIEW);
  const [mode, setMode] = useState<DownloadMode>('SINGLE');
  const [playlistStart, setPlaylistStart] = useState('');
  const [playlistEnd, setPlaylistEnd] = useState('');
  const [category, setCategory] = useState<MediaCategory>('VIDEO');
  const [preset, setPreset] = useState<OutputPreset>(
    OUTPUT_PRESETS.find((p) => p.id === 'video_1080p')!
  );
  const [useAria2c, setUseAria2c] = useState(false);
  const [notificationsGranted, setNotificationsGranted] = useState(true);
  const [engineReady, setEngineReady] = useState<'init' | 'ready'>('ready');
  const [engineVersion, setEngineVersion] = useState('2025.02.19');
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'updating' | 'done' | 'current'>('idle');
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    folder_alpine: true,
  });
  const [pendingDelete, setPendingDelete] = useState<
    { kind: 'file'; item: LibraryFileItem } | { kind: 'folder'; item: LibraryFolderItem } | null
  >(null);
  const [openedMedia, setOpenedMedia] = useState<LibraryFileItem | null>(null);

  const [download, setDownload] = useState<ActiveDownload>({
    isRunning: false,
    processId: '',
    title: '',
    mode: 'SINGLE',
    preset,
    progress: 0,
    etaSeconds: 0,
    trackIndex: null,
    totalTracks: null,
    statusLine: '',
  });

  const timerRef = useRef<number | null>(null);
  const snackbarTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setSnackbar(msg);
    if (snackbarTimerRef.current) window.clearTimeout(snackbarTimerRef.current);
    snackbarTimerRef.current = window.setTimeout(() => setSnackbar(null), 3200);
  };

  useEffect(() => {
    onConfigChange({
      url: urlInput,
      mode,
      preset,
      playlistStart,
      playlistEnd,
      useAria2c,
      playlistTitle: preview?.isPlaylist ? preview.title : undefined,
    });
  }, [urlInput, mode, preset, playlistStart, playlistEnd, useAria2c, preview, onConfigChange]);

  useEffect(() => {
    if (!presetTrigger) return;
    if (presetTrigger.kind === 'video') {
      setActiveTab('convert');
      setUrlInput(SAMPLE_VIDEO_PREVIEW.url);
      setPreview(SAMPLE_VIDEO_PREVIEW);
      setMode('SINGLE');
      setPlaylistStart('');
      setPlaylistEnd('');
    } else {
      setActiveTab('convert');
      setUrlInput(SAMPLE_PLAYLIST_PREVIEW.url);
      setPreview(SAMPLE_PLAYLIST_PREVIEW);
      setMode('PLAYLIST');
      setPlaylistStart('1');
      setPlaylistEnd('3');
    }
  }, [presetTrigger]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (snackbarTimerRef.current) window.clearTimeout(snackbarTimerRef.current);
    };
  }, []);

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.trim()) {
        setUrlInput(clip.trim());
        showToast('URL pasted from clipboard.');
        return;
      }
    } catch {
      // Clipboard API may be blocked inside sandboxed iframes
    }
    setUrlInput(SAMPLE_PLAYLIST_PREVIEW.url);
    showToast('Inserted sample playlist URL.');
  };

  const handleClear = () => {
    setUrlInput('');
    setPreview(null);
    setPlaylistStart('');
    setPlaylistEnd('');
  };

  const handleAnalyze = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      showToast('Enter a video or playlist URL first.');
      return;
    }
    setIsAnalyzing(true);
    window.setTimeout(() => {
      const looksLikePlaylist = /list=|playlist/i.test(trimmed);
      const next = looksLikePlaylist
        ? { ...SAMPLE_PLAYLIST_PREVIEW, url: trimmed }
        : { ...SAMPLE_VIDEO_PREVIEW, url: trimmed };
      setPreview(next);
      setMode(next.isPlaylist ? 'PLAYLIST' : 'SINGLE');
      setIsAnalyzing(false);
    }, 520);
  };

  const handleStartDownload = () => {
    if (!urlInput.trim()) {
      showToast('Paste or enter a URL to start downloading.');
      return;
    }
    if (download.isRunning) {
      showToast('A download is already running.');
      return;
    }

    const processId = `mc_${Math.random().toString(16).slice(2, 8)}`;
    const title = preview?.title || 'Media Download';
    const total =
      mode === 'PLAYLIST'
        ? Math.max(
            1,
            Math.min(
              preview?.playlistCount || 3,
              (parseInt(playlistEnd, 10) || preview?.playlistCount || 3) -
                (parseInt(playlistStart, 10) || 1) +
                1
            )
          )
        : null;

    setDownload({
      isRunning: true,
      processId,
      title,
      mode,
      preset,
      progress: 4,
      etaSeconds: total ? total * 9 : 14,
      trackIndex: total ? 1 : null,
      totalTracks: total,
      statusLine: total
        ? `[download] Downloading item 1 of ${total}`
        : `[download] Resolving ${preset.label} stream…`,
    });

    let currentProgress = 4;
    let currentTrack = 1;

    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      currentProgress += useAria2c ? 14 : 9;

      if (currentProgress >= 100) {
        if (total && currentTrack < total) {
          currentTrack += 1;
          currentProgress = 6;
          setDownload((prev) => ({
            ...prev,
            progress: currentProgress,
            trackIndex: currentTrack,
            etaSeconds: Math.max(2, (total - currentTrack + 1) * 7),
            statusLine: `[download] Downloading item ${currentTrack} of ${total}`,
          }));
          return;
        }

        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;

        const safeName = title.replace(/[\\/:*?"<>|]/g, '_').slice(0, 44);
        const nowId = `dl_${Date.now()}`;

        if (mode === 'PLAYLIST' && total) {
          const folderItem: LibraryFolderItem = {
            kind: 'folder',
            id: nowId,
            name: safeName,
            children: Array.from({ length: total }, (_, idx) => ({
              kind: 'file',
              id: `${nowId}_${idx}`,
              name: `${String((parseInt(playlistStart, 10) || 1) + idx).padStart(2, '0')} - Track ${idx + 1}.${preset.extension}`,
              extension: preset.extension,
              sizeBytes: preset.category === 'VIDEO' ? 68_400_000 + idx * 9_200_000 : 11_400_000 + idx * 1_600_000,
              addedLabel: 'Just now',
              thumbnail: preview?.thumbnail || SAMPLE_DRONE_THUMB,
            })),
          };
          onLibraryChange((prev) => [folderItem, ...prev]);
          showToast(`Saved ${total} files to Downloads/MediaConverter/${safeName}/`);
        } else {
          const fileItem: LibraryFileItem = {
            kind: 'file',
            id: nowId,
            name: `${safeName}.${preset.extension}`,
            extension: preset.extension,
            sizeBytes: preset.category === 'VIDEO' ? 92_300_000 : 14_800_000,
            addedLabel: 'Just now',
            thumbnail: preview?.thumbnail || SAMPLE_DRONE_THUMB,
          };
          onLibraryChange((prev) => [fileItem, ...prev]);
          showToast(`Saved ${fileItem.name} to Downloads/MediaConverter/`);
        }

        setDownload((prev) => ({
          ...prev,
          isRunning: false,
          progress: 100,
          etaSeconds: 0,
          statusLine: 'Completed & indexed via MediaScannerConnection.',
        }));
        return;
      }

      const speed = useAria2c ? '6.4MiB/s (aria2c)' : '2.8MiB/s';
      const eta = Math.max(1, Math.round(((100 - currentProgress) / 100) * 14));
      setDownload((prev) => ({
        ...prev,
        progress: currentProgress,
        etaSeconds: eta,
        statusLine: total
          ? `[download] ${currentProgress.toFixed(1)}% of ~48.2MiB at ${speed} ETA 00:${String(eta).padStart(2, '0')} (item ${currentTrack}/${total})`
          : `[download] ${currentProgress.toFixed(1)}% of ~88.0MiB at ${speed} ETA 00:${String(eta).padStart(2, '0')}`,
      }));
    }, 420);
  };

  const handleCancelDownload = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const pid = download.processId;
    setDownload((prev) => ({
      ...prev,
      isRunning: false,
      statusLine: '',
    }));
    showToast(`Cancelled process ${pid} via destroyProcessById.`);
  };

  const handleUpdateEngine = () => {
    if (updateStatus === 'updating') return;
    setUpdateStatus('updating');
    setUpdateMessage('Checking STABLE channel…');
    window.setTimeout(() => {
      if (engineVersion === '2025.02.19') {
        setEngineVersion('2025.03.04');
        setUpdateStatus('done');
        setUpdateMessage('Extraction engine updated to 2025.03.04.');
        showToast('Extraction engine updated to 2025.03.04.');
      } else {
        setUpdateStatus('current');
        setUpdateMessage(`Extraction engine is already up to date (${engineVersion}).`);
        showToast('Already up to date.');
      }
    }, 850);
  };

  const handleRetryInit = () => {
    setEngineReady('init');
    window.setTimeout(() => setEngineReady('ready'), 600);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'file') {
      onLibraryChange((prev) =>
        prev
          .map((entry) => {
            if (entry.kind === 'file') {
              return entry.id === pendingDelete.item.id ? null : entry;
            }
            const nextChildren = entry.children.filter((c) => c.id !== pendingDelete.item.id);
            return nextChildren.length > 0 ? { ...entry, children: nextChildren } : null;
          })
          .filter((entry): entry is LibraryEntry => entry !== null)
      );
      showToast(`Deleted ${pendingDelete.item.name}.`);
    } else {
      onLibraryChange((prev) => prev.filter((e) => e.id !== pendingDelete.item.id));
      showToast(`Deleted playlist folder ${pendingDelete.item.name}.`);
    }
    setPendingDelete(null);
  };

  // Material 3 surface tokens inside the simulated Android screen
  const m3 = deviceDark
    ? {
        bg: 'bg-[#0B1120] text-[#F1F5F9]',
        surface: 'bg-[#111827] border-[#1E293B]',
        surfaceVar: 'bg-[#1E293B]',
        muted: 'text-[#94A3B8]',
        primary: 'bg-[#2DD4BF] text-[#042F2E] hover:bg-[#5EEAD4]',
        primaryContainer: 'bg-[#115E59] text-[#CCFBF1]',
        primaryText: 'text-[#2DD4BF]',
        divider: 'border-[#1E293B]',
        input: 'bg-[#0B1120] border-[#334155] text-[#F1F5F9] placeholder:text-[#64748B]',
        chipIdle: 'border-[#334155] text-[#CBD5E1] hover:bg-[#1E293B]',
        chipActive: 'bg-[#115E59] border-[#2DD4BF]/50 text-[#CCFBF1]',
        navBar: 'bg-[#0F172A] border-[#1E293B]',
      }
    : {
        bg: 'bg-[#F8FAFC] text-[#0F172A]',
        surface: 'bg-white border-[#E2E8F0]',
        surfaceVar: 'bg-[#F1F5F9]',
        muted: 'text-[#64748B]',
        primary: 'bg-[#0F766E] text-white hover:bg-[#0D9488]',
        primaryContainer: 'bg-[#CCFBF1] text-[#042F2E]',
        primaryText: 'text-[#0F766E]',
        divider: 'border-[#E2E8F0]',
        input: 'bg-white border-[#CBD5E1] text-[#0F172A] placeholder:text-[#94A3B8]',
        chipIdle: 'border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9]',
        chipActive: 'bg-[#CCFBF1] border-[#0F766E]/40 text-[#042F2E]',
        navBar: 'bg-white border-[#E2E8F0]',
      };

  const navItems: { id: PreviewTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'convert', label: 'Convert', icon: Download },
    { id: 'library', label: 'Library', icon: Folder },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const isTablet = formFactor === 'tablet';
  const categoryPresets = OUTPUT_PRESETS.filter((p) => p.category === category);
  const savePath =
    mode === 'PLAYLIST'
      ? `Downloads/MediaConverter/${(preview?.title || 'Playlist').replace(/[\\/:*?"<>|]/g, '_').slice(0, 30)}/`
      : 'Downloads/MediaConverter/';

  return (
    <div
      className={`mx-auto transition-[max-width] duration-200 ease-out ${
        isTablet ? 'w-full max-w-[880px]' : 'w-full max-w-[392px]'
      }`}
    >
      {/* Android Hardware Frame */}
      <div className="rounded-[34px] border-[10px] border-slate-900 bg-slate-900 shadow-xl overflow-hidden dark:border-slate-700 dark:bg-slate-950">
        <div className={`relative flex flex-col ${isTablet ? 'h-[610px]' : 'h-[690px]'} ${m3.bg} rounded-[24px] overflow-hidden`}>
          {/* Android Status Bar */}
          <div className={`flex items-center justify-between px-5 pt-2.5 pb-1.5 text-[11px] font-medium tabular-nums shrink-0 ${m3.muted}`}>
            <span>11:04</span>
            <span className="h-3.5 w-3.5 rounded-full bg-slate-900/80 dark:bg-slate-950/90" aria-hidden="true" />
            <span>5G · 94%</span>
          </div>

          {/* Persistent ForegroundService Notification Preview */}
          {(showNotificationShade || download.isRunning) && (
            <div className={`mx-3 mt-1 mb-1 rounded-2xl border p-3 shadow-sm shrink-0 ${m3.surface}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium">
                    <Download className={`h-3.5 w-3.5 shrink-0 ${m3.primaryText}`} />
                    <span className="truncate">
                      {download.isRunning ? download.title : 'ForegroundService Notification'}
                    </span>
                  </div>
                  <p className={`mt-0.5 text-[11px] tabular-nums truncate ${m3.muted}`}>
                    {download.isRunning
                      ? `${download.trackIndex && download.totalTracks ? `[${download.trackIndex}/${download.totalTracks}] ` : ''}${Math.round(download.progress)}% · ETA ${download.etaSeconds}s`
                      : 'Active Downloads channel · dataSync · Ongoing notification'}
                  </p>
                </div>
                {download.isRunning && (
                  <button
                    type="button"
                    onClick={handleCancelDownload}
                    className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-medium ${m3.primaryText} hover:opacity-80 cursor-pointer`}
                  >
                    Cancel
                  </button>
                )}
              </div>
              <div className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${m3.surfaceVar}`}>
                <div
                  className={`h-full transition-[width] duration-300 ${deviceDark ? 'bg-[#2DD4BF]' : 'bg-[#0F766E]'}`}
                  style={{ width: `${download.isRunning ? Math.min(100, download.progress) : 42}%` }}
                />
              </div>
            </div>
          )}

          {/* Main App Body: Tablet Rail vs Phone Stack */}
          <div className="flex min-h-0 flex-1">
            {isTablet && (
              <nav
                aria-label="Tablet navigation rail"
                className={`flex w-[76px] shrink-0 flex-col items-center gap-2 border-r py-4 ${m3.navBar}`}
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className="flex flex-col items-center gap-1 py-1.5 cursor-pointer"
                    >
                      <span
                        className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                          active ? m3.primaryContainer : 'hover:bg-slate-500/10'
                        }`}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <span className={`text-[11px] font-medium ${active ? m3.primaryText : m3.muted}`}>
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </nav>
            )}

            {/* Screen Content */}
            <div className="studio-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3">
              {activeTab === 'convert' && (
                <div className={isTablet ? 'grid grid-cols-12 gap-4 items-start' : 'space-y-3.5'}>
                  <div className={isTablet ? 'col-span-7 space-y-3.5' : 'space-y-3.5'}>
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-lg font-bold tracking-tight">MediaConverter</h2>
                        <p className={`text-xs ${m3.muted}`}>
                          {engineReady === 'init'
                            ? 'Initializing on-device engine…'
                            : `Engine ready · yt-dlp ${engineVersion}`}
                        </p>
                      </div>
                      {engineReady === 'init' && (
                        <RefreshCw className={`h-4 w-4 animate-spin ${m3.primaryText}`} />
                      )}
                    </div>

                    {/* URL Input Card */}
                    <div className={`rounded-2xl border p-3.5 space-y-2.5 ${m3.surface}`}>
                      <label className="block text-xs font-semibold">Source URL</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          placeholder="Paste a video or playlist link"
                          className={`w-full rounded-xl border px-3 py-2 pr-9 text-xs outline-none transition-colors focus:border-[#0F766E] dark:focus:border-[#2DD4BF] ${m3.input}`}
                        />
                        {urlInput && (
                          <button
                            type="button"
                            onClick={handleClear}
                            aria-label="Clear URL"
                            className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 ${m3.muted} hover:opacity-75 cursor-pointer`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handlePaste}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${m3.chipIdle}`}
                        >
                          <ClipboardPaste className="h-3.5 w-3.5" />
                          Paste
                        </button>
                        <button
                          type="button"
                          onClick={handleAnalyze}
                          disabled={isAnalyzing}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60 ${m3.primary}`}
                        >
                          <Search className="h-3.5 w-3.5" />
                          {isAnalyzing ? 'Analyzing…' : 'Analyze URL'}
                        </button>
                      </div>
                    </div>

                    {/* Preview Card */}
                    {preview && (
                      <div className={`overflow-hidden rounded-2xl border ${m3.surface}`}>
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                          <img
                            src={preview.thumbnail}
                            alt={preview.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="p-3.5 space-y-1.5">
                          <p className={`inline-flex items-center gap-1 text-[11px] font-semibold ${m3.primaryText}`}>
                            {preview.isPlaylist ? (
                              <ListVideo className="h-3.5 w-3.5" />
                            ) : (
                              <FileVideo className="h-3.5 w-3.5" />
                            )}
                            {preview.isPlaylist ? `Playlist (${preview.playlistCount} videos)` : 'Single Video'}
                          </p>
                          <h3 className="text-sm font-semibold leading-snug line-clamp-2">{preview.title}</h3>
                          <p className={`text-xs ${m3.muted}`}>
                            {preview.uploader}
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">{preview.durationLabel}</span>
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Active Download Progress Card */}
                    {download.isRunning && (
                      <div className={`rounded-2xl p-3.5 space-y-2.5 ${m3.surfaceVar}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold">{download.title}</p>
                            <p className={`mt-0.5 text-[11px] tabular-nums ${m3.muted}`}>
                              {download.trackIndex && download.totalTracks
                                ? `Track ${download.trackIndex} of ${download.totalTracks} · `
                                : ''}
                              {Math.round(download.progress)}% · ETA {download.etaSeconds}s
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleCancelDownload}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${m3.chipIdle}`}
                          >
                            Cancel
                          </button>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-300/60 dark:bg-slate-700">
                          <div
                            className={`h-full transition-[width] duration-300 ${deviceDark ? 'bg-[#2DD4BF]' : 'bg-[#0F766E]'}`}
                            style={{ width: `${Math.min(100, download.progress)}%` }}
                          />
                        </div>
                        <p className={`font-mono text-[10px] leading-relaxed break-all ${m3.muted}`}>
                          {download.statusLine}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Conversion Options */}
                  <div className={isTablet ? 'col-span-5' : ''}>
                    <div className={`rounded-2xl border p-3.5 space-y-3 ${m3.surface}`}>
                      <div className="space-y-2">
                        <p className="text-xs font-semibold">Download Mode</p>
                        <div className={`grid grid-cols-2 rounded-full border p-0.5 ${m3.divider}`}>
                          {(['SINGLE', 'PLAYLIST'] as DownloadMode[]).map((option) => (
                            <button
                              key={option}
                              type="button"
                              onClick={() => setMode(option)}
                              className={`rounded-full px-2 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                mode === option ? m3.primaryContainer : m3.muted
                              }`}
                            >
                              {option === 'SINGLE' ? 'Single Video' : 'Entire Playlist'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {mode === 'PLAYLIST' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className={`mb-1 block text-[11px] ${m3.muted}`}>Start index</label>
                            <input
                              type="number"
                              min={1}
                              value={playlistStart}
                              onChange={(e) => setPlaylistStart(e.target.value)}
                              placeholder="1"
                              className={`w-full rounded-xl border px-2.5 py-1.5 text-xs tabular-nums outline-none ${m3.input}`}
                            />
                          </div>
                          <div>
                            <label className={`mb-1 block text-[11px] ${m3.muted}`}>End index</label>
                            <input
                              type="number"
                              min={1}
                              value={playlistEnd}
                              onChange={(e) => setPlaylistEnd(e.target.value)}
                              placeholder="All"
                              className={`w-full rounded-xl border px-2.5 py-1.5 text-xs tabular-nums outline-none ${m3.input}`}
                            />
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        <p className="text-xs font-semibold">Output Format</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(['VIDEO', 'AUDIO'] as MediaCategory[]).map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => {
                                setCategory(cat);
                                setPreset(
                                  OUTPUT_PRESETS.find((p) =>
                                    cat === 'VIDEO' ? p.id === 'video_1080p' : p.id === 'audio_mp3_320'
                                  )!
                                );
                              }}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                category === cat ? m3.chipActive : m3.chipIdle
                              }`}
                            >
                              {cat === 'VIDEO' ? (
                                <FileVideo className="h-3.5 w-3.5" />
                              ) : (
                                <FileAudio className="h-3.5 w-3.5" />
                              )}
                              {cat === 'VIDEO' ? 'Video (MP4)' : 'Audio (MP3 / M4A)'}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <p className={`text-[11px] font-medium ${m3.muted}`}>Quality</p>
                        <div className="flex flex-wrap gap-1.5">
                          {categoryPresets.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setPreset(item)}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                preset.id === item.id ? m3.chipActive : m3.chipIdle
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <p className={`text-[11px] leading-relaxed break-all ${m3.muted}`}>
                        Save to: <span className="font-mono text-[10px]">{savePath}</span>
                      </p>

                      <button
                        type="button"
                        onClick={handleStartDownload}
                        disabled={download.isRunning}
                        className={`flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${m3.primary}`}
                      >
                        <Download className="h-4 w-4" />
                        {mode === 'PLAYLIST' ? 'Download Playlist' : 'Download & Convert'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'library' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-lg font-bold tracking-tight">Downloads Library</h2>
                      <p className={`text-xs ${m3.muted}`}>Downloads/MediaConverter/</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast('Scanned Downloads/MediaConverter/')}
                      aria-label="Refresh library"
                      className={`rounded-full p-2 ${m3.muted} hover:bg-slate-500/10 cursor-pointer`}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>

                  {library.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <FolderOpen className={`h-10 w-10 ${m3.muted}`} />
                      <p className="mt-3 text-sm font-semibold">No saved media yet</p>
                      <p className={`mt-1 max-w-[240px] text-xs ${m3.muted}`}>
                        Converted MP4, MP3, and M4A files and playlist folders will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {library.map((entry) => {
                        if (entry.kind === 'file') {
                          return (
                            <div
                              key={entry.id}
                              className={`flex items-center gap-2.5 rounded-2xl border p-3 ${m3.surface}`}
                            >
                              <button
                                type="button"
                                onClick={() => setOpenedMedia(entry)}
                                className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                              >
                                {entry.extension === 'mp4' ? (
                                  <FileVideo className={`h-5 w-5 shrink-0 ${m3.primaryText}`} />
                                ) : (
                                  <FileAudio className={`h-5 w-5 shrink-0 ${m3.primaryText}`} />
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-medium">{entry.name}</p>
                                  <p className={`text-[11px] tabular-nums ${m3.muted}`}>
                                    {entry.extension.toUpperCase()} · {formatFileSize(entry.sizeBytes)}
                                  </p>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => showToast(`Opened Android Share sheet for ${entry.name}`)}
                                aria-label="Share file"
                                className={`rounded-lg p-1.5 ${m3.muted} hover:bg-slate-500/10 cursor-pointer`}
                              >
                                <Share2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDelete({ kind: 'file', item: entry })}
                                aria-label="Delete file"
                                className={`rounded-lg p-1.5 ${m3.muted} hover:text-red-600 cursor-pointer`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        }

                        const expanded = Boolean(expandedFolders[entry.id]);
                        const totalBytes = entry.children.reduce((sum, c) => sum + c.sizeBytes, 0);
                        return (
                          <div key={entry.id} className={`overflow-hidden rounded-2xl border ${m3.surface}`}>
                            <div className="flex items-center gap-2.5 p-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedFolders((prev) => ({
                                    ...prev,
                                    [entry.id]: !prev[entry.id],
                                  }))
                                }
                                className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                              >
                                <Folder className={`h-5 w-5 shrink-0 ${m3.primaryText}`} />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-semibold">{entry.name}</p>
                                  <p className={`text-[11px] tabular-nums ${m3.muted}`}>
                                    {entry.children.length} files · {formatFileSize(totalBytes)}
                                  </p>
                                </div>
                                {expanded ? (
                                  <ChevronDown className={`h-4 w-4 ${m3.muted}`} />
                                ) : (
                                  <ChevronRight className={`h-4 w-4 ${m3.muted}`} />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDelete({ kind: 'folder', item: entry })}
                                aria-label="Delete folder"
                                className={`rounded-lg p-1.5 ${m3.muted} hover:text-red-600 cursor-pointer`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            {expanded && (
                              <div className={`border-t divide-y ${m3.divider}`}>
                                {entry.children.map((child) => (
                                  <div key={child.id} className="flex items-center gap-2.5 px-3 py-2.5">
                                    <button
                                      type="button"
                                      onClick={() => setOpenedMedia(child)}
                                      className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                                    >
                                      {child.extension === 'mp4' ? (
                                        <FileVideo className={`h-4 w-4 shrink-0 ${m3.primaryText}`} />
                                      ) : (
                                        <FileAudio className={`h-4 w-4 shrink-0 ${m3.primaryText}`} />
                                      )}
                                      <div className="min-w-0 flex-1">
                                        <p className="truncate text-[11px] font-medium">{child.name}</p>
                                        <p className={`text-[10px] tabular-nums ${m3.muted}`}>
                                          {child.extension.toUpperCase()} · {formatFileSize(child.sizeBytes)}
                                        </p>
                                      </div>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => showToast(`Opened Share sheet for ${child.name}`)}
                                      aria-label="Share file"
                                      className={`rounded-lg p-1 ${m3.muted} hover:bg-slate-500/10 cursor-pointer`}
                                    >
                                      <Share2 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDelete({ kind: 'file', item: child })}
                                      aria-label="Delete file"
                                      className={`rounded-lg p-1 ${m3.muted} hover:text-red-600 cursor-pointer`}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="space-y-3.5">
                  <h2 className="font-display text-lg font-bold tracking-tight">Settings</h2>

                  <div className={`rounded-2xl border p-3.5 space-y-2.5 ${m3.surface}`}>
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold">Extraction Engine</p>
                      <button
                        type="button"
                        onClick={handleRetryInit}
                        className={`text-[11px] font-medium ${m3.primaryText} cursor-pointer`}
                      >
                        Re-init
                      </button>
                    </div>
                    <div className={`divide-y text-xs ${m3.divider}`}>
                      <div className="flex items-center justify-between py-2">
                        <span>YoutubeDL (yt-dlp)</span>
                        <span className={`font-mono text-[11px] ${m3.muted}`}>
                          {engineReady === 'init' ? 'Initializing…' : engineVersion}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span>FFmpeg</span>
                        <span className={m3.muted}>{engineReady === 'init' ? 'Pending' : 'Ready'}</span>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span>Aria2c</span>
                        <span className={m3.muted}>{engineReady === 'init' ? 'Pending' : 'Ready'}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleUpdateEngine}
                      disabled={updateStatus === 'updating'}
                      className={`w-full rounded-full py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${m3.primary}`}
                    >
                      {updateStatus === 'updating' ? 'Updating Engine…' : 'Update Extraction Engine'}
                    </button>
                    {updateMessage && <p className={`text-[11px] ${m3.muted}`}>{updateMessage}</p>}
                  </div>

                  <div className={`rounded-2xl border p-3.5 space-y-3 ${m3.surface}`}>
                    <p className="text-xs font-semibold">Downloads & Appearance</p>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium">Use Aria2c accelerator</p>
                        <p className={`text-[11px] ${m3.muted}`}>Multi-connection downloads</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={useAria2c}
                        onClick={() => setUseAria2c((v) => !v)}
                        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                          useAria2c
                            ? deviceDark
                              ? 'bg-[#2DD4BF]'
                              : 'bg-[#0F766E]'
                            : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                            useAria2c ? 'left-[22px]' : 'left-0.5'
                          }`}
                        />
                      </button>
                    </div>

                    <div className={`border-t pt-3 space-y-1.5 ${m3.divider}`}>
                      <p className="text-xs font-medium">Theme</p>
                      <div className={`grid grid-cols-3 rounded-full border p-0.5 ${m3.divider}`}>
                        {(['SYSTEM', 'LIGHT', 'DARK'] as ThemePreference[]).map((pref) => (
                          <button
                            key={pref}
                            type="button"
                            onClick={() => onDeviceThemeToggle(pref)}
                            className={`rounded-full py-1 text-[11px] font-medium cursor-pointer ${
                              themePreference === pref ? m3.primaryContainer : m3.muted
                            }`}
                          >
                            {pref === 'SYSTEM' ? 'System' : pref === 'LIGHT' ? 'Light' : 'Dark'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className={`border-t pt-3 flex items-center justify-between gap-2 ${m3.divider}`}>
                      <div>
                        <p className="text-xs font-medium">Background notifications</p>
                        <p className={`text-[11px] ${m3.muted}`}>
                          {notificationsGranted ? 'Allowed (POST_NOTIFICATIONS)' : 'Permission denied'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationsGranted((g) => !g);
                          showToast(
                            notificationsGranted
                              ? 'Notification permission revoked (preview).'
                              : 'Notification permission granted.'
                          );
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${m3.chipIdle}`}
                      >
                        {notificationsGranted ? 'Granted' : 'Allow'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Phone Bottom Navigation Bar */}
          {!isTablet && (
            <nav
              aria-label="Phone bottom navigation"
              className={`grid grid-cols-3 border-t px-2 py-2 shrink-0 ${m3.navBar}`}
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className="flex flex-col items-center gap-0.5 py-0.5 cursor-pointer"
                  >
                    <span
                      className={`flex h-7 w-14 items-center justify-center rounded-full transition-colors ${
                        active ? m3.primaryContainer : 'hover:bg-slate-500/10'
                      }`}
                    >
                      <Icon className="h-[17px] w-[17px]" />
                    </span>
                    <span className={`text-[11px] font-medium ${active ? m3.primaryText : m3.muted}`}>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Snackbar */}
          {snackbar && (
            <div className="absolute bottom-[74px] left-3 right-3 z-20 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
              {snackbar}
            </div>
          )}

          {/* Simulated Android 13+ POST_NOTIFICATIONS Prompt */}
          {showPermissionDialog && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 p-5">
              <div className={`w-full max-w-[290px] rounded-3xl border p-5 text-center shadow-2xl ${m3.surface}`}>
                <Bell className={`mx-auto h-7 w-7 ${m3.primaryText}`} />
                <h3 className="mt-3 text-sm font-semibold">Allow MediaConverter to send you notifications?</h3>
                <p className={`mt-1.5 text-[11px] ${m3.muted}`}>
                  Android 13+ runtime prompt for persistent ForegroundService progress updates.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsGranted(true);
                      onDismissPermissionDialog();
                      showToast('POST_NOTIFICATIONS granted.');
                    }}
                    className={`w-full rounded-full py-2 text-xs font-semibold cursor-pointer ${m3.primary}`}
                  >
                    Allow
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsGranted(false);
                      onDismissPermissionDialog();
                      showToast('Notifications muted.');
                    }}
                    className={`w-full rounded-full border py-2 text-xs font-medium cursor-pointer ${m3.chipIdle}`}
                  >
                    Don&apos;t allow
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Simulated FileProvider ACTION_VIEW preview */}
          {openedMedia && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-5">
              <div className={`w-full max-w-[300px] overflow-hidden rounded-3xl border shadow-2xl ${m3.surface}`}>
                <div className="relative aspect-video bg-slate-900">
                  <img
                    src={openedMedia.thumbnail || SAMPLE_DRONE_THUMB}
                    alt={openedMedia.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-slate-900">
                      <Play className="h-5 w-5 ml-0.5" />
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-2">
                  <p className="text-xs font-semibold leading-snug break-all">{openedMedia.name}</p>
                  <p className={`text-[11px] ${m3.muted}`}>
                    Launched via FileProvider + Intent.ACTION_VIEW ({openedMedia.extension.toUpperCase()})
                  </p>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => setOpenedMedia(null)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${m3.primary}`}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Delete Confirmation Dialog */}
          {pendingDelete && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-5">
              <div className={`w-full max-w-[290px] rounded-3xl border p-5 shadow-2xl ${m3.surface}`}>
                <h3 className="text-sm font-semibold">
                  {pendingDelete.kind === 'folder' ? 'Delete playlist folder?' : 'Delete file?'}
                </h3>
                <p className={`mt-1.5 text-xs ${m3.muted}`}>
                  {pendingDelete.kind === 'folder'
                    ? `Delete "${pendingDelete.item.name}" and all ${pendingDelete.item.children.length} files inside it?`
                    : `Remove "${pendingDelete.item.name}" from Downloads/MediaConverter/?`}
                </p>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingDelete(null)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${m3.muted}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmDelete}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
