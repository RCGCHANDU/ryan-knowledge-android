package com.rcgchandu.ryanknowledge.notifications

import android.content.Context
import androidx.core.app.NotificationManagerCompat
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.rcgchandu.ryanknowledge.data.prefs.UserPreferencesRepository
import java.time.Duration
import java.time.LocalDateTime
import java.util.concurrent.TimeUnit

class DailyNudgeScheduler(
    private val context: Context,
    private val prefsRepo: UserPreferencesRepository,
    private val workManager: WorkManager? = null
) {
    private fun wm(): WorkManager = workManager ?: WorkManager.getInstance(context)

    fun computeDelayMs(nudgeTimeMinutes: Int, now: LocalDateTime = LocalDateTime.now()): Long {
        val safeMins = nudgeTimeMinutes.coerceIn(0, 1439)
        val hour = safeMins / 60
        val minute = safeMins % 60
        var target = now.toLocalDate().atTime(hour, minute)
        if (!target.isAfter(now)) {
            target = target.plusDays(1)
        }
        return Duration.between(now, target).toMillis().coerceAtLeast(1_000L)
    }

    suspend fun schedule() {
        val prefs = prefsRepo.current()
        if (!prefs.nudgeEnabled) {
            wm().cancelUniqueWork(UNIQUE_WORK_NAME)
            return
        }
        enqueueAt(prefs.nudgeTimeMinutes)
    }

    suspend fun schedule(nudgeTimeMinutes: Int) {
        enqueueAt(nudgeTimeMinutes)
    }

    private fun enqueueAt(nudgeTimeMinutes: Int) {
        val targetMins = nudgeTimeMinutes.coerceIn(0, 1439)
        val delayMs = computeDelayMs(targetMins)
        val req = OneTimeWorkRequestBuilder<DailyNudgeWorker>()
            .setInitialDelay(delayMs, TimeUnit.MILLISECONDS)
            .addTag(DailyNudgeWorker::class.java.name)
            .build()
        wm().enqueueUniqueWork(UNIQUE_WORK_NAME, ExistingWorkPolicy.REPLACE, req)
    }

    fun cancelWork() {
        wm().cancelUniqueWork(UNIQUE_WORK_NAME)
    }

    fun dismissNotification() {
        runCatching {
            NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID)
        }
    }

    companion object {
        const val UNIQUE_WORK_NAME = "daily_nudge_work"
        const val CHANNEL_ID = "daily_nudge_channel"
        const val NOTIFICATION_ID = 1001
    }
}
