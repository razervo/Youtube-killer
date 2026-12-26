import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  Download,
  FileAudio,
  FileVideo,
  Folder,
  FolderOpen,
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
  SAMPLE_SPOTIFY_PREVIEW,
  SAMPLE_VIDEO_PREVIEW,
  ThemePreference,
} from '../data/sampleMedia';
import { TubebifyLogo } from './TubebifyLogo';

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
  isSpotify?: boolean;
  spotifyQuery?: string;
}

interface DevicePreviewProps {
  formFactor: FormFactor;
  deviceDark: boolean;
  onDeviceThemeToggle: (pref: ThemePreference) => void;
  themePreference: ThemePreference;
  showNotificationShade: boolean;
  showPermissionDialog: boolean;
  onDismissPermissionDialog: () => void;
  presetTrigger: { key: number; kind: 'video' | 'playlist' | 'spotify' } | null;
  onConfigChange: (snapshot: PreviewConfigSnapshot) => void;
  library: LibraryEntry[];
  onLibraryChange: React.Dispatch<React.SetStateAction<LibraryEntry[]>>;
}

interface ActiveDownload {
  isRunning: boolean;
  title: string;
  progress: number;
  etaSeconds: number;
  trackIndex: number | null;
  totalTracks: number | null;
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
  const [urlInput, setUrlInput] = useState(SAMPLE_SPOTIFY_PREVIEW.url);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [preview, setPreview] = useState<MediaPreview | null>(SAMPLE_SPOTIFY_PREVIEW);
  const [mode, setMode] = useState<DownloadMode>('PLAYLIST');
  const [playlistStart, setPlaylistStart] = useState('');
  const [playlistEnd, setPlaylistEnd] = useState('');
  const [showRange, setShowRange] = useState(false);
  const [category, setCategory] = useState<MediaCategory>('AUDIO');
  const [preset, setPreset] = useState<OutputPreset>(
    OUTPUT_PRESETS.find((p) => p.id === 'audio_mp3_320')!
  );
  const [useAria2c, setUseAria2c] = useState(false);
  const [notificationsGranted, setNotificationsGranted] = useState(true);
  const [engineVersion, setEngineVersion] = useState('2025.02.19');
  const [engineUpdating, setEngineUpdating] = useState(false);
  const [manifestUrl, setManifestUrl] = useState('');
  const [appUpdateChecking, setAppUpdateChecking] = useState(false);
  const [showAppUpdateDialog, setShowAppUpdateDialog] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});
  const [pendingDelete, setPendingDelete] = useState<
    { kind: 'file'; item: LibraryFileItem } | { kind: 'folder'; item: LibraryFolderItem } | null
  >(null);
  const [openedMedia, setOpenedMedia] = useState<LibraryFileItem | null>(null);

  const [download, setDownload] = useState<ActiveDownload>({
    isRunning: false,
    title: '',
    progress: 0,
    etaSeconds: 0,
    trackIndex: null,
    totalTracks: null,
  });

  const timerRef = useRef<number | null>(null);
  const snackbarTimerRef = useRef<number | null>(null);

  const isSpotifyPreview =
    preview?.sourceType === 'SPOTIFY_TRACK' ||
    preview?.sourceType === 'SPOTIFY_ALBUM' ||
    preview?.sourceType === 'SPOTIFY_PLAYLIST';

  const showToast = (msg: string) => {
    setSnackbar(msg);
    if (snackbarTimerRef.current) window.clearTimeout(snackbarTimerRef.current);
    snackbarTimerRef.current = window.setTimeout(() => setSnackbar(null), 2800);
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
      isSpotify: isSpotifyPreview,
      spotifyQuery: preview?.sampleTrackQuery,
    });
  }, [urlInput, mode, preset, playlistStart, playlistEnd, useAria2c, preview, isSpotifyPreview, onConfigChange]);

  useEffect(() => {
    if (!presetTrigger) return;
    setActiveTab('convert');
    setShowRange(false);
    if (presetTrigger.kind === 'video') {
      setUrlInput(SAMPLE_VIDEO_PREVIEW.url);
      setPreview(SAMPLE_VIDEO_PREVIEW);
      setMode('SINGLE');
      setCategory('VIDEO');
      setPreset(OUTPUT_PRESETS.find((p) => p.id === 'video_1080p')!);
      setPlaylistStart('');
      setPlaylistEnd('');
    } else if (presetTrigger.kind === 'playlist') {
      setUrlInput(SAMPLE_PLAYLIST_PREVIEW.url);
      setPreview(SAMPLE_PLAYLIST_PREVIEW);
      setMode('PLAYLIST');
      setCategory('VIDEO');
      setPreset(OUTPUT_PRESETS.find((p) => p.id === 'video_720p')!);
      setPlaylistStart('');
      setPlaylistEnd('');
    } else {
      setUrlInput(SAMPLE_SPOTIFY_PREVIEW.url);
      setPreview(SAMPLE_SPOTIFY_PREVIEW);
      setMode('PLAYLIST');
      setCategory('AUDIO');
      setPreset(OUTPUT_PRESETS.find((p) => p.id === 'audio_mp3_320')!);
      setPlaylistStart('');
      setPlaylistEnd('');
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
        showToast('Link pasted');
        return;
      }
    } catch {
      // Clipboard may be blocked in preview iframe
    }
    setUrlInput(SAMPLE_SPOTIFY_PREVIEW.url);
    showToast('Sample link pasted');
  };

  const handleClear = () => {
    setUrlInput('');
    setPreview(null);
    setPlaylistStart('');
    setPlaylistEnd('');
    setShowRange(false);
  };

  const handleAnalyze = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      showToast('Paste a link first');
      return;
    }
    setIsAnalyzing(true);
    window.setTimeout(() => {
      const isSpotify = /open\.spotify\.com|spotify:/i.test(trimmed);
      const isList = /list=|playlist|album/i.test(trimmed);
      const next = isSpotify
        ? { ...SAMPLE_SPOTIFY_PREVIEW, url: trimmed }
        : isList
          ? { ...SAMPLE_PLAYLIST_PREVIEW, url: trimmed }
          : { ...SAMPLE_VIDEO_PREVIEW, url: trimmed };
      setPreview(next);
      setMode(next.isPlaylist ? 'PLAYLIST' : 'SINGLE');
      if (isSpotify) {
        setCategory('AUDIO');
        setPreset(OUTPUT_PRESETS.find((p) => p.id === 'audio_mp3_320')!);
      }
      setIsAnalyzing(false);
    }, 450);
  };

  const handleStartDownload = () => {
    if (!urlInput.trim()) {
      showToast('Paste a link first');
      return;
    }
    if (download.isRunning) return;

    const title = preview?.title || 'Tubebify Download';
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
      title,
      progress: 8,
      etaSeconds: total ? total * 6 : 10,
      trackIndex: total ? 1 : null,
      totalTracks: total,
    });

    let currentProgress = 8;
    let currentTrack = 1;

    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      currentProgress += useAria2c ? 18 : 12;

      if (currentProgress >= 100) {
        if (total && currentTrack < total) {
          currentTrack += 1;
          currentProgress = 10;
          setDownload((prev) => ({
            ...prev,
            progress: currentProgress,
            trackIndex: currentTrack,
            etaSeconds: Math.max(2, (total - currentTrack + 1) * 5),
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
              sizeBytes:
                preset.category === 'VIDEO'
                  ? 68_400_000 + idx * 9_200_000
                  : 11_400_000 + idx * 1_600_000,
              addedLabel: 'Just now',
              thumbnail: preview?.thumbnail || SAMPLE_DRONE_THUMB,
            })),
          };
          onLibraryChange((prev) => [folderItem, ...prev]);
          showToast(`Saved ${total} items to Library`);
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
          showToast('Saved to Library');
        }

        setDownload((prev) => ({ ...prev, isRunning: false, progress: 100, etaSeconds: 0 }));
        return;
      }

      const eta = Math.max(1, Math.round(((100 - currentProgress) / 100) * 10));
      setDownload((prev) => ({ ...prev, progress: currentProgress, etaSeconds: eta }));
    }, 360);
  };

  const handleCancelDownload = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setDownload((prev) => ({ ...prev, isRunning: false }));
    showToast('Download cancelled');
  };

  const handleUpdateEngine = () => {
    if (engineUpdating) return;
    setEngineUpdating(true);
    window.setTimeout(() => {
      setEngineVersion('2025.03.04');
      setEngineUpdating(false);
      showToast('Engine updated');
    }, 650);
  };

  const handleCheckAppUpdates = () => {
    if (appUpdateChecking) return;
    setAppUpdateChecking(true);
    window.setTimeout(() => {
      setAppUpdateChecking(false);
      setShowAppUpdateDialog(true);
    }, 550);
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
      showToast('File deleted');
    } else {
      onLibraryChange((prev) => prev.filter((e) => e.id !== pendingDelete.item.id));
      showToast('Folder deleted');
    }
    setPendingDelete(null);
  };

  // Obsidian Dark & Brushed Champagne Gold vs Warm Alabaster & Antique Gold tokens
  const m3 = deviceDark
    ? {
        bg: 'bg-[#09090B] text-[#F4F3EF]',
        surface: 'bg-[#111114] border-[#27272E]',
        surfaceVar: 'bg-[#1A1A1F] border-[#27272E]',
        muted: 'text-[#9C9A93]',
        primary: 'bg-[#D4AF6A] text-[#141008] hover:bg-[#E8CC92]',
        primaryContainer: 'bg-[#2A2315] text-[#F3E2BE]',
        primaryText: 'text-[#D4AF6A]',
        barFill: 'bg-[#D4AF6A]',
        divider: 'border-[#27272E]',
        input: 'bg-[#09090B] border-[#2E2E36] text-[#F4F3EF] placeholder:text-[#66645E]',
        chipIdle: 'border-[#2E2E36] text-[#D8D6CF] hover:bg-[#1A1A1F]',
        chipActive: 'bg-[#2A2315] border-[#D4AF6A]/60 text-[#F3E2BE]',
        navBar: 'bg-[#0D0D10] border-[#27272E]',
      }
    : {
        bg: 'bg-[#FAF8F4] text-[#141311]',
        surface: 'bg-white border-[#E4DDD0]',
        surfaceVar: 'bg-[#F1EDE5] border-[#E4DDD0]',
        muted: 'text-[#69645A]',
        primary: 'bg-[#9A7432] text-white hover:bg-[#826026]',
        primaryContainer: 'bg-[#F3E8D0] text-[#3B2A0C]',
        primaryText: 'text-[#9A7432]',
        barFill: 'bg-[#9A7432]',
        divider: 'border-[#E4DDD0]',
        input: 'bg-white border-[#D6CEC0] text-[#141311] placeholder:text-[#8F897E]',
        chipIdle: 'border-[#D6CEC0] text-[#3A362E] hover:bg-[#F1EDE5]',
        chipActive: 'bg-[#F3E8D0] border-[#9A7432]/50 text-[#3B2A0C]',
        navBar: 'bg-[#FFFFFF] border-[#E4DDD0]',
      };

  const navItems: { id: PreviewTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'convert', label: 'Save', icon: Download },
    { id: 'library', label: 'Library', icon: Folder },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const isTablet = formFactor === 'tablet';
  const effectiveCategory: MediaCategory = isSpotifyPreview ? 'AUDIO' : category;
  const categoryPresets = OUTPUT_PRESETS.filter((p) => p.category === effectiveCategory);
  const itemCount = preview?.playlistCount || 0;

  const previewLabel = preview
    ? preview.sourceType === 'SPOTIFY_PLAYLIST'
      ? `Spotify · ${preview.playlistCount} tracks`
      : preview.sourceType === 'SPOTIFY_ALBUM'
        ? `Album · ${preview.playlistCount} tracks`
        : preview.sourceType === 'SPOTIFY_TRACK'
          ? 'Spotify track'
          : preview.isPlaylist
            ? `Playlist · ${preview.playlistCount} videos`
            : 'Video'
    : '';

  return (
    <div
      className={`mx-auto transition-[max-width] duration-200 ease-out ${
        isTablet ? 'w-full max-w-[820px]' : 'w-full max-w-[380px]'
      }`}
    >
      {/* Android Hardware Frame */}
      <div className="rounded-[34px] border-[8px] border-[#1A1A1F] bg-[#1A1A1F] shadow-2xl overflow-hidden">
        <div
          className={`relative flex flex-col ${isTablet ? 'h-[580px]' : 'h-[650px]'} ${m3.bg} rounded-[26px] overflow-hidden`}
        >
          {/* Compact Status Bar */}
          <div
            className={`flex items-center justify-between px-5 pt-2.5 pb-1 text-[11px] font-medium tabular-nums shrink-0 ${m3.muted}`}
          >
            <span>9:41</span>
            <span className="h-3 w-3 rounded-full bg-black/85" aria-hidden="true" />
            <span>5G · 94%</span>
          </div>

          {/* Notification Preview */}
          {(showNotificationShade || download.isRunning) && (
            <div className={`mx-3 mt-1 mb-1 rounded-2xl border p-3 shrink-0 ${m3.surface}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">
                    {download.isRunning ? download.title : 'Saving in background'}
                  </p>
                  <p className={`text-[11px] tabular-nums ${m3.muted}`}>
                    {download.isRunning
                      ? `${download.trackIndex && download.totalTracks ? `${download.trackIndex}/${download.totalTracks} · ` : ''}${Math.round(download.progress)}% · ${download.etaSeconds}s left`
                      : '42% · Notification active'}
                  </p>
                </div>
                {download.isRunning && (
                  <button
                    type="button"
                    onClick={handleCancelDownload}
                    className={`shrink-0 text-[11px] font-semibold ${m3.primaryText} cursor-pointer`}
                  >
                    Cancel
                  </button>
                )}
              </div>
              <div className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${deviceDark ? 'bg-[#27272E]' : 'bg-[#E4DDD0]'}`}>
                <div
                  className={`h-full transition-[width] duration-300 ${m3.barFill}`}
                  style={{ width: `${download.isRunning ? Math.min(100, download.progress) : 42}%` }}
                />
              </div>
            </div>
          )}

          {/* Main App Body */}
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
                          active ? m3.primaryContainer : 'hover:bg-white/5'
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
                  <div className={isTablet ? 'col-span-6 space-y-3.5' : 'space-y-3.5'}>
                    {/* Minimal Brand Header */}
                    <div className="flex items-center gap-2.5 pt-0.5">
                      <TubebifyLogo size={32} />
                      <div>
                        <h2 className="font-display text-lg font-bold leading-tight tracking-tight">
                          Tubebify
                        </h2>
                        <p className={`text-[11px] ${m3.muted}`}>Save video &amp; music</p>
                      </div>
                    </div>

                    {/* Compact Link Card */}
                    <div className={`rounded-2xl border p-3.5 space-y-2.5 ${m3.surface}`}>
                      <div className="relative">
                        <input
                          type="text"
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          placeholder="Paste a YouTube or Spotify link"
                          className={`w-full rounded-xl border px-3 py-2.5 pr-9 text-xs outline-none transition-colors focus:border-[#D4AF6A] ${m3.input}`}
                        />
                        {urlInput ? (
                          <button
                            type="button"
                            onClick={handleClear}
                            aria-label="Clear link"
                            className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 ${m3.muted} hover:opacity-75 cursor-pointer`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handlePaste}
                            aria-label="Paste link"
                            className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 ${m3.muted} hover:opacity-75 cursor-pointer`}
                          >
                            <ClipboardPaste className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        <button
                          type="button"
                          onClick={handlePaste}
                          className={`col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${m3.chipIdle}`}
                        >
                          <ClipboardPaste className="h-3.5 w-3.5" />
                          Paste
                        </button>
                        <button
                          type="button"
                          onClick={handleAnalyze}
                          disabled={isAnalyzing}
                          className={`col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60 ${m3.primary}`}
                        >
                          <Search className="h-3.5 w-3.5" />
                          {isAnalyzing ? 'Checking…' : 'Find'}
                        </button>
                      </div>
                    </div>

                    {/* Compact Horizontal Preview Card */}
                    {preview && (
                      <div className={`flex items-center gap-3 rounded-2xl border p-3 ${m3.surface}`}>
                        <img
                          src={preview.thumbnail}
                          alt={preview.title}
                          referrerPolicy="no-referrer"
                          className="h-16 w-22 shrink-0 rounded-xl object-cover bg-black"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className={`text-[11px] font-semibold truncate ${m3.primaryText}`}>
                            {previewLabel}
                          </p>
                          <h3 className="text-xs font-semibold leading-snug line-clamp-2">
                            {preview.title}
                          </h3>
                          <p className={`text-[11px] truncate ${m3.muted}`}>{preview.uploader}</p>
                        </div>
                      </div>
                    )}

                    {/* Clean Active Progress Card */}
                    {download.isRunning && (
                      <div className={`rounded-2xl border p-3.5 space-y-2 ${m3.surfaceVar}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold">{download.title}</p>
                            <p className={`text-[11px] tabular-nums ${m3.muted}`}>
                              {download.trackIndex && download.totalTracks
                                ? `${download.trackIndex}/${download.totalTracks} · `
                                : ''}
                              {Math.round(download.progress)}% · {download.etaSeconds}s left
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleCancelDownload}
                            className={`text-xs font-medium ${m3.primaryText} cursor-pointer`}
                          >
                            Cancel
                          </button>
                        </div>
                        <div className={`h-1.5 w-full overflow-hidden rounded-full ${deviceDark ? 'bg-[#27272E]' : 'bg-[#DDD5C7]'}`}>
                          <div
                            className={`h-full transition-[width] duration-300 ${m3.barFill}`}
                            style={{ width: `${Math.min(100, download.progress)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Compact Options & Single Primary Action */}
                  <div className={isTablet ? 'col-span-6' : ''}>
                    <div className={`rounded-2xl border p-3.5 space-y-3 ${m3.surface}`}>
                      {!isSpotifyPreview ? (
                        <div className="grid grid-cols-2 gap-2">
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
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                category === cat ? m3.chipActive : m3.chipIdle
                              }`}
                            >
                              {cat === 'VIDEO' ? (
                                <FileVideo className="h-3.5 w-3.5" />
                              ) : (
                                <FileAudio className="h-3.5 w-3.5" />
                              )}
                              {cat === 'VIDEO' ? 'Video' : 'Audio'}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className={`text-xs ${m3.muted}`}>
                          Matches best audio with cover art
                        </p>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        {categoryPresets.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setPreset(item)}
                            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                              preset.id === item.id ? m3.chipActive : m3.chipIdle
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      {preview?.isPlaylist && (
                        <div className={`border-t pt-3 space-y-2.5 ${m3.divider}`}>
                          <div className={`grid grid-cols-2 rounded-xl border p-0.5 ${m3.divider}`}>
                            {(['SINGLE', 'PLAYLIST'] as DownloadMode[]).map((option) => (
                              <button
                                key={option}
                                type="button"
                                onClick={() => setMode(option)}
                                className={`rounded-lg py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                                  mode === option ? m3.primaryContainer : m3.muted
                                }`}
                              >
                                {option === 'SINGLE' ? 'Single' : 'All items'}
                              </button>
                            ))}
                          </div>

                          {mode === 'PLAYLIST' && (
                            <div className="space-y-2">
                              <button
                                type="button"
                                onClick={() => setShowRange((v) => !v)}
                                className={`flex w-full items-center justify-between text-[11px] font-medium ${m3.muted} cursor-pointer`}
                              >
                                <span>Pick range</span>
                                {showRange ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                              </button>
                              {showRange && (
                                <div className="grid grid-cols-2 gap-2">
                                  <input
                                    type="number"
                                    min={1}
                                    value={playlistStart}
                                    onChange={(e) => setPlaylistStart(e.target.value)}
                                    placeholder="From (1)"
                                    className={`w-full rounded-xl border px-2.5 py-1.5 text-xs tabular-nums outline-none ${m3.input}`}
                                  />
                                  <input
                                    type="number"
                                    min={1}
                                    value={playlistEnd}
                                    onChange={(e) => setPlaylistEnd(e.target.value)}
                                    placeholder="To (All)"
                                    className={`w-full rounded-xl border px-2.5 py-1.5 text-xs tabular-nums outline-none ${m3.input}`}
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={handleStartDownload}
                        disabled={download.isRunning}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${m3.primary}`}
                      >
                        <Download className="h-4 w-4" />
                        {isSpotifyPreview && itemCount > 1
                          ? `Download ${itemCount} Tracks`
                          : isSpotifyPreview
                            ? 'Download Audio'
                            : mode === 'PLAYLIST' && itemCount > 1
                              ? 'Download Playlist'
                              : 'Download'}
                      </button>

                      <p className={`text-[11px] text-center ${m3.muted}`}>
                        Saves to Downloads/Tubebify
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'library' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-lg font-bold tracking-tight">Library</h2>
                      <p className={`text-xs ${m3.muted}`}>Downloads/Tubebify</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast('Library refreshed')}
                      aria-label="Refresh library"
                      className={`rounded-full p-2 ${m3.muted} hover:bg-white/5 cursor-pointer`}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>

                  {library.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <FolderOpen className={`h-9 w-9 ${m3.muted}`} />
                      <p className="mt-3 text-sm font-semibold">Nothing saved yet</p>
                      <p className={`mt-1 max-w-[220px] text-xs ${m3.muted}`}>
                        Your saved videos, music, and playlists appear here.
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
                                onClick={() => showToast('Share sheet opened')}
                                aria-label="Share file"
                                className={`rounded-lg p-1.5 ${m3.muted} hover:opacity-80 cursor-pointer`}
                              >
                                <Share2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDelete({ kind: 'file', item: entry })}
                                aria-label="Delete file"
                                className={`rounded-lg p-1.5 ${m3.muted} hover:text-red-500 cursor-pointer`}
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
                                className={`rounded-lg p-1.5 ${m3.muted} hover:text-red-500 cursor-pointer`}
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
                                      onClick={() => showToast('Share sheet opened')}
                                      aria-label="Share file"
                                      className={`rounded-lg p-1 ${m3.muted} hover:opacity-80 cursor-pointer`}
                                    >
                                      <Share2 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDelete({ kind: 'file', item: child })}
                                      aria-label="Delete file"
                                      className={`rounded-lg p-1 ${m3.muted} hover:text-red-500 cursor-pointer`}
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

                  {/* Everyday Preferences */}
                  <div className={`rounded-2xl border p-4 space-y-3.5 ${m3.surface}`}>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold">Appearance</p>
                      <div className={`grid grid-cols-3 rounded-xl border p-0.5 ${m3.divider}`}>
                        {(['SYSTEM', 'LIGHT', 'DARK'] as ThemePreference[]).map((pref) => (
                          <button
                            key={pref}
                            type="button"
                            onClick={() => onDeviceThemeToggle(pref)}
                            className={`rounded-lg py-1.5 text-[11px] font-medium cursor-pointer ${
                              themePreference === pref ? m3.primaryContainer : m3.muted
                            }`}
                          >
                            {pref === 'SYSTEM' ? 'Auto' : pref === 'LIGHT' ? 'Light' : 'Dark'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className={`border-t pt-3 flex items-center justify-between gap-3 ${m3.divider}`}>
                      <div>
                        <p className="text-xs font-medium">Faster downloads</p>
                        <p className={`text-[11px] ${m3.muted}`}>Multi-part speed boost</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={useAria2c}
                        onClick={() => setUseAria2c((v) => !v)}
                        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                          useAria2c ? m3.barFill : deviceDark ? 'bg-[#27272E]' : 'bg-[#D6CEC0]'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                            useAria2c ? 'left-[22px]' : 'left-0.5'
                          }`}
                        />
                      </button>
                    </div>

                    <div className={`border-t pt-3 flex items-center justify-between gap-2 ${m3.divider}`}>
                      <div>
                        <p className="text-xs font-medium">Notifications</p>
                        <p className={`text-[11px] ${m3.muted}`}>{notificationsGranted ? 'On' : 'Off'}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationsGranted((g) => !g);
                          showToast(notificationsGranted ? 'Notifications muted' : 'Notifications on');
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${m3.chipIdle}`}
                      >
                        {notificationsGranted ? 'On' : 'Allow'}
                      </button>
                    </div>

                    <div className={`border-t pt-3 flex items-center justify-between text-xs ${m3.divider}`}>
                      <span>Save folder</span>
                      <span className={m3.muted}>Downloads/Tubebify</span>
                    </div>
                  </div>

                  {/* Simple App Updates Card */}
                  <div className={`rounded-2xl border p-4 space-y-2.5 ${m3.surface}`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">Tubebify</span>
                      <span className={`tabular-nums ${m3.muted}`}>v1.0.0</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCheckAppUpdates}
                      disabled={appUpdateChecking}
                      className={`w-full rounded-xl py-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${m3.primary}`}
                    >
                      {appUpdateChecking ? 'Checking…' : 'Check for Updates'}
                    </button>
                  </div>

                  {/* Collapsed Advanced Section */}
                  <div className={`overflow-hidden rounded-2xl border ${m3.surface}`}>
                    <button
                      type="button"
                      onClick={() => setShowAdvanced((v) => !v)}
                      className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold cursor-pointer"
                    >
                      <span>Advanced</span>
                      {showAdvanced ? (
                        <ChevronDown className={`h-4 w-4 ${m3.muted}`} />
                      ) : (
                        <ChevronRight className={`h-4 w-4 ${m3.muted}`} />
                      )}
                    </button>
                    {showAdvanced && (
                      <div className={`border-t px-4 pb-4 pt-3 space-y-2.5 text-xs ${m3.divider}`}>
                        <div className="flex items-center justify-between">
                          <span className={m3.muted}>Engine</span>
                          <span className="font-mono text-[11px]">{engineVersion}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className={m3.muted}>Device type</span>
                          <span className="font-mono text-[11px]">arm64-v8a</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleUpdateEngine}
                          disabled={engineUpdating}
                          className={`w-full rounded-xl border py-2 text-xs font-medium cursor-pointer disabled:opacity-60 ${m3.chipIdle}`}
                        >
                          {engineUpdating ? 'Updating…' : 'Update Engine'}
                        </button>
                        <input
                          type="url"
                          value={manifestUrl}
                          onChange={(e) => setManifestUrl(e.target.value)}
                          placeholder="Custom update URL (optional)"
                          className={`w-full rounded-xl border px-2.5 py-1.5 text-[11px] outline-none focus:border-[#D4AF6A] ${m3.input}`}
                        />
                      </div>
                    )}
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
                        active ? m3.primaryContainer : 'hover:bg-white/5'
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
            <div className="absolute bottom-[70px] left-3 right-3 z-20 rounded-xl border border-[#27272E] bg-[#1A1A1F] px-3.5 py-2 text-xs text-[#F4F3EF] shadow-lg text-center">
              {snackbar}
            </div>
          )}

          {/* App Update Dialog */}
          {showAppUpdateDialog && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-5">
              <div className={`w-full max-w-[290px] rounded-3xl border p-5 shadow-2xl space-y-2.5 ${m3.surface}`}>
                <h3 className="text-sm font-semibold">New Version · 1.1.0</h3>
                <p className={`text-xs ${m3.muted}`}>
                  Faster Spotify matching and smoother background saves.
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAppUpdateDialog(false)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${m3.muted}`}
                  >
                    Later
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAppUpdateDialog(false);
                      showToast('Download started in browser');
                    }}
                    className={`rounded-xl px-4 py-1.5 text-xs font-semibold cursor-pointer ${m3.primary}`}
                  >
                    Download
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Notification Permission Prompt */}
          {showPermissionDialog && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-5">
              <div className={`w-full max-w-[280px] rounded-3xl border p-5 text-center shadow-2xl ${m3.surface}`}>
                <h3 className="text-sm font-semibold">Allow notifications?</h3>
                <p className={`mt-1.5 text-xs ${m3.muted}`}>
                  See download progress while using other apps.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsGranted(true);
                      onDismissPermissionDialog();
                      showToast('Notifications on');
                    }}
                    className={`w-full rounded-xl py-2 text-xs font-semibold cursor-pointer ${m3.primary}`}
                  >
                    Allow
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsGranted(false);
                      onDismissPermissionDialog();
                      showToast('Notifications off');
                    }}
                    className={`w-full rounded-xl border py-2 text-xs font-medium cursor-pointer ${m3.chipIdle}`}
                  >
                    Not now
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Media Preview Dialog */}
          {openedMedia && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-5">
              <div className={`w-full max-w-[290px] overflow-hidden rounded-3xl border shadow-2xl ${m3.surface}`}>
                <div className="relative aspect-video bg-black">
                  <img
                    src={openedMedia.thumbnail || SAMPLE_DRONE_THUMB}
                    alt={openedMedia.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D4AF6A] text-[#141008]">
                      <Play className="h-5 w-5 ml-0.5" />
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-2">
                  <p className="text-xs font-semibold leading-snug break-all">{openedMedia.name}</p>
                  <p className={`text-[11px] tabular-nums ${m3.muted}`}>
                    {openedMedia.extension.toUpperCase()} · {formatFileSize(openedMedia.sizeBytes)}
                  </p>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => setOpenedMedia(null)}
                      className={`rounded-xl px-4 py-1.5 text-xs font-semibold cursor-pointer ${m3.primary}`}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Delete Confirmation */}
          {pendingDelete && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-5">
              <div className={`w-full max-w-[280px] rounded-3xl border p-5 shadow-2xl ${m3.surface}`}>
                <h3 className="text-sm font-semibold">
                  {pendingDelete.kind === 'folder' ? 'Delete folder?' : 'Delete file?'}
                </h3>
                <p className={`mt-1.5 text-xs ${m3.muted}`}>
                  {pendingDelete.kind === 'folder'
                    ? `Remove "${pendingDelete.item.name}" and its ${pendingDelete.item.children.length} files?`
                    : `Remove "${pendingDelete.item.name}"?`}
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
                    className="rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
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
