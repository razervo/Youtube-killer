package com.mediaconverter.app.model

import android.net.Uri
import java.io.File

enum class DownloadMode(val label: String) {
    SINGLE("Single Video"),
    PLAYLIST("Entire Playlist")
}

enum class MediaCategory(val label: String) {
    VIDEO("Video (MP4)"),
    AUDIO("Audio (MP3 / M4A)")
}

enum class MediaSourceType(val label: String) {
    VIDEO("Single Video"),
    PLAYLIST("Playlist"),
    SPOTIFY_TRACK("Spotify Track"),
    SPOTIFY_ALBUM("Spotify Album"),
    SPOTIFY_PLAYLIST("Spotify Playlist")
}

enum class OutputPreset(
    val id: String,
    val label: String,
    val category: MediaCategory,
    val extension: String,
    val formatSelector: String? = null,
    val audioFormat: String? = null,
    val audioQuality: String? = null
) {
    VIDEO_BEST(
        id = "video_best",
        label = "Best",
        category = MediaCategory.VIDEO,
        extension = "mp4",
        formatSelector = "bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best"
    ),
    VIDEO_1080P(
        id = "video_1080p",
        label = "1080p",
        category = MediaCategory.VIDEO,
        extension = "mp4",
        formatSelector = "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=1080]+bestaudio/best[height<=1080]"
    ),
    VIDEO_720P(
        id = "video_720p",
        label = "720p",
        category = MediaCategory.VIDEO,
        extension = "mp4",
        formatSelector = "bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=720]+bestaudio/best[height<=720]"
    ),
    VIDEO_480P(
        id = "video_480p",
        label = "480p",
        category = MediaCategory.VIDEO,
        extension = "mp4",
        formatSelector = "bestvideo[height<=480][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=480]+bestaudio/best[height<=480]"
    ),
    AUDIO_MP3_320(
        id = "audio_mp3_320",
        label = "MP3 320kbps",
        category = MediaCategory.AUDIO,
        extension = "mp3",
        audioFormat = "mp3",
        audioQuality = "320K"
    ),
    AUDIO_MP3_192(
        id = "audio_mp3_192",
        label = "MP3 192kbps",
        category = MediaCategory.AUDIO,
        extension = "mp3",
        audioFormat = "mp3",
        audioQuality = "192K"
    ),
    AUDIO_M4A(
        id = "audio_m4a",
        label = "M4A",
        category = MediaCategory.AUDIO,
        extension = "m4a",
        audioFormat = "m4a",
        audioQuality = "0"
    );

    companion object {
        fun byId(id: String?): OutputPreset =
            entries.firstOrNull { it.id == id } ?: VIDEO_1080P
    }
}

sealed interface EngineState {
    data object Initializing : EngineState
    data class Ready(
        val ytdlpVersion: String,
        val ffmpegReady: Boolean,
        val aria2cReady: Boolean
    ) : EngineState
    data class Error(val message: String) : EngineState
}

enum class EngineUpdateState {
    IDLE,
    UPDATING,
    UPDATED,
    ALREADY_UP_TO_DATE,
    FAILED
}

data class SpotifyTrack(
    val title: String,
    val artist: String,
    val album: String,
    val coverUrl: String? = null,
    val durationMs: Long? = null
) {
    val searchQuery: String
        get() = listOf(artist, title).filter { it.isNotBlank() }.joinToString(" - ") + " audio"
}

data class MediaPreview(
    val url: String,
    val title: String,
    val uploader: String,
    val thumbnailUrl: String?,
    val sourceType: MediaSourceType,
    val isPlaylist: Boolean,
    val playlistCount: Int,
    val durationSeconds: Long?,
    val spotifyTracks: List<SpotifyTrack> = emptyList()
)

data class DownloadRequestConfig(
    val url: String,
    val title: String,
    val mode: DownloadMode,
    val preset: OutputPreset,
    val playlistStart: Int?,
    val playlistEnd: Int?,
    val useAria2c: Boolean,
    val spotifyTracks: List<SpotifyTrack> = emptyList()
)

data class ActiveDownloadState(
    val isRunning: Boolean = false,
    val processId: String = "",
    val title: String = "",
    val progressPercent: Float = 0f,
    val etaSeconds: Long = -1L,
    val statusLine: String = "",
    val currentTrackIndex: Int? = null,
    val totalTracks: Int? = null,
    val lastCompletedMessage: String? = null,
    val errorMessage: String? = null
)

data class AppUpdateInfo(
    val versionCode: Int,
    val versionName: String,
    val changelog: String,
    val minSdk: Int,
    val abi: String,
    val downloadUrl: String,
    val sizeBytes: Long,
    val sha256: String
)

sealed interface AppUpdateState {
    data object Idle : AppUpdateState
    data object NotConfigured : AppUpdateState
    data object Checking : AppUpdateState
    data class UpToDate(val currentVersion: String) : AppUpdateState
    data class UpdateAvailable(val info: AppUpdateInfo) : AppUpdateState
    data class Error(val message: String) : AppUpdateState
}

sealed interface LibraryEntry {
    val id: String
    val name: String
    val lastModified: Long

    data class MediaFile(
        override val id: String,
        override val name: String,
        override val lastModified: Long,
        val extension: String,
        val sizeBytes: Long,
        val mimeType: String,
        val file: File?,
        val contentUri: Uri?
    ) : LibraryEntry

    data class PlaylistFolder(
        override val id: String,
        override val name: String,
        override val lastModified: Long,
        val folder: File?,
        val children: List<MediaFile>
    ) : LibraryEntry {
        val totalSizeBytes: Long get() = children.sumOf { it.sizeBytes }
    }
}

enum class ThemePreference(val label: String) {
    SYSTEM("System"),
    LIGHT("Light"),
    DARK("Dark")
}
