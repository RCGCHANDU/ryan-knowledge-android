package com.rcgchandu.ryanknowledge.notifications

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.rcgchandu.ryanknowledge.RyanKnowledgeApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class TimeChangeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action == Intent.ACTION_TIMEZONE_CHANGED || action == Intent.ACTION_TIME_CHANGED) {
            val app = context.applicationContext as? RyanKnowledgeApp ?: return
            val pending = goAsync()
            CoroutineScope(Dispatchers.IO).launch {
                try {
                    app.container.dailyNudgeScheduler.schedule()
                } finally {
                    pending.finish()
                }
            }
        }
    }
}
