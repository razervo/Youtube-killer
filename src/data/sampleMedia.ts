export type DownloadMode = 'SINGLE' | 'PLAYLIST';
export type MediaCategory = 'VIDEO' | 'AUDIO';
export type MediaSourceType =
  | 'VIDEO'
  | 'PLAYLIST'
  | 'SPOTIFY_TRACK'
  | 'SPOTIFY_ALBUM'
  | 'SPOTIFY_PLAYLIST';
export type ThemePreference = 'SYSTEM' | 'LIGHT' | 'DARK';

export interface OutputPreset {
  id: string;
  label: string;
  category: MediaCategory;
  extension: 'mp4' | 'mp3' | 'm4a';
  formatSelector?: string;
  audioFormat?: string;
  audioQuality?: string;
}

export const OUTPUT_PRESETS: OutputPreset[] = [
  {
    id: 'video_best',
    label: 'Best',
    category: 'VIDEO',
    extension: 'mp4',
    formatSelector: 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best',
  },
  {
    id: 'video_1080p',
    label: '1080p',
    category: 'VIDEO',
    extension: 'mp4',
    formatSelector: 'bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=1080]+bestaudio/best[height<=1080]',
  },
  {
    id: 'video_720p',
    label: '720p',
    category: 'VIDEO',
    extension: 'mp4',
    formatSelector: 'bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=720]+bestaudio/best[height<=720]',
  },
  {
    id: 'video_480p',
    label: '480p',
    category: 'VIDEO',
    extension: 'mp4',
    formatSelector: 'bestvideo[height<=480][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=480]+bestaudio/best[height<=480]',
  },
  {
    id: 'audio_mp3_320',
    label: 'MP3 320kbps',
    category: 'AUDIO',
    extension: 'mp3',
    audioFormat: 'mp3',
    audioQuality: '320K',
  },
  {
    id: 'audio_mp3_192',
    label: 'MP3 192kbps',
    category: 'AUDIO',
    extension: 'mp3',
    audioFormat: 'mp3',
    audioQuality: '192K',
  },
  {
    id: 'audio_m4a',
    label: 'M4A',
    category: 'AUDIO',
    extension: 'm4a',
    audioFormat: 'm4a',
    audioQuality: '0',
  },
];

export interface MediaPreview {
  url: string;
  title: string;
  uploader: string;
  thumbnail: string;
  sourceType: MediaSourceType;
  isPlaylist: boolean;
  playlistCount: number;
  durationLabel: string;
  sampleTrackQuery?: string;
}

export interface LibraryFileItem {
  kind: 'file';
  id: string;
  name: string;
  extension: 'mp4' | 'mp3' | 'm4a';
  sizeBytes: number;
  addedLabel: string;
  thumbnail?: string;
}

export interface LibraryFolderItem {
  kind: 'folder';
  id: string;
  name: string;
  children: LibraryFileItem[];
}

export type LibraryEntry = LibraryFileItem | LibraryFolderItem;

export const SAMPLE_VIDEO_PREVIEW: MediaPreview = {
  url: 'https://example.org/watch?v=analog-synth-session',
  title: 'Late Night Analog Synth Session — Live Studio Jam',
  uploader: 'Field & Tape Audio',
  thumbnail: '/src/assets/images/thumb_studio_session_1798225528278.jpg',
  sourceType: 'VIDEO',
  isPlaylist: false,
  playlistCount: 0,
  durationLabel: '14:28',
};

export const SAMPLE_PLAYLIST_PREVIEW: MediaPreview = {
  url: 'https://example.org/playlist?list=PL-rainy-tokyo-ambient',
  title: 'Rainy Tokyo Dusk — Ambient Field Recordings',
  uploader: 'Kyoto Sound Archive',
  thumbnail: '/src/assets/images/thumb_urban_lofi_1798225527958.jpg',
  sourceType: 'PLAYLIST',
  isPlaylist: true,
  playlistCount: 4,
  durationLabel: '4 videos',
};

export const SAMPLE_SPOTIFY_PREVIEW: MediaPreview = {
  url: 'https://open.spotify.com/playlist/37i9dQZF1DX8Uebhn9wzrS',
  title: 'After Hours Analog — Late Night Selects',
  uploader: 'Curated Public Playlist',
  thumbnail: '/src/assets/images/thumb_studio_session_1798225528278.jpg',
  sourceType: 'SPOTIFY_PLAYLIST',
  isPlaylist: true,
  playlistCount: 4,
  durationLabel: '4 tracks',
  sampleTrackQuery: 'Field & Tape - Midnight Tape Loop audio',
};

export const SAMPLE_DRONE_THUMB = '/src/assets/images/thumb_alpine_drone_1798225530215.jpg';

export const INITIAL_LIBRARY: LibraryEntry[] = [
  {
    kind: 'folder',
    id: 'folder_alpine',
    name: 'Alpine Sunrise Aerials',
    children: [
      {
        kind: 'file',
        id: 'alp_1',
        name: '01 - Misty Pine Valley at Dawn.mp4',
        extension: 'mp4',
        sizeBytes: 148_400_000,
        addedLabel: 'Today',
        thumbnail: SAMPLE_DRONE_THUMB,
      },
      {
        kind: 'file',
        id: 'alp_2',
        name: '02 - Ridge Traverse in Golden Light.mp4',
        extension: 'mp4',
        sizeBytes: 112_900_000,
        addedLabel: 'Today',
        thumbnail: SAMPLE_DRONE_THUMB,
      },
    ],
  },
  {
    kind: 'file',
    id: 'file_synth',
    name: 'Analog Synth Session (Live).mp3',
    extension: 'mp3',
    sizeBytes: 34_620_000,
    addedLabel: 'Yesterday',
    thumbnail: '/src/assets/images/thumb_studio_session_1798225528278.jpg',
  },
  {
    kind: 'file',
    id: 'file_rain',
    name: 'Tokyo Side Street Rain Loop.m4a',
    extension: 'm4a',
    sizeBytes: 18_250_000,
    addedLabel: 'Dec 22',
    thumbnail: '/src/assets/images/thumb_urban_lofi_1798225527958.jpg',
  },
];

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function buildCliCommand(params: {
  url: string;
  mode: DownloadMode;
  preset: OutputPreset;
  playlistStart: string;
  playlistEnd: string;
  useAria2c: boolean;
  playlistTitle?: string;
  isSpotify?: boolean;
  spotifyQuery?: string;
}): string {
  const safeFolder = (params.playlistTitle || 'Playlist').replace(/[\\/:*?"<>|]/g, '_');

  if (params.isSpotify) {
    const out =
      params.mode === 'PLAYLIST'
        ? `Downloads/Tubebify/${safeFolder}/%02d - %(title)s.%(ext)s`
        : 'Downloads/Tubebify/%(title)s.%(ext)s';
    const parts = [
      'yt-dlp',
      '--no-mtime',
      '--no-playlist',
      '-o',
      `"${out}"`,
      '-x',
      '--audio-format',
      params.preset.audioFormat || 'mp3',
      '--audio-quality',
      params.preset.audioQuality || '320K',
      '--embed-thumbnail',
      '--add-metadata',
      '--postprocessor-args',
      '"ffmpeg:-metadata title=... -metadata artist=... -metadata album=..."',
    ];
    if (params.useAria2c) {
      parts.push('--downloader', 'libaria2c.so', '--downloader-args', '"aria2c:-x 4 -s 4 -k 1M"');
    }
    parts.push(`"ytsearch1:${params.spotifyQuery || 'Artist - Track Title audio'}"`);
    return parts.join(' ');
  }

  const safeUrl = params.url.trim() || 'https://...';
  const parts: string[] = ['yt-dlp', '--no-mtime'];

  const folder =
    params.mode === 'PLAYLIST'
      ? `Downloads/Tubebify/${safeFolder}/%(playlist_index)02d - %(title).120B.%(ext)s`
      : 'Downloads/Tubebify/%(title).120B.%(ext)s';

  parts.push('-o', `"${folder}"`);

  if (params.mode === 'SINGLE') {
    parts.push('--no-playlist');
  } else {
    parts.push('--yes-playlist', '--ignore-errors');
    if (params.playlistStart.trim()) {
      parts.push('--playlist-start', params.playlistStart.trim());
    }
    if (params.playlistEnd.trim()) {
      parts.push('--playlist-end', params.playlistEnd.trim());
    }
  }

  if (params.preset.category === 'VIDEO') {
    parts.push('-f', `"${params.preset.formatSelector}"`, '--merge-output-format', 'mp4');
  } else {
    parts.push(
      '-x',
      '--audio-format',
      params.preset.audioFormat || 'mp3',
      '--audio-quality',
      params.preset.audioQuality || '320K',
      '--embed-thumbnail',
      '--add-metadata'
    );
  }

  if (params.useAria2c) {
    parts.push('--downloader', 'libaria2c.so', '--downloader-args', '"aria2c:-x 4 -s 4 -k 1M"');
  }

  parts.push(`"${safeUrl}"`);
  return parts.join(' ');
}
