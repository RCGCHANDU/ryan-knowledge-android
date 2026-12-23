package com.rcgchandu.ryanknowledge.data.prefs

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.core.handlers.ReplaceFileCorruptionHandler
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStoreFile
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import java.io.IOException

open class UserPreferencesRepository(
    private val dataStore: DataStore<Preferences>
) {
    constructor(context: Context) : this(getOrCreateDataStore(context))

    val preferences: Flow<AppPreferences> = dataStore.data
        .catch { err ->
            if (err is IOException) emit(emptyPreferences()) else throw err
        }
        .map { p ->
            val rawTheme = p[Keys.THEME_MODE]
            val parsedTheme = ThemeMode.entries.firstOrNull { it.name == rawTheme } ?: ThemeMode.SYSTEM
            AppPreferences(
                dailyNewMicroCards = (p[Keys.DAILY_NEW_MICRO_CARDS] ?: 2).coerceIn(1, 5),
                dailyReviewCap = (p[Keys.DAILY_REVIEW_CAP] ?: 5).coerceIn(0, 20),
                includeDailyBridge = p[Keys.INCLUDE_DAILY_BRIDGE] ?: true,
                coldStartDiscovery = p[Keys.COLD_START_DISCOVERY] ?: false,
                fsrsDesiredRetention = (p[Keys.FSRS_DESIRED_RETENTION] ?: 0.90f).coerceIn(0.80f, 0.95f),
                weeklyRhythmTarget = (p[Keys.WEEKLY_RHYTHM_TARGET] ?: 5).coerceIn(3, 7),
                themeMode = parsedTheme,
                readingFontScalePct = (p[Keys.READING_FONT_SCALE_PCT] ?: 100).coerceIn(85, 140),
                ttsSpeechRate = (p[Keys.TTS_SPEECH_RATE] ?: 1.0f).coerceIn(0.8f, 2.0f),
                ttsThinkPauseEnabled = p[Keys.TTS_THINK_PAUSE_ENABLED] ?: true,
                ttsThinkPauseMs = (p[Keys.TTS_THINK_PAUSE_MS] ?: 3000L).coerceIn(0L, 10000L),
                nudgeEnabled = p[Keys.NUDGE_ENABLED] ?: true,
                nudgeTimeMinutes = (p[Keys.NUDGE_TIME_MINUTES] ?: 1200).coerceIn(0, 1439),
                wifiDeltaSyncEnabled = p[Keys.WIFI_DELTA_SYNC_ENABLED] ?: true,
                onboardingDone = p[Keys.ONBOARDING_DONE] ?: false,
                lastSyncUtcMs = p[Keys.LAST_SYNC_UTC_MS] ?: 0L,
                lastSyncStatus = p[Keys.LAST_SYNC_STATUS] ?: "",
                lastManifestEtag = p[Keys.LAST_MANIFEST_ETAG] ?: ""
            )
        }

    suspend fun current(): AppPreferences = preferences.first()

    suspend fun update(transform: (AppPreferences) -> AppPreferences) {
        dataStore.edit { p ->
            val rawTheme = p[Keys.THEME_MODE]
            val parsedTheme = ThemeMode.entries.firstOrNull { it.name == rawTheme } ?: ThemeMode.SYSTEM
            val cur = AppPreferences(
                dailyNewMicroCards = (p[Keys.DAILY_NEW_MICRO_CARDS] ?: 2).coerceIn(1, 5),
                dailyReviewCap = (p[Keys.DAILY_REVIEW_CAP] ?: 5).coerceIn(0, 20),
                includeDailyBridge = p[Keys.INCLUDE_DAILY_BRIDGE] ?: true,
                coldStartDiscovery = p[Keys.COLD_START_DISCOVERY] ?: false,
                fsrsDesiredRetention = (p[Keys.FSRS_DESIRED_RETENTION] ?: 0.90f).coerceIn(0.80f, 0.95f),
                weeklyRhythmTarget = (p[Keys.WEEKLY_RHYTHM_TARGET] ?: 5).coerceIn(3, 7),
                themeMode = parsedTheme,
                readingFontScalePct = (p[Keys.READING_FONT_SCALE_PCT] ?: 100).coerceIn(85, 140),
                ttsSpeechRate = (p[Keys.TTS_SPEECH_RATE] ?: 1.0f).coerceIn(0.8f, 2.0f),
                ttsThinkPauseEnabled = p[Keys.TTS_THINK_PAUSE_ENABLED] ?: true,
                ttsThinkPauseMs = (p[Keys.TTS_THINK_PAUSE_MS] ?: 3000L).coerceIn(0L, 10000L),
                nudgeEnabled = p[Keys.NUDGE_ENABLED] ?: true,
                nudgeTimeMinutes = (p[Keys.NUDGE_TIME_MINUTES] ?: 1200).coerceIn(0, 1439),
                wifiDeltaSyncEnabled = p[Keys.WIFI_DELTA_SYNC_ENABLED] ?: true,
                onboardingDone = p[Keys.ONBOARDING_DONE] ?: false,
                lastSyncUtcMs = p[Keys.LAST_SYNC_UTC_MS] ?: 0L,
                lastSyncStatus = p[Keys.LAST_SYNC_STATUS] ?: "",
                lastManifestEtag = p[Keys.LAST_MANIFEST_ETAG] ?: ""
            )
            val next = transform(cur)
            p[Keys.DAILY_NEW_MICRO_CARDS] = next.dailyNewMicroCards.coerceIn(1, 5)
            p[Keys.DAILY_REVIEW_CAP] = next.dailyReviewCap.coerceIn(0, 20)
            p[Keys.INCLUDE_DAILY_BRIDGE] = next.includeDailyBridge
            p[Keys.COLD_START_DISCOVERY] = next.coldStartDiscovery
            p[Keys.FSRS_DESIRED_RETENTION] = next.fsrsDesiredRetention.coerceIn(0.80f, 0.95f)
            p[Keys.WEEKLY_RHYTHM_TARGET] = next.weeklyRhythmTarget.coerceIn(3, 7)
            p[Keys.THEME_MODE] = next.themeMode.name
            p[Keys.READING_FONT_SCALE_PCT] = next.readingFontScalePct.coerceIn(85, 140)
            p[Keys.TTS_SPEECH_RATE] = next.ttsSpeechRate.coerceIn(0.8f, 2.0f)
            p[Keys.TTS_THINK_PAUSE_ENABLED] = next.ttsThinkPauseEnabled
            p[Keys.TTS_THINK_PAUSE_MS] = next.ttsThinkPauseMs.coerceIn(0L, 10000L)
            p[Keys.NUDGE_ENABLED] = next.nudgeEnabled
            p[Keys.NUDGE_TIME_MINUTES] = next.nudgeTimeMinutes.coerceIn(0, 1439)
            p[Keys.WIFI_DELTA_SYNC_ENABLED] = next.wifiDeltaSyncEnabled
            p[Keys.ONBOARDING_DONE] = next.onboardingDone
            p[Keys.LAST_SYNC_UTC_MS] = next.lastSyncUtcMs
            p[Keys.LAST_SYNC_STATUS] = next.lastSyncStatus
            p[Keys.LAST_MANIFEST_ETAG] = next.lastManifestEtag
        }
    }

    suspend fun setThemeMode(mode: ThemeMode) = update { it.copy(themeMode = mode) }
    suspend fun setReadingFontScalePct(pct: Int) = update { it.copy(readingFontScalePct = pct) }
    suspend fun setDailyNewMicroCards(count: Int) = update { it.copy(dailyNewMicroCards = count) }
    suspend fun setDailyReviewCap(cap: Int) = update { it.copy(dailyReviewCap = cap) }
    suspend fun setIncludeDailyBridge(enabled: Boolean) = update { it.copy(includeDailyBridge = enabled) }
    suspend fun setColdStartDiscovery(enabled: Boolean) = update { it.copy(coldStartDiscovery = enabled) }
    suspend fun setFsrsDesiredRetention(retention: Float) = update { it.copy(fsrsDesiredRetention = retention) }
    suspend fun setWeeklyRhythmTarget(days: Int) = update { it.copy(weeklyRhythmTarget = days) }
    suspend fun setTtsSpeechRate(rate: Float) = update { it.copy(ttsSpeechRate = rate) }
    suspend fun setTtsThinkPauseEnabled(enabled: Boolean) = update { it.copy(ttsThinkPauseEnabled = enabled) }
    suspend fun setTtsThinkPauseMs(ms: Long) = update { it.copy(ttsThinkPauseMs = ms) }
    suspend fun setNudgeEnabled(enabled: Boolean) = update { it.copy(nudgeEnabled = enabled) }
    suspend fun setNudgeTimeMinutes(minutes: Int) = update { it.copy(nudgeTimeMinutes = minutes) }
    suspend fun setWifiDeltaSyncEnabled(enabled: Boolean) = update { it.copy(wifiDeltaSyncEnabled = enabled) }
    suspend fun setOnboardingDone(done: Boolean) = update { it.copy(onboardingDone = done) }
    suspend fun recordSyncStatus(utcMs: Long, status: String, etag: String? = null) = update {
        it.copy(
            lastSyncUtcMs = utcMs,
            lastSyncStatus = status,
            lastManifestEtag = etag ?: it.lastManifestEtag
        )
    }

    private object Keys {
        val DAILY_NEW_MICRO_CARDS = intPreferencesKey("daily_new_micro_cards")
        val DAILY_REVIEW_CAP = intPreferencesKey("daily_review_cap")
        val INCLUDE_DAILY_BRIDGE = booleanPreferencesKey("include_daily_bridge")
        val COLD_START_DISCOVERY = booleanPreferencesKey("cold_start_discovery")
        val FSRS_DESIRED_RETENTION = floatPreferencesKey("fsrs_desired_retention")
        val WEEKLY_RHYTHM_TARGET = intPreferencesKey("weekly_rhythm_target")
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val READING_FONT_SCALE_PCT = intPreferencesKey("reading_font_scale_pct")
        val TTS_SPEECH_RATE = floatPreferencesKey("tts_speech_rate")
        val TTS_THINK_PAUSE_ENABLED = booleanPreferencesKey("tts_think_pause_enabled")
        val TTS_THINK_PAUSE_MS = longPreferencesKey("tts_think_pause_ms")
        val NUDGE_ENABLED = booleanPreferencesKey("nudge_enabled")
        val NUDGE_TIME_MINUTES = intPreferencesKey("nudge_time_minutes")
        val WIFI_DELTA_SYNC_ENABLED = booleanPreferencesKey("wifi_delta_sync_enabled")
        val ONBOARDING_DONE = booleanPreferencesKey("onboarding_done")
        val LAST_SYNC_UTC_MS = longPreferencesKey("last_sync_utc_ms")
        val LAST_SYNC_STATUS = stringPreferencesKey("last_sync_status")
        val LAST_MANIFEST_ETAG = stringPreferencesKey("last_manifest_etag")
    }

    companion object {
        const val DATASTORE_FILE_NAME = "user_prefs"
        private val storeCache = java.util.concurrent.ConcurrentHashMap<String, DataStore<Preferences>>()

        private fun getOrCreateDataStore(context: Context): DataStore<Preferences> {
            val file = context.applicationContext.preferencesDataStoreFile(DATASTORE_FILE_NAME)
            val key = file.canonicalPath
            return storeCache.getOrPut(key) {
                PreferenceDataStoreFactory.create(
                    corruptionHandler = ReplaceFileCorruptionHandler { emptyPreferences() },
                    scope = CoroutineScope(Dispatchers.IO + SupervisorJob()),
                    produceFile = { file }
                )
            }
        }
    }
}
