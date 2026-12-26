package com.mediaconverter.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import com.mediaconverter.app.model.ThemePreference

// Obsidian Dark & Brushed Champagne Gold (Default Luxury Identity)
private val ChampagneGold = Color(0xFFD4AF6A)
private val EspressoOnGold = Color(0xFF141008)
private val BronzeContainer = Color(0xFF2A2315)
private val ChampagneText = Color(0xFFF3E2BE)
private val ObsidianCanvas = Color(0xFF09090B)
private val ObsidianSurface = Color(0xFF111114)
private val BrushedCharcoal = Color(0xFF1A1A1F)
private val AlabasterText = Color(0xFFF4F3EF)
private val WarmMutedDark = Color(0xFF9C9A93)
private val ObsidianOutline = Color(0xFF27272E)

// Warm Alabaster & Antique Gold (Light Mode Counterpart)
private val AntiqueGold = Color(0xFF9A7432)
private val AlabasterContainer = Color(0xFFF3E8D0)
private val UmberText = Color(0xFF3B2A0C)
private val AlabasterCanvas = Color(0xFFFAF8F4)
private val PureSurface = Color(0xFFFFFFFF)
private val CreamVariant = Color(0xFFF1EDE5)
private val InkText = Color(0xFF141311)
private val WarmMutedLight = Color(0xFF69645A)
private val WarmOutline = Color(0xFFE4DDD0)

private val DarkColors = darkColorScheme(
    primary = ChampagneGold,
    onPrimary = EspressoOnGold,
    primaryContainer = BronzeContainer,
    onPrimaryContainer = ChampagneText,
    secondary = Color(0xFFB5A88F),
    onSecondary = Color(0xFF141008),
    secondaryContainer = BrushedCharcoal,
    onSecondaryContainer = AlabasterText,
    background = ObsidianCanvas,
    onBackground = AlabasterText,
    surface = ObsidianSurface,
    onSurface = AlabasterText,
    surfaceVariant = BrushedCharcoal,
    onSurfaceVariant = WarmMutedDark,
    outline = ObsidianOutline,
    error = Color(0xFFF87171),
    onError = Color(0xFF3B0A0A)
)

private val LightColors = lightColorScheme(
    primary = AntiqueGold,
    onPrimary = Color.White,
    primaryContainer = AlabasterContainer,
    onPrimaryContainer = UmberText,
    secondary = Color(0xFF6D6352),
    onSecondary = Color.White,
    secondaryContainer = CreamVariant,
    onSecondaryContainer = InkText,
    background = AlabasterCanvas,
    onBackground = InkText,
    surface = PureSurface,
    onSurface = InkText,
    surfaceVariant = CreamVariant,
    onSurfaceVariant = WarmMutedLight,
    outline = WarmOutline,
    error = Color(0xFFB91C1C),
    onError = Color.White
)

@Composable
fun TubebifyTheme(
    themePreference: ThemePreference = ThemePreference.DARK,
    content: @Composable () -> Unit
) {
    val darkTheme = when (themePreference) {
        ThemePreference.SYSTEM -> isSystemInDarkTheme()
        ThemePreference.LIGHT -> false
        ThemePreference.DARK -> true
    }

    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}
