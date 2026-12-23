package com.rcgchandu.ryanknowledge.data.sync

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.rcgchandu.ryanknowledge.RyanKnowledgeApp
import java.util.concurrent.TimeUnit

class DeltaSyncWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val app = applicationContext as? RyanKnowledgeApp ?: return Result.success()
        val res = app.container.deltaSyncManager.syncNow()
        return if (res is SyncResult.Failed) Result.retry() else Result.success()
    }

    companion object {
        const val PERIODIC_WORK_NAME = "daily_wifi_delta_sync"
        const val MANUAL_WORK_NAME = "manual_delta_sync"

        fun schedulePeriodicSync(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.UNMETERED)
                .setRequiresStorageNotLow(true)
                .build()
            val req = PeriodicWorkRequestBuilder<DeltaSyncWorker>(24, TimeUnit.HOURS, 4, TimeUnit.HOURS)
                .setConstraints(constraints)
                .addTag(DeltaSyncWorker::class.java.name)
                .build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                PERIODIC_WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                req
            )
        }

        fun cancelPeriodicSync(context: Context) {
            WorkManager.getInstance(context).cancelUniqueWork(PERIODIC_WORK_NAME)
        }

        fun enqueueManualSync(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()
            val req = OneTimeWorkRequestBuilder<DeltaSyncWorker>()
                .setConstraints(constraints)
                .addTag(DeltaSyncWorker::class.java.name)
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork(
                MANUAL_WORK_NAME,
                ExistingWorkPolicy.REPLACE,
                req
            )
        }
    }
}
