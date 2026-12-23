package com.rcgchandu.ryanknowledge.data.prefs

import kotlinx.serialization.Serializable

@Serializable
enum class ThemeMode {
    SYSTEM,
    LIGHT,
    SEPIA,
    AMOLED_DARK
}

data class AppPreferences(
    val dailyNewMicroCards: Int = 2,
    val dailyReviewCap: Int = 5,
    val includeDailyBridge: Boolean = true,
    val coldStartDiscovery: Boolean = false,
    val fsrsDesiredRetention: Float = 0.90f,
    val weeklyRhythmTarget: Int = 5,
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    val readingFontScalePct: Int = 100,
    val ttsSpeechRate: Float = 1.0f,
    val ttsThinkPauseEnabled: Boolean = true,
    val ttsThinkPauseMs: Long = 3000L,
    val nudgeEnabled: Boolean = true,
    val nudgeTimeMinutes: Int = 1200,
    val wifiDeltaSyncEnabled: Boolean = true,
    val onboardingDone: Boolean = false,
    val lastSyncUtcMs: Long = 0L,
    val lastSyncStatus: String = "",
    val lastManifestEtag: String = ""
)
