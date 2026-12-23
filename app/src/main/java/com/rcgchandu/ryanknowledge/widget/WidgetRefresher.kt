package com.rcgchandu.ryanknowledge.widget

import android.content.Context
import androidx.glance.appwidget.updateAll

class WidgetRefresher(private val context: Context) {
    suspend fun refreshAll() {
        runCatching {
            DailyHabitWidget().updateAll(context.applicationContext)
        }
    }
}
