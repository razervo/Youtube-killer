package com.mediaconverter.app.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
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
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.Refresh
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.VideoFile
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.mediaconverter.app.BuildConfig
import com.mediaconverter.app.model.ActiveDownloadState
import com.mediaconverter.app.model.DownloadMode
import com.mediaconverter.app.model.EngineState
import com.mediaconverter.app.model.MediaCategory
import com.mediaconverter.app.model.MediaPreview
import com.mediaconverter.app.model.MediaSourceType
import com.mediaconverter.app.model.OutputPreset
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
                        .weight(1.05f)
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    ScreenHeader(state.engineState, onRetryEngine)
                    LinkInputCard(
                        url = state.urlInput,
                        isAnalyzing = state.isAnalyzing,
                        onUrlChange = onUrlChange,
                        onPaste = onPaste,
                        onClear = onClear,
                        onAnalyze = onAnalyze
                    )
                    AnimatedVisibility(visible = state.preview != null) {
                        state.preview?.let { CompactPreviewCard(it) }
                    }
                    AnimatedVisibility(visible = state.activeDownload.isRunning) {
                        ActiveDownloadCard(state.activeDownload, onCancelDownload)
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(0.95f)
                        .verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    QuickOptionsCard(
                        mode = state.downloadMode,
                        playlistStart = state.playlistStart,
                        playlistEnd = state.playlistEnd,
                        category = state.selectedCategory,
                        preset = state.selectedPreset,
                        preview = state.preview,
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
                    .padding(horizontal = 16.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                ScreenHeader(state.engineState, onRetryEngine)
                LinkInputCard(
                    url = state.urlInput,
                    isAnalyzing = state.isAnalyzing,
                    onUrlChange = onUrlChange,
                    onPaste = onPaste,
                    onClear = onClear,
                    onAnalyze = onAnalyze
                )
                AnimatedVisibility(visible = state.preview != null) {
                    state.preview?.let { CompactPreviewCard(it) }
                }
                AnimatedVisibility(visible = state.activeDownload.isRunning) {
                    ActiveDownloadCard(state.activeDownload, onCancelDownload)
                }
                QuickOptionsCard(
                    mode = state.downloadMode,
                    playlistStart = state.playlistStart,
                    playlistEnd = state.playlistEnd,
                    category = state.selectedCategory,
                    preset = state.selectedPreset,
                    preview = state.preview,
                    isDownloading = state.activeDownload.isRunning,
                    engineReady = state.engineState is EngineState.Ready,
                    onModeChange = onModeChange,
                    onPlaylistStartChange = onPlaylistStartChange,
                    onPlaylistEndChange = onPlaylistEndChange,
                    onCategoryChange = onCategoryChange,
                    onPresetChange = onPresetChange,
                    onStartDownload = onStartDownload
                )
                Spacer(modifier = Modifier.height(12.dp))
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
                text = BuildConfig.APP_DISPLAY_NAME,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold
            )
            Text(
                text = when (engineState) {
                    EngineState.Initializing -> "Getting ready…"
                    is EngineState.Ready -> "Save video & music"
                    is EngineState.Error -> "Could not start"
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
                modifier = Modifier.size(18.dp),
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
private fun LinkInputCard(
    url: String,
    isAnalyzing: Boolean,
    onUrlChange: (String) -> Unit,
    onPaste: () -> Unit,
    onClear: () -> Unit,
    onAnalyze: () -> Unit
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        shape = RoundedCornerShape(20.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedTextField(
                value = url,
                onValueChange = onUrlChange,
                modifier = Modifier.fillMaxWidth(),
                placeholder = { Text("Paste a YouTube or Spotify link") },
                singleLine = true,
                shape = RoundedCornerShape(14.dp),
                trailingIcon = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (url.isNotEmpty()) {
                            IconButton(onClick = onClear) {
                                Icon(Icons.Outlined.Close, contentDescription = "Clear link")
                            }
                        } else {
                            IconButton(onClick = onPaste) {
                                Icon(Icons.Outlined.ContentPaste, contentDescription = "Paste link")
                            }
                        }
                    }
                }
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                TextButton(
                    onClick = onPaste,
                    modifier = Modifier.weight(1f)
                ) {
                    Icon(Icons.Outlined.ContentPaste, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Paste")
                }
                Button(
                    onClick = onAnalyze,
                    enabled = !isAnalyzing && url.isNotBlank(),
                    modifier = Modifier.weight(1.4f),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    if (isAnalyzing) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(16.dp),
                            strokeWidth = 2.dp,
                            color = MaterialTheme.colorScheme.onPrimary
                        )
                    } else {
                        Icon(Icons.Outlined.Search, contentDescription = null, modifier = Modifier.size(16.dp))
                    }
                    Spacer(Modifier.width(6.dp))
                    Text(if (isAnalyzing) "Checking…" else "Find")
                }
            }
        }
    }
}

@Composable
private fun CompactPreviewCard(preview: MediaPreview) {
    val label = when (preview.sourceType) {
        MediaSourceType.SPOTIFY_PLAYLIST -> "Spotify · ${preview.playlistCount} tracks"
        MediaSourceType.SPOTIFY_ALBUM -> "Album · ${preview.playlistCount} tracks"
        MediaSourceType.SPOTIFY_TRACK -> "Spotify track"
        MediaSourceType.PLAYLIST -> "Playlist · ${preview.playlistCount} videos"
        MediaSourceType.VIDEO -> "Video"
    }

    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        shape = RoundedCornerShape(18.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (!preview.thumbnailUrl.isNullOrBlank()) {
                AsyncImage(
                    model = preview.thumbnailUrl,
                    contentDescription = preview.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(width = 88.dp, height = 62.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(MaterialTheme.colorScheme.surfaceVariant)
                )
            }
            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(2.dp)
            ) {
                Text(
                    text = label,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.SemiBold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = preview.title,
                    style = MaterialTheme.typography.titleSmall,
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
private fun QuickOptionsCard(
    mode: DownloadMode,
    playlistStart: String,
    playlistEnd: String,
    category: MediaCategory,
    preset: OutputPreset,
    preview: MediaPreview?,
    isDownloading: Boolean,
    engineReady: Boolean,
    onModeChange: (DownloadMode) -> Unit,
    onPlaylistStartChange: (String) -> Unit,
    onPlaylistEndChange: (String) -> Unit,
    onCategoryChange: (MediaCategory) -> Unit,
    onPresetChange: (OutputPreset) -> Unit,
    onStartDownload: () -> Unit
) {
    val isSpotify = preview?.spotifyTracks?.isNotEmpty() == true
    val effectiveCategory = if (isSpotify) MediaCategory.AUDIO else category
    val categoryPresets = OutputPreset.entries.filter { it.category == effectiveCategory }
    var showRange by remember { mutableStateOf(false) }

    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        shape = RoundedCornerShape(20.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (!isSpotify) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    MediaCategory.entries.forEach { cat ->
                        FilterChip(
                            selected = category == cat,
                            onClick = { onCategoryChange(cat) },
                            label = { Text(if (cat == MediaCategory.VIDEO) "Video" else "Audio") },
                            leadingIcon = {
                                Icon(
                                    imageVector = if (cat == MediaCategory.VIDEO) Icons.Outlined.VideoFile else Icons.Outlined.AudioFile,
                                    contentDescription = null,
                                    modifier = Modifier.size(16.dp)
                                )
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            } else {
                Text(
                    text = "Matches best audio with cover art",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                categoryPresets.forEach { option ->
                    FilterChip(
                        selected = preset == option,
                        onClick = { onPresetChange(option) },
                        label = { Text(option.label) }
                    )
                }
            }

            if (preview?.isPlaylist == true) {
                HorizontalDivider(color = MaterialTheme.colorScheme.outline)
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
                            Text(if (option == DownloadMode.SINGLE) "Single" else "All items", maxLines = 1)
                        }
                    }
                }

                AnimatedVisibility(visible = mode == DownloadMode.PLAYLIST) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .clickable { showRange = !showRange }
                                .padding(vertical = 4.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Pick range",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Icon(
                                imageVector = if (showRange) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                                contentDescription = if (showRange) "Hide range" else "Show range",
                                modifier = Modifier.size(18.dp),
                                tint = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        AnimatedVisibility(visible = showRange) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                OutlinedTextField(
                                    value = playlistStart,
                                    onValueChange = onPlaylistStartChange,
                                    label = { Text("From") },
                                    placeholder = { Text("1") },
                                    singleLine = true,
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedTextField(
                                    value = playlistEnd,
                                    onValueChange = onPlaylistEndChange,
                                    label = { Text("To") },
                                    placeholder = { Text("All") },
                                    singleLine = true,
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }
            }

            Button(
                onClick = onStartDownload,
                enabled = engineReady && !isDownloading,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
            ) {
                Icon(Icons.Outlined.Download, contentDescription = null, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(8.dp))
                val count = preview?.spotifyTracks?.size ?: preview?.playlistCount ?: 0
                Text(
                    text = when {
                        isSpotify && count > 1 -> "Download $count Tracks"
                        isSpotify -> "Download Audio"
                        mode == DownloadMode.PLAYLIST && count > 1 -> "Download Playlist"
                        else -> "Download"
                    },
                    fontWeight = FontWeight.SemiBold
                )
            }

            Text(
                text = "Saves to Downloads/Tubebify",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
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
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        shape = RoundedCornerShape(18.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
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
                        "${download.currentTrackIndex}/${download.totalTracks} · "
                    } else {
                        ""
                    }
                    val etaMeta = if (download.etaSeconds > 0) "${download.etaSeconds}s left" else "Almost done"
                    Text(
                        text = "$trackMeta${download.progressPercent.toInt()}% · $etaMeta",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                TextButton(onClick = onCancel) {
                    Text("Cancel")
                }
            }

            LinearProgressIndicator(
                progress = { (download.progressPercent / 100f).coerceIn(0f, 1f) },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(RoundedCornerShape(3.dp))
            )
        }
    }
}
