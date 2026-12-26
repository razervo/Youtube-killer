package com.mediaconverter.app.engine

import android.content.Context
import com.mediaconverter.app.model.DownloadMode
import com.mediaconverter.app.model.DownloadRequestConfig
import com.mediaconverter.app.model.EngineState
import com.mediaconverter.app.model.EngineUpdateState
import com.mediaconverter.app.model.MediaCategory
import com.mediaconverter.app.model.MediaPreview
import com.mediaconverter.app.model.MediaSourceType
import com.mediaconverter.app.model.OutputPreset
import com.mediaconverter.app.model.SpotifyTrack
import com.yausername.aria2c.Aria2c
import com.yausername.ffmpeg.FFmpeg
import com.yausername.youtubedl_android.YoutubeDL
import com.yausername.youtubedl_android.YoutubeDLRequest
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File

object DownloadEngine {

    private val playlistProgressRegex =
        Regex("""Downloading (?:item|video) (\d+) of (\d+)""", RegexOption.IGNORE_CASE)

    /**
     * Safely initializes YoutubeDL, FFmpeg, and Aria2c off the main thread.
     */
    suspend fun initialize(context: Context): EngineState = withContext(Dispatchers.IO) {
        val appContext = context.applicationContext
        try {
            YoutubeDL.getInstance().init(appContext)
            val ffmpegReady = runCatching {
                FFmpeg.getInstance().init(appContext)
                true
            }.getOrDefault(false)
            val aria2cReady = runCatching {
                Aria2c.getInstance().init(appContext)
                true
            }.getOrDefault(false)
            val version = YoutubeDL.getInstance().versionName(appContext)
                ?: YoutubeDL.getInstance().version(appContext)
                ?: "Installed"

            EngineState.Ready(
                ytdlpVersion = version,
                ffmpegReady = ffmpegReady,
                aria2cReady = aria2cReady
            )
        } catch (t: Throwable) {
            EngineState.Error(t.message ?: "Failed to initialize extraction engine.")
        }
    }

    /**
     * Updates the embedded yt-dlp binary on the STABLE channel.
     */
    suspend fun updateEngine(context: Context): Pair<EngineUpdateState, String> =
        withContext(Dispatchers.IO) {
            try {
                val status = YoutubeDL.getInstance().updateYoutubeDL(
                    context.applicationContext,
                    YoutubeDL.UpdateChannel.STABLE
                )
                val version = YoutubeDL.getInstance().versionName(context.applicationContext)
                    ?: "Latest"
                when (status) {
                    YoutubeDL.UpdateStatus.DONE ->
                        EngineUpdateState.UPDATED to "Extraction engine updated to $version."
                    YoutubeDL.UpdateStatus.ALREADY_UP_TO_DATE ->
                        EngineUpdateState.ALREADY_UP_TO_DATE to "Extraction engine is already up to date ($version)."
                    else ->
                        EngineUpdateState.FAILED to "Engine update returned unexpected status."
                }
            } catch (t: Throwable) {
                EngineUpdateState.FAILED to (t.message ?: "Unable to update extraction engine.")
            }
        }

    /**
     * Routes Spotify URLs to SpotifyMetadataResolver and all other URLs to
     * yt-dlp (--dump-single-json --flat-playlist).
     */
    suspend fun analyzeUrl(url: String): Result<MediaPreview> = withContext(Dispatchers.IO) {
        val trimmed = url.trim()
        if (SpotifyMetadataResolver.isSpotifyUrl(trimmed)) {
            return@withContext SpotifyMetadataResolver.resolve(trimmed)
        }

        runCatching {
            val request = YoutubeDLRequest(trimmed).apply {
                addOption("--dump-single-json")
                addOption("--flat-playlist")
                addOption("--no-warnings")
            }
            val response = YoutubeDL.getInstance().execute(request)
            val raw = response.out.trim()
            val jsonStart = raw.indexOf('{')
            require(jsonStart >= 0) { "No metadata returned for this URL." }

            val json = JSONObject(raw.substring(jsonStart))
            val type = json.optString("_type", "video")
            val entries = json.optJSONArray("entries")
            val isPlaylist = type.equals("playlist", ignoreCase = true) || entries != null
            val playlistCount = when {
                entries != null -> entries.length()
                json.has("playlist_count") -> json.optInt("playlist_count", 0)
                else -> 0
            }

            val thumbnail = json.optString("thumbnail").takeIf { it.isNotBlank() }
                ?: json.optJSONArray("thumbnails")?.let { arr ->
                    if (arr.length() > 0) arr.optJSONObject(arr.length() - 1)?.optString("url")
                    else null
                }
                ?: entries?.optJSONObject(0)?.optString("thumbnail")?.takeIf { it.isNotBlank() }

            MediaPreview(
                url = trimmed,
                title = json.optString("title").ifBlank { "Untitled media" },
                uploader = json.optString("uploader")
                    .ifBlank { json.optString("channel") }
                    .ifBlank { json.optString("extractor_key", "Unknown uploader") },
                thumbnailUrl = thumbnail,
                sourceType = if (isPlaylist) MediaSourceType.PLAYLIST else MediaSourceType.VIDEO,
                isPlaylist = isPlaylist,
                playlistCount = playlistCount,
                durationSeconds = json.optLong("duration", -1L).takeIf { it > 0 }
            )
        }
    }

    /**
     * Builds the exact YoutubeDLRequest for either video (MP4) or audio (MP3/M4A).
     */
    fun buildDownloadRequest(
        config: DownloadRequestConfig,
        outputDir: File
    ): YoutubeDLRequest {
        val outputTemplate = if (config.mode == DownloadMode.PLAYLIST) {
            "${outputDir.absolutePath}/%(playlist_index)02d - %(title).120B.%(ext)s"
        } else {
            "${outputDir.absolutePath}/%(title).120B.%(ext)s"
        }

        return YoutubeDLRequest(config.url.trim()).apply {
            addOption("--no-mtime")
            addOption("-o", outputTemplate)

            when (config.mode) {
                DownloadMode.SINGLE -> addOption("--no-playlist")
                DownloadMode.PLAYLIST -> {
                    addOption("--yes-playlist")
                    addOption("--ignore-errors")
                    config.playlistStart?.takeIf { it > 0 }?.let {
                        addOption("--playlist-start", it.toString())
                    }
                    config.playlistEnd?.takeIf { it > 0 }?.let {
                        addOption("--playlist-end", it.toString())
                    }
                }
            }

            if (config.preset.category == MediaCategory.VIDEO) {
                config.preset.formatSelector?.let { addOption("-f", it) }
                addOption("--merge-output-format", "mp4")
            } else {
                addOption("-x")
                config.preset.audioFormat?.let { addOption("--audio-format", it) }
                config.preset.audioQuality?.let { addOption("--audio-quality", it) }
                addOption("--embed-thumbnail")
                addOption("--add-metadata")
            }

            if (config.useAria2c) {
                addOption("--downloader", "libaria2c.so")
                addOption("--downloader-args", "aria2c:-x 4 -s 4 -k 1M")
            }
        }
    }

    /**
     * Builds a yt-dlp search-and-convert request for a resolved public Spotify track.
     */
    fun buildSpotifyTrackRequest(
        track: SpotifyTrack,
        trackIndex: Int?,
        preset: OutputPreset,
        useAria2c: Boolean,
        outputDir: File
    ): YoutubeDLRequest {
        val safeTitle = sanitizeFilename(track.title)
        val safeArtist = sanitizeFilename(track.artist)
        val prefix = if (trackIndex != null) "%02d - ".format(trackIndex) else ""
        val filename = listOf(safeArtist, safeTitle).filter { it.isNotBlank() }.joinToString(" - ")
        val outputTemplate = "${outputDir.absolutePath}/$prefix$filename.%(ext)s"

        val audioFormat = preset.audioFormat ?: "mp3"
        val audioQuality = preset.audioQuality ?: "320K"
        val ppArgs = buildString {
            append("ffmpeg:")
            append("-metadata title=\"${escapeMeta(track.title)}\" ")
            if (track.artist.isNotBlank()) {
                append("-metadata artist=\"${escapeMeta(track.artist)}\" ")
            }
            if (track.album.isNotBlank()) {
                append("-metadata album=\"${escapeMeta(track.album)}\"")
            }
        }.trim()

        return YoutubeDLRequest("ytsearch1:${track.searchQuery}").apply {
            addOption("--no-mtime")
            addOption("--no-playlist")
            addOption("-o", outputTemplate)
            addOption("-x")
            addOption("--audio-format", audioFormat)
            addOption("--audio-quality", audioQuality)
            addOption("--embed-thumbnail")
            addOption("--add-metadata")
            addOption("--postprocessor-args", ppArgs)

            if (useAria2c) {
                addOption("--downloader", "libaria2c.so")
                addOption("--downloader-args", "aria2c:-x 4 -s 4 -k 1M")
            }
        }
    }

    fun parsePlaylistProgress(line: String): Pair<Int, Int>? {
        val match = playlistProgressRegex.find(line) ?: return null
        val current = match.groupValues.getOrNull(1)?.toIntOrNull() ?: return null
        val total = match.groupValues.getOrNull(2)?.toIntOrNull() ?: return null
        return current to total
    }

    fun cancel(processId: String): Boolean {
        if (processId.isBlank()) return false
        return runCatching {
            YoutubeDL.getInstance().destroyProcessById(processId)
        }.getOrDefault(false)
    }

    private fun sanitizeFilename(raw: String): String =
        raw.replace(Regex("[\\\\/:*?\"<>|]"), "_").replace(Regex("\\s+"), " ").trim().take(72)

    private fun escapeMeta(raw: String): String =
        raw.replace("\"", "'").replace("\\", "")
}
