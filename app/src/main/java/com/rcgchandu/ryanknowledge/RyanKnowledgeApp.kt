package com.rcgchandu.ryanknowledge

import android.app.Application
import androidx.work.Configuration
import com.rcgchandu.ryanknowledge.data.sync.DeltaSyncWorker
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class RyanKnowledgeApp : Application(), Configuration.Provider {
    lateinit var container: AppContainer
        private set

    override val workManagerConfiguration: Configuration
        get() = Configuration.Builder().build()

    private val startupScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        startupScope.launch {
            val prefs = runCatching { container.preferencesRepository.current() }.getOrNull()
            if (prefs?.wifiDeltaSyncEnabled == true) {
                runCatching { DeltaSyncWorker.schedulePeriodicSync(this@RyanKnowledgeApp) }
            }
            if (prefs?.nudgeEnabled == true) {
                runCatching { container.dailyNudgeScheduler.schedule(prefs.nudgeTimeMinutes) }
            }
        }
    }
}
