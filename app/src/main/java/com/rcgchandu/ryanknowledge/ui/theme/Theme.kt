package com.rcgchandu.ryanknowledge.ui.theme

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import com.rcgchandu.ryanknowledge.data.prefs.ThemeMode

val LocalReadingFontScale = compositionLocalOf { 1.0f }
val LocalIsDarkSurface = compositionLocalOf { false }
val LocalIsSepiaTheme = compositionLocalOf { false }

private val LightColors = lightColorScheme(
    primary = LightPrimary,
    onPrimary = Color.White,
    primaryContainer = LightPrimaryContainer,
    onPrimaryContainer = Color(0xFF1E3A8A),
    secondary = LightSecondary,
    onSecondary = Color.White,
    tertiary = LightTertiary,
    onTertiary = Color.White,
    background = LightBg,
    onBackground = LightInk,
    surface = LightSurface,
    onSurface = LightInk,
    surfaceVariant = LightSurfaceVariant,
    onSurfaceVariant = LightInkMuted,
    outline = LightOutline,
    outlineVariant = LightOutline
)

private val SepiaColors = lightColorScheme(
    primary = SepiaPrimary,
    onPrimary = Color.White,
    primaryContainer = SepiaPrimaryContainer,
    onPrimaryContainer = Color(0xFF1E3A8A),
    secondary = SepiaSecondary,
    onSecondary = Color.White,
    tertiary = SepiaTertiary,
    onTertiary = Color.White,
    background = SepiaBg,
    onBackground = SepiaInk,
    surface = SepiaSurface,
    onSurface = SepiaInk,
    surfaceVariant = SepiaSurfaceVariant,
    onSurfaceVariant = SepiaInkMuted,
    outline = SepiaOutline,
    outlineVariant = SepiaOutline
)

private val AmoledDarkColors = darkColorScheme(
    primary = AmoledPrimary,
    onPrimary = Color(0xFF0A192F),
    primaryContainer = AmoledPrimaryContainer,
    onPrimaryContainer = Color(0xFFBFDBFE),
    secondary = AmoledSecondary,
    onSecondary = Color(0xFF042F2E),
    tertiary = AmoledTertiary,
    onTertiary = Color(0xFF451A03),
    background = AmoledBg,
    onBackground = AmoledInk,
    surface = AmoledSurface,
    onSurface = AmoledInk,
    surfaceVariant = AmoledSurfaceVariant,
    onSurfaceVariant = AmoledInkMuted,
    outline = AmoledOutline,
    outlineVariant = AmoledOutline
)

@Composable
fun RyanKnowledgeTheme(
    themeMode: ThemeMode = ThemeMode.SYSTEM,
    readingFontScalePct: Int = 100,
    content: @Composable () -> Unit
) {
    val systemDark = isSystemInDarkTheme()
    val useDark = when (themeMode) {
        ThemeMode.SYSTEM -> systemDark
        ThemeMode.LIGHT -> false
        ThemeMode.SEPIA -> false
        ThemeMode.AMOLED_DARK -> true
    }
    val useSepia = themeMode == ThemeMode.SEPIA
    val colorScheme = when {
        useDark -> AmoledDarkColors
        useSepia -> SepiaColors
        else -> LightColors
    }

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as? Activity)?.window ?: return@SideEffect
            WindowCompat.getInsetsController(window, view).apply {
                isAppearanceLightStatusBars = !useDark
                isAppearanceLightNavigationBars = !useDark
            }
        }
    }

    CompositionLocalProvider(
        LocalReadingFontScale provides (readingFontScalePct.coerceIn(85, 140) / 100f),
        LocalIsDarkSurface provides useDark,
        LocalIsSepiaTheme provides useSepia
    ) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = AppTypography,
            content = content
        )
    }
}
