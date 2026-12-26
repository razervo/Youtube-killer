package com.mediaconverter.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.Folder
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.mediaconverter.app.storage.MediaStorage
import com.mediaconverter.app.ui.MainViewModel
import com.mediaconverter.app.ui.screens.ConverterScreen
import com.mediaconverter.app.ui.screens.LibraryScreen
import com.mediaconverter.app.ui.screens.SettingsScreen
import com.mediaconverter.app.ui.theme.TubebifyTheme

private enum class AppDestination(
    val route: String,
    val label: String,
    val icon: ImageVector
) {
    CONVERT("convert", "Convert", Icons.Outlined.Download),
    LIBRARY("library", "Library", Icons.Outlined.Folder),
    SETTINGS("settings", "Settings", Icons.Outlined.Settings)
}

class MainActivity : ComponentActivity() {

    private val viewModel: MainViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        handleSharedIntent(intent)

        setContent {
            val state by viewModel.uiState.collectAsStateWithLifecycle()
            TubebifyTheme(themePreference = state.themePreference) {
                TubebifyApp(viewModel = viewModel)
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleSharedIntent(intent)
    }

    private fun handleSharedIntent(intent: Intent?) {
        if (intent?.action == Intent.ACTION_SEND && intent.type == "text/plain") {
            intent.getStringExtra(Intent.EXTRA_TEXT)?.let { shared ->
                viewModel.onUrlChange(shared.trim())
            }
        }
    }
}

@Composable
private fun TubebifyApp(viewModel: MainViewModel) {
    val context = LocalContext.current
    val navController = rememberNavController()
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }

    var notificationsGranted by remember {
        mutableStateOf(
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
            } else {
                true
            }
        )
    }

    val notificationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        notificationsGranted = granted
    }

    LaunchedEffect(Unit) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !notificationsGranted) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    LaunchedEffect(viewModel) {
        viewModel.snackbarEvents.collect { message ->
            snackbarHostState.showSnackbar(message)
        }
    }

    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentDestination = navBackStackEntry?.destination

    val navigateTo: (AppDestination) -> Unit = { destination ->
        navController.navigate(destination.route) {
            popUpTo(navController.graph.findStartDestination().id) {
                saveState = true
            }
            launchSingleTop = true
            restoreState = true
        }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val useNavigationRail = maxWidth >= 600.dp

        Scaffold(
            snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
            bottomBar = {
                if (!useNavigationRail) {
                    NavigationBar {
                        AppDestination.entries.forEach { destination ->
                            val selected = currentDestination?.hierarchy?.any {
                                it.route == destination.route
                            } == true
                            NavigationBarItem(
                                selected = selected,
                                onClick = { navigateTo(destination) },
                                icon = { Icon(destination.icon, contentDescription = destination.label) },
                                label = { Text(destination.label) }
                            )
                        }
                    }
                }
            }
        ) { innerPadding ->
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                if (useNavigationRail) {
                    NavigationRail {
                        AppDestination.entries.forEach { destination ->
                            val selected = currentDestination?.hierarchy?.any {
                                it.route == destination.route
                            } == true
                            NavigationRailItem(
                                selected = selected,
                                onClick = { navigateTo(destination) },
                                icon = { Icon(destination.icon, contentDescription = destination.label) },
                                label = { Text(destination.label) }
                            )
                        }
                    }
                }

                NavHost(
                    navController = navController,
                    startDestination = AppDestination.CONVERT.route,
                    modifier = Modifier.weight(1f)
                ) {
                    composable(AppDestination.CONVERT.route) {
                        ConverterScreen(
                            state = state,
                            onUrlChange = viewModel::onUrlChange,
                            onPaste = viewModel::pasteFromClipboard,
                            onClear = viewModel::clearUrl,
                            onAnalyze = viewModel::analyzeUrl,
                            onModeChange = viewModel::setDownloadMode,
                            onPlaylistStartChange = viewModel::setPlaylistStart,
                            onPlaylistEndChange = viewModel::setPlaylistEnd,
                            onCategoryChange = viewModel::setMediaCategory,
                            onPresetChange = viewModel::setOutputPreset,
                            onStartDownload = viewModel::startDownload,
                            onCancelDownload = viewModel::cancelDownload,
                            onRetryEngine = viewModel::initializeEngine
                        )
                    }
                    composable(AppDestination.LIBRARY.route) {
                        LibraryScreen(
                            items = state.libraryItems,
                            isLoading = state.isScanningLibrary,
                            onRefresh = viewModel::refreshLibrary,
                            onOpenFile = { item -> MediaStorage.openMedia(context, item) },
                            onShareFile = { item -> MediaStorage.shareMedia(context, item) },
                            onDeleteFile = viewModel::deleteFile,
                            onDeleteFolder = viewModel::deleteFolder
                        )
                    }
                    composable(AppDestination.SETTINGS.route) {
                        SettingsScreen(
                            state = state,
                            notificationsGranted = notificationsGranted,
                            onUpdateEngine = viewModel::updateExtractionEngine,
                            onRetryEngine = viewModel::initializeEngine,
                            onManifestUrlChange = viewModel::onManifestUrlChange,
                            onCheckAppUpdates = viewModel::checkForAppUpdates,
                            onDownloadAppUpdate = { url ->
                                if (url.startsWith("https://", ignoreCase = true)) {
                                    runCatching {
                                        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                        context.startActivity(intent)
                                    }
                                }
                            },
                            onDismissAppUpdate = viewModel::dismissAppUpdateDialog,
                            onAria2cToggle = viewModel::setUseAria2c,
                            onThemeChange = viewModel::setThemePreference,
                            onRequestNotificationPermission = {
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                                    notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                                }
                            }
                        )
                    }
                }
            }
        }
    }
}
