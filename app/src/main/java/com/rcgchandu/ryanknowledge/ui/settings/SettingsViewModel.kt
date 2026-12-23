package com.rcgchandu.ryanknowledge.ui.settings

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.data.prefs.AppPreferences
import com.rcgchandu.ryanknowledge.data.prefs.ThemeMode
import com.rcgchandu.ryanknowledge.data.sync.DeltaSyncWorker
import com.rcgchandu.ryanknowledge.data.sync.SyncProgressState
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class SettingsViewModel(private val container: AppContainer) : ViewModel() {
    val prefs: StateFlow<AppPreferences> = container.preferencesRepository.preferences
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), AppPreferences())

    val syncProgress: StateFlow<SyncProgressState> = container.deltaSyncManager.progress

    fun setThemeMode(mode: ThemeMode) = viewModelScope.launch {
        container.preferencesRepository.setThemeMode(mode)
    }

    fun setFontScalePct(pct: Int) = viewModelScope.launch {
        container.preferencesRepository.setReadingFontScalePct(pct)
    }

    fun setDailyNewMicroCards(count: Int) = viewModelScope.launch {
        container.preferencesRepository.setDailyNewMicroCards(count)
    }

    fun setDailyReviewCap(cap: Int) = viewModelScope.launch {
        container.preferencesRepository.setDailyReviewCap(cap)
    }

    fun setIncludeDailyBridge(enabled: Boolean) = viewModelScope.launch {
        container.preferencesRepository.setIncludeDailyBridge(enabled)
    }

    fun setColdStartDiscovery(enabled: Boolean) = viewModelScope.launch {
        container.preferencesRepository.setColdStartDiscovery(enabled)
    }

    fun setWeeklyRhythmTarget(days: Int) = viewModelScope.launch {
        container.preferencesRepository.setWeeklyRhythmTarget(days)
    }

    fun setTtsThinkPauseEnabled(enabled: Boolean) = viewModelScope.launch {
        container.preferencesRepository.setTtsThinkPauseEnabled(enabled)
    }

    fun setNudgeEnabled(enabled: Boolean) = viewModelScope.launch {
        container.preferencesRepository.setNudgeEnabled(enabled)
        if (enabled) container.dailyNudgeScheduler.schedule() else container.dailyNudgeScheduler.cancelWork()
    }

    fun setNudgeTimeMinutes(minutes: Int) = viewModelScope.launch {
        container.preferencesRepository.setNudgeTimeMinutes(minutes)
        if (prefs.value.nudgeEnabled) container.dailyNudgeScheduler.schedule(minutes)
    }

    fun setWifiSyncEnabled(enabled: Boolean) = viewModelScope.launch {
        container.preferencesRepository.setWifiDeltaSyncEnabled(enabled)
        if (enabled) DeltaSyncWorker.schedulePeriodicSync(container.appContext)
        else DeltaSyncWorker.cancelPeriodicSync(container.appContext)
    }

    fun syncNow() = viewModelScope.launch {
        container.deltaSyncManager.syncNow()
    }

    companion object {
        fun factory(container: AppContainer): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    SettingsViewModel(container) as T
            }
    }
}
