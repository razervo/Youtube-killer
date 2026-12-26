package com.mediaconverter.app.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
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
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Update
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.mediaconverter.app.BuildConfig
import com.mediaconverter.app.engine.AppUpdateChecker
import com.mediaconverter.app.model.AppUpdateState
import com.mediaconverter.app.model.EngineState
import com.mediaconverter.app.model.EngineUpdateState
import com.mediaconverter.app.model.ThemePreference
import com.mediaconverter.app.storage.MediaStorage
import com.mediaconverter.app.ui.MainUiState

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    state: MainUiState,
    notificationsGranted: Boolean,
    onUpdateEngine: () -> Unit,
    onRetryEngine: () -> Unit,
    onManifestUrlChange: (String) -> Unit,
    onCheckAppUpdates: () -> Unit,
    onDownloadAppUpdate: (String) -> Unit,
    onDismissAppUpdate: () -> Unit,
    onAria2cToggle: (Boolean) -> Unit,
    onThemeChange: (ThemePreference) -> Unit,
    onRequestNotificationPermission: () -> Unit,
    modifier: Modifier = Modifier
) {
    var showAdvanced by remember { mutableStateOf(false) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = "Settings",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold
        )

        // Simple everyday preferences
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            shape = RoundedCornerShape(20.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Appearance", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                        ThemePreference.entries.forEachIndexed { index, pref ->
                            SegmentedButton(
                                selected = state.themePreference == pref,
                                onClick = { onThemeChange(pref) },
                                shape = SegmentedButtonDefaults.itemShape(
                                    index = index,
                                    count = ThemePreference.entries.size
                                )
                            ) {
                                Text(pref.label, maxLines = 1)
                            }
                        }
                    }
                }

                HorizontalDivider(color = MaterialTheme.colorScheme.outline)

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Faster downloads", style = MaterialTheme.typography.bodyMedium)
                        Text(
                            "Multi-part speed boost",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(
                        checked = state.useAria2c,
                        enabled = state.engineState is EngineState.Ready && state.engineState.aria2cReady,
                        onCheckedChange = onAria2cToggle
                    )
                }

                HorizontalDivider(color = MaterialTheme.colorScheme.outline)

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Notifications", style = MaterialTheme.typography.bodyMedium)
                        Text(
                            if (notificationsGranted) "On" else "Off",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    if (!notificationsGranted) {
                        OutlinedButton(onClick = onRequestNotificationPermission) {
                            Icon(Icons.Outlined.Notifications, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Allow")
                        }
                    }
                }

                HorizontalDivider(color = MaterialTheme.colorScheme.outline)

                StatusRow(label = "Save folder", value = "Downloads/Tubebify")
            }
        }

        // Clean App Update card
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            shape = RoundedCornerShape(20.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                StatusRow(
                    label = BuildConfig.APP_DISPLAY_NAME,
                    value = "v${BuildConfig.VERSION_NAME}"
                )
                Button(
                    onClick = onCheckAppUpdates,
                    enabled = state.appUpdateState != AppUpdateState.Checking,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    if (state.appUpdateState == AppUpdateState.Checking) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(16.dp),
                            strokeWidth = 2.dp,
                            color = MaterialTheme.colorScheme.onPrimary
                        )
                    } else {
                        Icon(Icons.Outlined.Update, contentDescription = null, modifier = Modifier.size(18.dp))
                    }
                    Spacer(Modifier.width(8.dp))
                    Text(
                        if (state.appUpdateState == AppUpdateState.Checking) "Checking…" else "Check for Updates",
                        fontWeight = FontWeight.SemiBold
                    )
                }
                when (val update = state.appUpdateState) {
                    is AppUpdateState.UpToDate -> Text(
                        text = "You're up to date (${update.currentVersion}).",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                    is AppUpdateState.Error -> Text(
                        text = update.message,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error
                    )
                    else -> Unit
                }
            }
        }

        // Technical details neatly tucked away
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            shape = RoundedCornerShape(20.dp)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { showAdvanced = !showAdvanced }
                        .padding(horizontal = 16.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Advanced",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.SemiBold
                    )
                    Icon(
                        imageVector = if (showAdvanced) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                        contentDescription = if (showAdvanced) "Collapse advanced" else "Expand advanced",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }

                AnimatedVisibility(visible = showAdvanced) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 16.dp, end = 16.dp, bottom = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        val engine = state.engineState
                        HorizontalDivider(color = MaterialTheme.colorScheme.outline)
                        StatusRow(
                            label = "Engine",
                            value = when (engine) {
                                EngineState.Initializing -> "Starting…"
                                is EngineState.Ready -> engine.ytdlpVersion
                                is EngineState.Error -> "Error"
                            }
                        )
                        StatusRow(
                            label = "Device type",
                            value = AppUpdateChecker.primaryAbi()
                        )
                        if (engine is EngineState.Error) {
                            OutlinedButton(onClick = onRetryEngine, modifier = Modifier.fillMaxWidth()) {
                                Text("Restart Engine")
                            }
                        }
                        OutlinedButton(
                            onClick = onUpdateEngine,
                            enabled = state.updateState != EngineUpdateState.UPDATING && engine is EngineState.Ready,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                if (state.updateState == EngineUpdateState.UPDATING) {
                                    "Updating…"
                                } else {
                                    "Update Engine"
                                }
                            )
                        }
                        state.updateMessage?.let { msg ->
                            Text(
                                text = msg,
                                style = MaterialTheme.typography.bodySmall,
                                color = if (state.updateState == EngineUpdateState.FAILED) {
                                    MaterialTheme.colorScheme.error
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                }
                            )
                        }
                        OutlinedTextField(
                            value = state.customManifestUrl,
                            onValueChange = onManifestUrlChange,
                            modifier = Modifier.fillMaxWidth(),
                            label = { Text("Custom update URL") },
                            placeholder = { Text("https://your-site/update.json") },
                            singleLine = true
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))
    }

    val available = (state.appUpdateState as? AppUpdateState.UpdateAvailable)?.info
    if (available != null) {
        AlertDialog(
            onDismissRequest = onDismissAppUpdate,
            title = { Text("New Version · ${available.versionName}") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(text = available.changelog, style = MaterialTheme.typography.bodySmall)
                    Text(
                        text = "${MediaStorage.formatFileSize(available.sizeBytes)} · ${available.abi}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    if (available.sha256.isNotBlank()) {
                        Text(
                            text = "SHA-256: ${available.sha256.take(20)}…",
                            style = MaterialTheme.typography.labelSmall.copy(fontFamily = FontFamily.Monospace),
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        onDownloadAppUpdate(available.downloadUrl)
                        onDismissAppUpdate()
                    }
                ) {
                    Text("Download")
                }
            },
            dismissButton = {
                TextButton(onClick = onDismissAppUpdate) {
                    Text("Later")
                }
            }
        )
    }
}

@Composable
private fun StatusRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(label, style = MaterialTheme.typography.bodyMedium)
        Text(
            value,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}
