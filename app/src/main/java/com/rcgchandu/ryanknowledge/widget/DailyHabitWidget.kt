package com.rcgchandu.ryanknowledge.widget

import android.content.Context
import android.content.Intent
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import androidx.compose.ui.graphics.Color
import com.rcgchandu.ryanknowledge.MainActivity
import com.rcgchandu.ryanknowledge.RyanKnowledgeApp
import com.rcgchandu.ryanknowledge.domain.habit.ConsistencyCalculator
import java.time.LocalDate

data class WidgetSnapshot(
    val progress: Float,
    val ringLabel: String,
    val rhythmText: String,
    val teaser: String,
    val floorMet: Boolean
)

class DailyHabitWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snapshot = loadSnapshot(context)
        provideContent {
            GlanceTheme {
                DailyHabitWidgetContent(context, snapshot)
            }
        }
    }

    private suspend fun loadSnapshot(context: Context): WidgetSnapshot {
        val app = context.applicationContext as? RyanKnowledgeApp
            ?: return WidgetSnapshot(0f, "0%", "5/7 this week", "Tap to start learning", false)
        return runCatching {
            val c = app.container
            val today = LocalDate.now()
            val prefs = c.preferencesRepository.current()
            val activities = c.progressDb.dailyActivityDao().getAll()
            val consistency = ConsistencyCalculator.computeSnapshot(
                activities = activities,
                today = today,
                weeklyTarget = prefs.weeklyRhythmTarget
            )
            val teaser = runCatching {
                c.sessionBuilder.buildTodayDeck(localDate = today).nextTeaserTitle
            }.getOrDefault("Tap to start today's 2-min session")
            val label = if (consistency.floorMetToday) "Done" else "${(consistency.todayProgressRatio * 100).toInt()}%"
            WidgetSnapshot(
                progress = consistency.todayProgressRatio,
                ringLabel = label,
                rhythmText = "${consistency.weeklyActiveDays}/${consistency.weeklyTarget} this week",
                teaser = teaser,
                floorMet = consistency.floorMetToday
            )
        }.getOrDefault(
            WidgetSnapshot(0f, "0%", "Start today", "Tap to start learning", false)
        )
    }

    @Composable
    private fun DailyHabitWidgetContent(context: Context, snapshot: WidgetSnapshot) {
        val ringBitmap = ProgressRingBitmapRenderer.render(
            progress = snapshot.progress,
            isDark = false,
            sizePx = ProgressRingBitmapRenderer.DEFAULT_SIZE_PX,
            label = snapshot.ringLabel
        )
        val startIntent = Intent(context, MainActivity::class.java).apply {
            action = Intent.ACTION_VIEW
            putExtra(MainActivity.EXTRA_LAUNCH_ACTION, MainActivity.ACTION_START_SESSION)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val listenIntent = Intent(context, MainActivity::class.java).apply {
            action = Intent.ACTION_VIEW
            putExtra(MainActivity.EXTRA_LAUNCH_ACTION, MainActivity.ACTION_START_LISTEN)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }

        Row(
            modifier = GlanceModifier
                .fillMaxSize()
                .background(Color(0xFFFAF8F5))
                .cornerRadius(18.dp)
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Image(
                provider = ImageProvider(ringBitmap),
                contentDescription = "Today's progress ${snapshot.ringLabel}",
                modifier = GlanceModifier.size(64.dp)
            )
            Spacer(GlanceModifier.width(12.dp))
            Column(modifier = GlanceModifier.defaultWeight()) {
                Text(
                    text = if (snapshot.floorMet) "Today's goal done" else "Ryan Knowledge",
                    style = TextStyle(
                        color = ColorProvider(Color(0xFF1C1917)),
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold
                    ),
                    maxLines = 1
                )
                Text(
                    text = snapshot.rhythmText,
                    style = TextStyle(
                        color = ColorProvider(Color(0xFF57534E)),
                        fontSize = 11.sp
                    ),
                    maxLines = 1
                )
                Spacer(GlanceModifier.height(3.dp))
                Text(
                    text = snapshot.teaser,
                    style = TextStyle(
                        color = ColorProvider(Color(0xFF2B2118)),
                        fontSize = 12.sp
                    ),
                    maxLines = 2
                )
                Spacer(GlanceModifier.height(8.dp))
                Row(modifier = GlanceModifier.fillMaxWidth()) {
                    Text(
                        text = "Start",
                        modifier = GlanceModifier
                            .background(Color(0xFF2563EB))
                            .cornerRadius(10.dp)
                            .padding(horizontal = 14.dp, vertical = 6.dp)
                            .clickable(actionStartActivity(startIntent)),
                        style = TextStyle(
                            color = ColorProvider(Color.White),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Spacer(GlanceModifier.width(8.dp))
                    Text(
                        text = "Listen",
                        modifier = GlanceModifier
                            .background(Color(0xFFE4DFD5))
                            .cornerRadius(10.dp)
                            .padding(horizontal = 14.dp, vertical = 6.dp)
                            .clickable(actionStartActivity(listenIntent)),
                        style = TextStyle(
                            color = ColorProvider(Color(0xFF1C1917)),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium
                        )
                    )
                }
            }
        }
    }
}

class DailyHabitWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = DailyHabitWidget()
}
