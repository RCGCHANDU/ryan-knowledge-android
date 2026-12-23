package com.rcgchandu.ryanknowledge.notifications

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.rcgchandu.ryanknowledge.MainActivity
import com.rcgchandu.ryanknowledge.R
import com.rcgchandu.ryanknowledge.RyanKnowledgeApp
import java.time.LocalDate

class DailyNudgeWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val app = applicationContext as? RyanKnowledgeApp ?: return Result.success()
        val container = app.container
        val prefs = container.preferencesRepository.current()
        if (!prefs.nudgeEnabled) {
            return Result.success()
        }

        val today = LocalDate.now()
        val todayActivity = container.progressDb.dailyActivityDao().getByDate(today.toString())
        val floorMet = todayActivity?.floorMet == true

        if (!floorMet) {
            val canNotify = NotificationManagerCompat.from(applicationContext).areNotificationsEnabled() &&
                (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                    ContextCompat.checkSelfPermission(applicationContext, Manifest.permission.POST_NOTIFICATIONS) ==
                    PackageManager.PERMISSION_GRANTED)
            if (canNotify) {
                val deck = runCatching { container.sessionBuilder.buildTodayDeck(localDate = today) }.getOrNull()
                val body = if (deck != null) {
                    "Next: ${deck.nextTeaserTitle} · ${deck.dueRecallsCount} recalls ready"
                } else {
                    "Your 2-minute micro-session is ready whenever you are."
                }
                postNotification(body)
            }
        }

        // Refresh widget at day boundary / nudge check and reschedule for tomorrow
        container.widgetRefresher.refreshAll()
        container.dailyNudgeScheduler.schedule(prefs.nudgeTimeMinutes)
        return Result.success()
    }

    private fun postNotification(body: String) {
        val nm = applicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channel = NotificationChannel(
            DailyNudgeScheduler.CHANNEL_ID,
            applicationContext.getString(R.string.nudge_channel_name),
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = applicationContext.getString(R.string.nudge_channel_desc)
        }
        nm.createNotificationChannel(channel)

        val startIntent = Intent(applicationContext, MainActivity::class.java).apply {
            putExtra(MainActivity.EXTRA_LAUNCH_ACTION, MainActivity.ACTION_START_SESSION)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val listenIntent = Intent(applicationContext, MainActivity::class.java).apply {
            putExtra(MainActivity.EXTRA_LAUNCH_ACTION, MainActivity.ACTION_START_LISTEN)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val startPi = PendingIntent.getActivity(
            applicationContext,
            101,
            startIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val listenPi = PendingIntent.getActivity(
            applicationContext,
            102,
            listenIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(applicationContext, DailyNudgeScheduler.CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_book)
            .setContentTitle("2-minute learning check-in")
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(startPi)
            .setAutoCancel(true)
            .addAction(0, "Start (2 min)", startPi)
            .addAction(0, "Listen", listenPi)
            .build()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(applicationContext, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return
        }
        try {
            NotificationManagerCompat.from(applicationContext)
                .notify(DailyNudgeScheduler.NOTIFICATION_ID, notification)
        } catch (_: SecurityException) {
        }
    }
}
