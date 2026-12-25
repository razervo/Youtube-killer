package com.mediaconverter.app.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AudioFile
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentPaste
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.PlaylistPlay
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.VideoFile
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.mediaconverter.app.model.ActiveDownloadState
import com.mediaconverter.app.model.DownloadMode
import com.mediaconverter.app.model.EngineState
import com.mediaconverter.app.model.MediaCategory
import com.mediaconverter.app.model.MediaPreview
import com.mediaconverter.app.model.OutputPreset
import com.mediaconverter.app.storage.MediaStorage
import com.mediaconverter.app.ui.MainUiState

@Composable
fun ConverterScreen(
    state: MainUiState,
    onUrlChange: (String) -> Unit,
    onPaste: () -> Unit,
    onClear: () -> Unit,
    onAnalyze: () -> Unit,
    onModeChange: (DownloadMode) -> Unit,
    onPlaylistStartChange: (String) -> Unit,
    onPlaylistEndChange: (String) -> Unit,
    onCategoryChange: (MediaCategory) -> Unit,
    onPresetChange: (OutputPreset) -> Unit,
    onStartDownload: () -> Unit,
    onCancelDownload: () -> Unit,
    onRetryEngine: () -> Unit,
    modifier: Modifier = Modifier
) {
    BoxWithConstraints(modifier = modifier.fillMaxSize()) {
        val isWide = maxWidth >= 760.dp

        if (isWide) {
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 24.dp, vertical = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(24.dp)
            ) {
                Column(
                    modifier = Modifier
                        .weight(1.1f)
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    ScreenHeader(state.engineState, onRetryEngine)
                    UrlInputCard(
                        url = state.urlInput,
                        isAnalyzing = state.isAnalyzing,
                        engineReady = state.engineState is EngineState.Ready,
                        onUrlChange = onUrlChange,
                        onPaste = onPaste,
                        onClear = onClear,
                        onAnalyze = onAnalyze
                    )
                    AnimatedVisibility(visible = state.preview != null) {
                        state.preview?.let { PreviewCard(it) }
                    }
                    AnimatedVisibility(visible = state.activeDownload.isRunning) {
                        ActiveDownloadCard(state.activeDownload, onCancelDownload)
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(0.9f)
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    ConversionOptionsCard(
                        mode = state.downloadMode,
                        playlistStart = state.playlistStart,
                        playlistEnd = state.playlistEnd,
                        category = state.selectedCategory,
                        preset = state.selectedPreset,
                        previewTitle = state.preview?.title,
                        isDownloading = state.activeDownload.isRunning,
                        engineReady = state.engineState is EngineState.Ready,
                        onModeChange = onModeChange,
                        onPlaylistStartChange = onPlaylistStartChange,
                        onPlaylistEndChange = onPlaylistEndChange,
                        onCategoryChange = onCategoryChange,
                        onPresetChange = onPresetChange,
                        onStartDownload = onStartDownload
                    )
                }
            }
        } else {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                ScreenHeader(state.engineState, onRetryEngine)
                UrlInputCard(
                    url = state.urlInput,
                    isAnalyzing = state.isAnalyzing,
                    engineReady = state.engineState is EngineState.Ready,
                    onUrlChange = onUrlChange,
                    onPaste = onPaste,
                    onClear = onClear,
                    onAnalyze = onAnalyze
                )
                AnimatedVisibility(visible = state.preview != null) {
                    state.preview?.let { PreviewCard(it) }
                }
                AnimatedVisibility(visible = state.activeDownload.isRunning) {
                    ActiveDownloadCard(state.activeDownload, onCancelDownload)
                }
                ConversionOptionsCard(
                    mode = state.downloadMode,
                    playlistStart = state.playlistStart,
                    playlistEnd = state.playlistEnd,
                    category = state.selectedCategory,
                    preset = state.selectedPreset,
                    previewTitle = state.preview?.title,
                    isDownloading = state.activeDownload.isRunning,
                    engineReady = state.engineState is EngineState.Ready,
                    onModeChange = onModeChange,
                    onPlaylistStartChange = onPlaylistStartChange,
                    onPlaylistEndChange = onPlaylistEndChange,
                    onCategoryChange = onCategoryChange,
                    onPresetChange = onPresetChange,
                    onStartDownload = onStartDownload
                )
                Spacer(modifier = Modifier.height(16.dp))
            }
        }
    }
}

@Composable
private fun ScreenHeader(engineState: EngineState, onRetry: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = "MediaConverter",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = when (engineState) {
                    EngineState.Initializing -> "Initializing on-device engine…"
                    is EngineState.Ready -> "Engine ready · yt-dlp ${engineState.ytdlpVersion}"
                    is EngineState.Error -> "Engine unavailable"
                },
                style = MaterialTheme.typography.bodySmall,
                color = when (engineState) {
                    is EngineState.Error -> MaterialTheme.colorScheme.error
                    else -> MaterialTheme.colorScheme.onSurfaceVariant
                }
            )
        }
        when (engineState) {
            EngineState.Initializing -> CircularProgressIndicator(
                modifier = Modifier.size(20.dp),
                strokeWidth = 2.dp
            )
            is EngineState.Error -> TextButton(onClick = onRetry) {
                Icon(Icons.Outlined.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(4.dp))
                Text("Retry")
            }
            is EngineState.Ready -> Unit
        }
    }
}

@Composable
private fun UrlInputCard(
    url: String,
    isAnalyzing: Boolean,
    engineReady: Boolean,
    onUrlChange: (String) -> Unit,
    onPaste: () -> Unit,
    onClear: () -> Unit,
    onAnalyze: () -> Unit
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(
                text = "Source URL",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold
            )
            OutlinedTextField(
                value = url,
                onValueChange = onUrlChange,
                modifier = Modifier.fillMaxWidth(),
                placeholder = { Text("Paste a video or playlist link") },
                singleLine = true,
                trailingIcon = {
                    if (url.isNotEmpty()) {
                        IconButton(onClick = onClear) {
                            Icon(Icons.Outlined.Close, contentDescription = "Clear URL")
                        }
                    }
                }
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedButton(
                    onClick = onPaste,
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(Icons.Outlined.ContentPaste, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Paste")
                }
                Button(
                    onClick = onAnalyze,
                    enabled = !isAnalyzing && engineReady && url.isNotBlank(),
                    modifier = Modifier.weight(1.3f)
                ) {
                    if (isAnalyzing) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(18.dp),
                            strokeWidth = 2.dp,
                            color = MaterialTheme.colorScheme.onPrimary
                        )
                    } else {
                        Icon(Icons.Outlined.Search, contentDescription = null, modifier = Modifier.size(18.dp))
                    }
                    Spacer(Modifier.width(6.dp))
                    Text(if (isAnalyzing) "Analyzing…" else "Analyze URL")
                }
            }
        }
    }
}

@Composable
private fun PreviewCard(preview: MediaPreview) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            if (!preview.thumbnailUrl.isNullOrBlank()) {
                AsyncImage(
                    model = preview.thumbnailUrl,
                    contentDescription = preview.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(16f / 9f)
                        .clip(RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp))
                )
            }
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Surface(
                    color = MaterialTheme.colorScheme.primaryContainer,
                    shape = RoundedCornerShape(8.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Icon(
                            imageVector = if (preview.isPlaylist) Icons.Outlined.PlaylistPlay else Icons.Outlined.VideoFile,
                            contentDescription = null,
                            modifier = Modifier.size(14.dp),
                            tint = MaterialTheme.colorScheme.onPrimaryContainer
                        )
                        Text(
                            text = if (preview.isPlaylist) {
                                "Playlist (${preview.playlistCount} videos)"
                            } else {
                                "Single Video"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onPrimaryContainer,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                }
                Text(
                    text = preview.title,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = preview.uploader,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
@Composable
private fun ConversionOptionsCard(
    mode: DownloadMode,
    playlistStart: String,
    playlistEnd: String,
    category: MediaCategory,
    preset: OutputPreset,
    previewTitle: String?,
    isDownloading: Boolean,
    engineReady: Boolean,
    onModeChange: (DownloadMode) -> Unit,
    onPlaylistStartChange: (String) -> Unit,
    onPlaylistEndChange: (String) -> Unit,
    onCategoryChange: (MediaCategory) -> Unit,
    onPresetChange: (OutputPreset) -> Unit,
    onStartDownload: () -> Unit
) {
    val categoryPresets = OutputPreset.entries.filter { it.category == category }
    val savePath = MediaStorage.getRelativeDisplayPath(
        if (mode == DownloadMode.PLAYLIST) previewTitle ?: "Playlist" else null
    )

    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Text(
                text = "Download Mode",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold
            )

            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                DownloadMode.entries.forEachIndexed { index, option ->
                    SegmentedButton(
                        selected = mode == option,
                        onClick = { onModeChange(option) },
                        shape = SegmentedButtonDefaults.itemShape(
                            index = index,
                            count = DownloadMode.entries.size
                        )
                    ) {
                        Text(option.label, maxLines = 1)
                    }
                }
            }

            AnimatedVisibility(visible = mode == DownloadMode.PLAYLIST) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    OutlinedTextField(
                        value = playlistStart,
                        onValueChange = onPlaylistStartChange,
                        label = { Text("Start index") },
                        placeholder = { Text("1") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = playlistEnd,
                        onValueChange = onPlaylistEndChange,
                        label = { Text("End index") },
                        placeholder = { Text("All") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            Text(
                text = "Output Format",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                MediaCategory.entries.forEach { cat ->
                    FilterChip(
                        selected = category == cat,
                        onClick = { onCategoryChange(cat) },
                        label = { Text(cat.label) },
                        leadingIcon = {
                            Icon(
                                imageVector = if (cat == MediaCategory.VIDEO) Icons.Outlined.VideoFile else Icons.Outlined.AudioFile,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    )
                }
            }

            Text(
                text = "Quality",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                categoryPresets.forEach { option ->
                    FilterChip(
                        selected = preset == option,
                        onClick = { onPresetChange(option) },
                        label = { Text(option.label) }
                    )
                }
            }

            Text(
                text = "Save location: $savePath",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            Button(
                onClick = onStartDownload,
                enabled = engineReady && !isDownloading,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
            ) {
                Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(8.dp))
                Text(
                    text = if (mode == DownloadMode.PLAYLIST) "Download Playlist" else "Download & Convert",
                    fontWeight = FontWeight.SemiBold
                )
            }
        }
    }
}

@Composable
private fun ActiveDownloadCard(
    download: ActiveDownloadState,
    onCancel: () -> Unit
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = download.title.ifBlank { "Downloading…" },
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    val trackMeta = if (download.currentTrackIndex != null && download.totalTracks != null) {
                        "Track ${download.currentTrackIndex} of ${download.totalTracks} · "
                    } else {
                        ""
                    }
                    val etaMeta = if (download.etaSeconds > 0) "ETA ${download.etaSeconds}s" else "Calculating ETA…"
                    Text(
                        text = "$trackMeta${download.progressPercent.toInt()}% · $etaMeta",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                AssistChip(
                    onClick = onCancel,
                    label = { Text("Cancel") }
                )
            }

            LinearProgressIndicator(
                progress = { (download.progressPercent / 100f).coerceIn(0f, 1f) },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(RoundedCornerShape(3.dp))
            )

            if (download.statusLine.isNotBlank()) {
                Text(
                    text = download.statusLine,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}
