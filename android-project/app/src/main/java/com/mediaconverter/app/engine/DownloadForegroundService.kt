package com.mediaconverter.app.engine

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.mediaconverter.app.MainActivity
import com.mediaconverter.app.R
import com.mediaconverter.app.model.ActiveDownloadState
import com.mediaconverter.app.model.DownloadMode
import com.mediaconverter.app.model.DownloadRequestConfig
import com.mediaconverter.app.model.OutputPreset
import com.mediaconverter.app.model.SpotifyTrack
import com.mediaconverter.app.storage.MediaStorage
import com.yausername.youtubedl_android.YoutubeDL
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

class DownloadForegroundService : Service() {

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var activeJob: Job? = null
    private var activeProcessId: String = ""

    private lateinit var notificationManager: NotificationManager

    override fun onCreate() {
        super.onCreate()
        notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        ensureNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> {
                val url = intent.getStringExtra(EXTRA_URL).orEmpty()
                val title = intent.getStringExtra(EXTRA_TITLE).orEmpty().ifBlank { "Tubebify Download" }
                val modeName = intent.getStringExtra(EXTRA_MODE) ?: DownloadMode.SINGLE.name
                val presetId = intent.getStringExtra(EXTRA_PRESET_ID)
                val startIdx = intent.getIntExtra(EXTRA_PLAYLIST_START, -1).takeIf { it > 0 }
                val endIdx = intent.getIntExtra(EXTRA_PLAYLIST_END, -1).takeIf { it > 0 }
                val useAria2c = intent.getBooleanExtra(EXTRA_USE_ARIA2C, false)
                val spotifyTracks = decodeSpotifyTracks(intent.getStringExtra(EXTRA_SPOTIFY_TRACKS_JSON))

                val config = DownloadRequestConfig(
                    url = url,
                    title = title,
                    mode = runCatching { DownloadMode.valueOf(modeName) }.getOrDefault(DownloadMode.SINGLE),
                    preset = OutputPreset.byId(presetId),
                    playlistStart = startIdx,
                    playlistEnd = endIdx,
                    useAria2c = useAria2c,
                    spotifyTracks = spotifyTracks
                )
                startDownloadJob(config)
            }
            ACTION_CANCEL -> {
                val targetId = intent.getStringExtra(EXTRA_PROCESS_ID).orEmpty().ifBlank { activeProcessId }
                cancelActiveDownload(targetId)
            }
        }
        return START_NOT_STICKY
    }

    private fun startDownloadJob(config: DownloadRequestConfig) {
        if (activeJob?.isActive == true) {
            return
        }

        val processId = "tb_${UUID.randomUUID().toString().take(8)}"
        activeProcessId = processId

        _downloadState.value = ActiveDownloadState(
            isRunning = true,
            processId = processId,
            title = config.title,
            progressPercent = 0f,
            etaSeconds = -1L,
            statusLine = if (config.spotifyTracks.isNotEmpty()) {
                "Matching Spotify metadata via yt-dlp…"
            } else {
                "Preparing download…"
            }
        )

        val initialNotification = buildNotification(
            title = config.title,
            contentText = _downloadState.value.statusLine,
            progress = 0,
            indeterminate = true,
            processId = processId
        )

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                initialNotification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            )
        } else {
            startForeground(NOTIFICATION_ID, initialNotification)
        }

        activeJob = serviceScope.launch {
            val stagingDir = MediaStorage.createStagingDir(applicationContext, processId)
            try {
                var lastNotifTime = 0L

                if (config.spotifyTracks.isNotEmpty()) {
                    // Apply optional playlist range bounds for Spotify albums/playlists
                    val startOffset = ((config.playlistStart ?: 1) - 1).coerceIn(0, config.spotifyTracks.lastIndex)
                    val endOffset = (config.playlistEnd ?: config.spotifyTracks.size)
                        .coerceIn(startOffset + 1, config.spotifyTracks.size)
                    val queue = config.spotifyTracks.subList(startOffset, endOffset)
                    val total = queue.size

                    queue.forEachIndexed { idx, track ->
                        val trackNumber = startOffset + idx + 1
                        val trackPid = "${processId}_${idx}"
                        activeProcessId = trackPid

                        _downloadState.update {
                            it.copy(
                                currentTrackIndex = idx + 1,
                                totalTracks = total,
                                statusLine = "Matching [${idx + 1}/$total]: ${track.artist} - ${track.title}"
                            )
                        }

                        val request = DownloadEngine.buildSpotifyTrackRequest(
                            track = track,
                            trackIndex = if (config.mode == DownloadMode.PLAYLIST) trackNumber else null,
                            preset = config.preset,
                            useAria2c = config.useAria2c,
                            outputDir = stagingDir
                        )

                        YoutubeDL.getInstance().execute(request, trackPid) { progress, etaInSeconds, line ->
                            val trackFraction = (progress.coerceIn(0f, 100f)) / 100f
                            val overallPercent = (((idx + trackFraction) / total.toFloat()) * 100f).coerceIn(0f, 99f)

                            _downloadState.update { current ->
                                current.copy(
                                    progressPercent = overallPercent,
                                    etaSeconds = etaInSeconds,
                                    statusLine = line.ifBlank { current.statusLine },
                                    currentTrackIndex = idx + 1,
                                    totalTracks = total
                                )
                            }

                            val now = System.currentTimeMillis()
                            if (now - lastNotifTime >= 500L) {
                                lastNotifTime = now
                                val etaText = if (etaInSeconds > 0) " · ETA ${etaInSeconds}s" else ""
                                notificationManager.notify(
                                    NOTIFICATION_ID,
                                    buildNotification(
                                        title = config.title,
                                        contentText = "[${idx + 1}/$total] ${overallPercent.toInt()}%$etaText",
                                        progress = overallPercent.toInt(),
                                        indeterminate = false,
                                        processId = trackPid
                                    )
                                )
                            }
                        }
                    }
                } else {
                    val request = DownloadEngine.buildDownloadRequest(config, stagingDir)

                    YoutubeDL.getInstance().execute(request, processId) { progress, etaInSeconds, line ->
                        val parsedTrack = DownloadEngine.parsePlaylistProgress(line)
                        val safePercent = progress.coerceIn(0f, 100f)

                        _downloadState.update { current ->
                            current.copy(
                                progressPercent = if (safePercent > 0f) safePercent else current.progressPercent,
                                etaSeconds = etaInSeconds,
                                statusLine = line.ifBlank { current.statusLine },
                                currentTrackIndex = parsedTrack?.first ?: current.currentTrackIndex,
                                totalTracks = parsedTrack?.second ?: current.totalTracks
                            )
                        }

                        val now = System.currentTimeMillis()
                        if (now - lastNotifTime >= 500L || safePercent >= 100f) {
                            lastNotifTime = now
                            val state = _downloadState.value
                            val trackPrefix = if (state.currentTrackIndex != null && state.totalTracks != null) {
                                "[${state.currentTrackIndex}/${state.totalTracks}] "
                            } else {
                                ""
                            }
                            val etaText = if (etaInSeconds > 0) " · ETA ${etaInSeconds}s" else ""
                            notificationManager.notify(
                                NOTIFICATION_ID,
                                buildNotification(
                                    title = config.title,
                                    contentText = "$trackPrefix${safePercent.toInt()}%$etaText",
                                    progress = safePercent.toInt(),
                                    indeterminate = safePercent <= 0f,
                                    processId = processId
                                )
                            )
                        }
                    }
                }

                val isFolder = config.mode == DownloadMode.PLAYLIST || config.spotifyTracks.size > 1
                _downloadState.update {
                    it.copy(
                        progressPercent = 99f,
                        statusLine = "Saving to ${MediaStorage.getRelativeDisplayPath(
                            if (isFolder) config.title else null
                        )}"
                    )
                }

                val savedFiles = MediaStorage.exportStagedFiles(
                    context = applicationContext,
                    stagingDir = stagingDir,
                    playlistTitle = if (isFolder) config.title else null
                )

                val summary = if (savedFiles.isEmpty()) {
                    "Finished, no supported media files found."
                } else {
                    "Saved ${savedFiles.size} file${if (savedFiles.size == 1) "" else "s"} to Downloads/Tubebify/"
                }

                _downloadState.value = ActiveDownloadState(
                    isRunning = false,
                    progressPercent = 100f,
                    lastCompletedMessage = summary
                )
                postCompletionNotification(config.title, summary)
            } catch (_: CancellationException) {
                stagingDir.deleteRecursively()
                _downloadState.value = ActiveDownloadState(
                    isRunning = false,
                    errorMessage = "Download cancelled."
                )
            } catch (t: Throwable) {
                stagingDir.deleteRecursively()
                val msg = t.message?.takeIf { it.isNotBlank() } ?: "Download failed."
                _downloadState.value = ActiveDownloadState(
                    isRunning = false,
                    errorMessage = msg
                )
                postCompletionNotification("Download failed", msg)
            } finally {
                activeProcessId = ""
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
            }
        }
    }

    private fun cancelActiveDownload(processId: String) {
        DownloadEngine.cancel(processId)
        activeJob?.cancel()
        _downloadState.value = ActiveDownloadState(
            isRunning = false,
            errorMessage = "Download cancelled."
        )
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                getString(R.string.download_channel_name),
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = getString(R.string.download_channel_description)
                setShowBadge(false)
            }
            notificationManager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(
        title: String,
        contentText: String,
        progress: Int,
        indeterminate: Boolean,
        processId: String
    ): Notification {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val openPending = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val cancelIntent = Intent(this, DownloadForegroundService::class.java).apply {
            action = ACTION_CANCEL
            putExtra(EXTRA_PROCESS_ID, processId)
        }
        val cancelPending = PendingIntent.getService(
            this,
            1,
            cancelIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_download)
            .setContentTitle(title)
            .setContentText(contentText)
            .setOnlyAlertOnce(true)
            .setOngoing(true)
            .setProgress(100, progress, indeterminate)
            .setContentIntent(openPending)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Cancel", cancelPending)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .build()
    }

    private fun postCompletionNotification(title: String, message: String) {
        val notif = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_download_done)
            .setContentTitle(title)
            .setContentText(message)
            .setAutoCancel(true)
            .build()
        notificationManager.notify(COMPLETION_NOTIFICATION_ID, notif)
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        serviceScope.cancel()
        super.onDestroy()
    }

    companion object {
        const val CHANNEL_ID = "tubebify_downloads"
        const val NOTIFICATION_ID = 1001
        const val COMPLETION_NOTIFICATION_ID = 1002

        const val ACTION_START = "app.tubebify.media.action.START_DOWNLOAD"
        const val ACTION_CANCEL = "app.tubebify.media.action.CANCEL_DOWNLOAD"

        private const val EXTRA_URL = "extra_url"
        private const val EXTRA_TITLE = "extra_title"
        private const val EXTRA_MODE = "extra_mode"
        private const val EXTRA_PRESET_ID = "extra_preset_id"
        private const val EXTRA_PLAYLIST_START = "extra_playlist_start"
        private const val EXTRA_PLAYLIST_END = "extra_playlist_end"
        private const val EXTRA_USE_ARIA2C = "extra_use_aria2c"
        private const val EXTRA_SPOTIFY_TRACKS_JSON = "extra_spotify_tracks_json"
        private const val EXTRA_PROCESS_ID = "extra_process_id"

        private val _downloadState = MutableStateFlow(ActiveDownloadState())
        val downloadState: StateFlow<ActiveDownloadState> = _downloadState.asStateFlow()

        fun clearTransientMessages() {
            _downloadState.update { it.copy(lastCompletedMessage = null, errorMessage = null) }
        }

        fun startDownload(context: Context, config: DownloadRequestConfig) {
            val intent = Intent(context, DownloadForegroundService::class.java).apply {
                action = ACTION_START
                putExtra(EXTRA_URL, config.url)
                putExtra(EXTRA_TITLE, config.title)
                putExtra(EXTRA_MODE, config.mode.name)
                putExtra(EXTRA_PRESET_ID, config.preset.id)
                config.playlistStart?.let { putExtra(EXTRA_PLAYLIST_START, it) }
                config.playlistEnd?.let { putExtra(EXTRA_PLAYLIST_END, it) }
                putExtra(EXTRA_USE_ARIA2C, config.useAria2c)
                if (config.spotifyTracks.isNotEmpty()) {
                    putExtra(EXTRA_SPOTIFY_TRACKS_JSON, encodeSpotifyTracks(config.spotifyTracks))
                }
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun cancelDownload(context: Context, processId: String) {
            DownloadEngine.cancel(processId)
            val intent = Intent(context, DownloadForegroundService::class.java).apply {
                action = ACTION_CANCEL
                putExtra(EXTRA_PROCESS_ID, processId)
            }
            context.startService(intent)
        }

        private fun encodeSpotifyTracks(tracks: List<SpotifyTrack>): String {
            val arr = JSONArray()
            tracks.forEach { t ->
                arr.put(
                    JSONObject().apply {
                        put("title", t.title)
                        put("artist", t.artist)
                        put("album", t.album)
                        if (t.coverUrl != null) put("coverUrl", t.coverUrl)
                        if (t.durationMs != null) put("durationMs", t.durationMs)
                    }
                )
            }
            return arr.toString()
        }

        private fun decodeSpotifyTracks(raw: String?): List<SpotifyTrack> {
            if (raw.isNullOrBlank()) return emptyList()
            return runCatching {
                val arr = JSONArray(raw)
                buildList {
                    for (i in 0 until arr.length()) {
                        val obj = arr.optJSONObject(i) ?: continue
                        add(
                            SpotifyTrack(
                                title = obj.optString("title"),
                                artist = obj.optString("artist"),
                                album = obj.optString("album"),
                                coverUrl = obj.optString("coverUrl").takeIf { it.isNotBlank() },
                                durationMs = obj.optLong("durationMs", -1L).takeIf { it > 0 }
                            )
                        )
                    }
                }
            }.getOrDefault(emptyList())
        }
    }
}
