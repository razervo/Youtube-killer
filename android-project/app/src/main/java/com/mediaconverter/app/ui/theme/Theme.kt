package com.mediaconverter.app.ui.theme

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import com.mediaconverter.app.model.ThemePreference

private val TealPrimaryLight = Color(0xFF0F766E)
private val TealOnPrimaryLight = Color(0xFFFFFFFF)
private val TealContainerLight = Color(0xFFCCFBF1)
private val TealOnContainerLight = Color(0xFF042F2E)
private val SlateSecondaryLight = Color(0xFF475569)
private val SlateContainerLight = Color(0xFFE2E8F0)
private val CanvasLight = Color(0xFFF8FAFC)
private val SurfaceLight = Color(0xFFFFFFFF)
private val SurfaceVariantLight = Color(0xFFF1F5F9)
private val OnSurfaceLight = Color(0xFF0F172A)
private val OnSurfaceVariantLight = Color(0xFF475569)
private val OutlineLight = Color(0xFFCBD5E1)

private val TealPrimaryDark = Color(0xFF2DD4BF)
private val TealOnPrimaryDark = Color(0xFF042F2E)
private val TealContainerDark = Color(0xFF115E59)
private val TealOnContainerDark = Color(0xFFCCFBF1)
private val SlateSecondaryDark = Color(0xFF94A3B8)
private val SlateContainerDark = Color(0xFF1E293B)
private val CanvasDark = Color(0xFF0B1120)
private val SurfaceDark = Color(0xFF111827)
private val SurfaceVariantDark = Color(0xFF1E293B)
private val OnSurfaceDark = Color(0xFFF1F5F9)
private val OnSurfaceVariantDark = Color(0xFF94A3B8)
private val OutlineDark = Color(0xFF334155)

private val LightColors = lightColorScheme(
    primary = TealPrimaryLight,
    onPrimary = TealOnPrimaryLight,
    primaryContainer = TealContainerLight,
    onPrimaryContainer = TealOnContainerLight,
    secondary = SlateSecondaryLight,
    onSecondary = Color.White,
    secondaryContainer = SlateContainerLight,
    onSecondaryContainer = OnSurfaceLight,
    background = CanvasLight,
    onBackground = OnSurfaceLight,
    surface = SurfaceLight,
    onSurface = OnSurfaceLight,
    surfaceVariant = SurfaceVariantLight,
    onSurfaceVariant = OnSurfaceVariantLight,
    outline = OutlineLight,
    error = Color(0xFFDC2626),
    onError = Color.White
)

private val DarkColors = darkColorScheme(
    primary = TealPrimaryDark,
    onPrimary = TealOnPrimaryDark,
    primaryContainer = TealContainerDark,
    onPrimaryContainer = TealOnContainerDark,
    secondary = SlateSecondaryDark,
    onSecondary = Color(0xFF0F172A),
    secondaryContainer = SlateContainerDark,
    onSecondaryContainer = OnSurfaceDark,
    background = CanvasDark,
    onBackground = OnSurfaceDark,
    surface = SurfaceDark,
    onSurface = OnSurfaceDark,
    surfaceVariant = SurfaceVariantDark,
    onSurfaceVariant = OnSurfaceVariantDark,
    outline = OutlineDark,
    error = Color(0xFFF87171),
    onError = Color(0xFF450A0A)
)

@Composable
fun MediaConverterTheme(
    themePreference: ThemePreference = ThemePreference.SYSTEM,
    useDynamicColor: Boolean = false,
    content: @Composable () -> Unit
) {
    val darkTheme = when (themePreference) {
        ThemePreference.SYSTEM -> isSystemInDarkTheme()
        ThemePreference.LIGHT -> false
        ThemePreference.DARK -> true
    }

    val colorScheme = when {
        useDynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        darkTheme -> DarkColors
        else -> LightColors
    }

    MaterialTheme(
        colorScheme = colorScheme,
        content = content
    )
}
