package com.mediaconverter.app.ui

import android.app.Application
import android.content.ClipboardManager
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.mediaconverter.app.BuildConfig
import com.mediaconverter.app.engine.AppUpdateChecker
import com.mediaconverter.app.engine.DownloadEngine
import com.mediaconverter.app.engine.DownloadForegroundService
import com.mediaconverter.app.model.ActiveDownloadState
import com.mediaconverter.app.model.AppUpdateState
import com.mediaconverter.app.model.DownloadMode
import com.mediaconverter.app.model.DownloadRequestConfig
import com.mediaconverter.app.model.EngineState
import com.mediaconverter.app.model.EngineUpdateState
import com.mediaconverter.app.model.LibraryEntry
import com.mediaconverter.app.model.MediaCategory
import com.mediaconverter.app.model.MediaPreview
import com.mediaconverter.app.model.MediaSourceType
import com.mediaconverter.app.model.OutputPreset
import com.mediaconverter.app.model.ThemePreference
import com.mediaconverter.app.storage.MediaStorage
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class MainUiState(
    val engineState: EngineState = EngineState.Initializing,
    val updateState: EngineUpdateState = EngineUpdateState.IDLE,
    val updateMessage: String? = null,
    val appUpdateState: AppUpdateState = AppUpdateState.Idle,
    val customManifestUrl: String = BuildConfig.UPDATE_MANIFEST_URL,
    val urlInput: String = "",
    val isAnalyzing: Boolean = false,
    val preview: MediaPreview? = null,
    val downloadMode: DownloadMode = DownloadMode.SINGLE,
    val playlistStart: String = "",
    val playlistEnd: String = "",
    val selectedCategory: MediaCategory = MediaCategory.VIDEO,
    val selectedPreset: OutputPreset = OutputPreset.VIDEO_1080P,
    val useAria2c: Boolean = false,
    val themePreference: ThemePreference = ThemePreference.DARK,
    val libraryItems: List<LibraryEntry> = emptyList(),
    val isScanningLibrary: Boolean = false,
    val activeDownload: ActiveDownloadState = ActiveDownloadState()
)

class MainViewModel(application: Application) : AndroidViewModel(application) {

    private val _uiState = MutableStateFlow(MainUiState())
    val uiState: StateFlow<MainUiState> = _uiState.asStateFlow()

    private val _snackbarEvents = MutableSharedFlow<String>()
    val snackbarEvents: SharedFlow<String> = _snackbarEvents.asSharedFlow()

    init {
        initializeEngine()
        refreshLibrary()
        observeServiceProgress()
    }

    private fun observeServiceProgress() {
        viewModelScope.launch {
            DownloadForegroundService.downloadState.collect { serviceState ->
                _uiState.update { it.copy(activeDownload = serviceState) }

                serviceState.lastCompletedMessage?.let { msg ->
                    _snackbarEvents.emit(msg)
                    refreshLibrary()
                    DownloadForegroundService.clearTransientMessages()
                }
                serviceState.errorMessage?.let { err ->
                    _snackbarEvents.emit(err)
                    DownloadForegroundService.clearTransientMessages()
                }
            }
        }
    }

    fun initializeEngine() {
        viewModelScope.launch {
            _uiState.update { it.copy(engineState = EngineState.Initializing) }
            val result = DownloadEngine.initialize(getApplication())
            _uiState.update { it.copy(engineState = result) }
            if (result is EngineState.Error) {
                _snackbarEvents.emit("Engine init failed: ${result.message}")
            }
        }
    }

    fun updateExtractionEngine() {
        if (_uiState.value.updateState == EngineUpdateState.UPDATING) return
        viewModelScope.launch {
            _uiState.update {
                it.copy(
                    updateState = EngineUpdateState.UPDATING,
                    updateMessage = "Checking STABLE channel…"
                )
            }
            val (status, message) = DownloadEngine.updateEngine(getApplication())
            _uiState.update { it.copy(updateState = status, updateMessage = message) }
            _snackbarEvents.emit(message)
            if (status == EngineUpdateState.UPDATED) {
                initializeEngine()
            }
        }
    }

    fun onManifestUrlChange(value: String) {
        _uiState.update { it.copy(customManifestUrl = value) }
    }

    fun checkForAppUpdates() {
        if (_uiState.value.appUpdateState == AppUpdateState.Checking) return
        val url = _uiState.value.customManifestUrl.trim()
        viewModelScope.launch {
            _uiState.update { it.copy(appUpdateState = AppUpdateState.Checking) }
            val result = AppUpdateChecker.checkForUpdates(url)
            _uiState.update { it.copy(appUpdateState = result) }
            when (result) {
                AppUpdateState.NotConfigured ->
                    _snackbarEvents.emit("Add your HTTPS update.json URL in Settings first.")
                is AppUpdateState.UpToDate ->
                    _snackbarEvents.emit("Tubebify ${result.currentVersion} is up to date.")
                is AppUpdateState.Error ->
                    _snackbarEvents.emit(result.message)
                else -> Unit
            }
        }
    }

    fun dismissAppUpdateDialog() {
        _uiState.update { it.copy(appUpdateState = AppUpdateState.Idle) }
    }

    fun onUrlChange(value: String) {
        _uiState.update { it.copy(urlInput = value) }
    }

    fun pasteFromClipboard() {
        val clipboard = getApplication<Application>()
            .getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val text = clipboard.primaryClip?.getItemAt(0)?.coerceToText(getApplication())?.toString()
        if (!text.isNullOrBlank()) {
            _uiState.update { it.copy(urlInput = text.trim()) }
        } else {
            viewModelScope.launch { _snackbarEvents.emit("Clipboard is empty.") }
        }
    }

    fun clearUrl() {
        _uiState.update {
            it.copy(urlInput = "", preview = null, playlistStart = "", playlistEnd = "")
        }
    }

    fun analyzeUrl() {
        val url = _uiState.value.urlInput.trim()
        if (url.isBlank()) {
            viewModelScope.launch { _snackbarEvents.emit("Enter a video, playlist, or Spotify URL first.") }
            return
        }
        val isSpotify = url.contains("open.spotify.com", ignoreCase = true) ||
            url.startsWith("spotify:", ignoreCase = true)
        if (!isSpotify && _uiState.value.engineState !is EngineState.Ready) {
            viewModelScope.launch { _snackbarEvents.emit("Extraction engine is still initializing.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isAnalyzing = true) }
            DownloadEngine.analyzeUrl(url)
                .onSuccess { preview ->
                    val isSpotifyPreview = preview.sourceType == MediaSourceType.SPOTIFY_TRACK ||
                        preview.sourceType == MediaSourceType.SPOTIFY_ALBUM ||
                        preview.sourceType == MediaSourceType.SPOTIFY_PLAYLIST
                    _uiState.update {
                        it.copy(
                            isAnalyzing = false,
                            preview = preview,
                            downloadMode = if (preview.isPlaylist) DownloadMode.PLAYLIST else DownloadMode.SINGLE,
                            selectedCategory = if (isSpotifyPreview) MediaCategory.AUDIO else it.selectedCategory,
                            selectedPreset = if (isSpotifyPreview && it.selectedPreset.category != MediaCategory.AUDIO) {
                                OutputPreset.AUDIO_MP3_320
                            } else {
                                it.selectedPreset
                            }
                        )
                    }
                }
                .onFailure { error ->
                    _uiState.update { it.copy(isAnalyzing = false) }
                    _snackbarEvents.emit(error.message ?: "Unable to analyze URL.")
                }
        }
    }

    fun setDownloadMode(mode: DownloadMode) {
        _uiState.update { it.copy(downloadMode = mode) }
    }

    fun setPlaylistStart(value: String) {
        if (value.all { it.isDigit() }) {
            _uiState.update { it.copy(playlistStart = value) }
        }
    }

    fun setPlaylistEnd(value: String) {
        if (value.all { it.isDigit() }) {
            _uiState.update { it.copy(playlistEnd = value) }
        }
    }

    fun setMediaCategory(category: MediaCategory) {
        val defaultPreset = if (category == MediaCategory.VIDEO) {
            OutputPreset.VIDEO_1080P
        } else {
            OutputPreset.AUDIO_MP3_320
        }
        _uiState.update { it.copy(selectedCategory = category, selectedPreset = defaultPreset) }
    }

    fun setOutputPreset(preset: OutputPreset) {
        _uiState.update { it.copy(selectedPreset = preset, selectedCategory = preset.category) }
    }

    fun setUseAria2c(enabled: Boolean) {
        _uiState.update { it.copy(useAria2c = enabled) }
    }

    fun setThemePreference(preference: ThemePreference) {
        _uiState.update { it.copy(themePreference = preference) }
    }

    fun startDownload() {
        val state = _uiState.value
        val url = state.urlInput.trim()
        if (url.isBlank()) {
            viewModelScope.launch { _snackbarEvents.emit("Paste or enter a URL to start downloading.") }
            return
        }
        if (state.engineState !is EngineState.Ready) {
            viewModelScope.launch { _snackbarEvents.emit("Please wait until the engine finishes initializing.") }
            return
        }
        if (state.activeDownload.isRunning) {
            viewModelScope.launch { _snackbarEvents.emit("A download is already running.") }
            return
        }

        val config = DownloadRequestConfig(
            url = url,
            title = state.preview?.title ?: "Tubebify Download",
            mode = state.downloadMode,
            preset = state.selectedPreset,
            playlistStart = state.playlistStart.toIntOrNull(),
            playlistEnd = state.playlistEnd.toIntOrNull(),
            useAria2c = state.useAria2c && state.engineState.aria2cReady,
            spotifyTracks = state.preview?.spotifyTracks.orEmpty()
        )
        DownloadForegroundService.startDownload(getApplication(), config)
    }

    fun cancelDownload() {
        val pid = _uiState.value.activeDownload.processId
        DownloadForegroundService.cancelDownload(getApplication(), pid)
    }

    fun refreshLibrary() {
        viewModelScope.launch {
            _uiState.update { it.copy(isScanningLibrary = true) }
            val items = MediaStorage.scanLibrary(getApplication())
            _uiState.update { it.copy(libraryItems = items, isScanningLibrary = false) }
        }
    }

    fun deleteFile(item: LibraryEntry.MediaFile) {
        viewModelScope.launch {
            val ok = MediaStorage.deleteMedia(getApplication(), item)
            _snackbarEvents.emit(if (ok) "Deleted ${item.name}." else "Could not delete ${item.name}.")
            refreshLibrary()
        }
    }

    fun deleteFolder(folder: LibraryEntry.PlaylistFolder) {
        viewModelScope.launch {
            val ok = MediaStorage.deletePlaylistFolder(getApplication(), folder)
            _snackbarEvents.emit(if (ok) "Deleted folder ${folder.name}." else "Could not delete folder.")
            refreshLibrary()
        }
    }
}
