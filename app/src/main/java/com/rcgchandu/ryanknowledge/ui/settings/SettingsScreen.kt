package com.rcgchandu.ryanknowledge.ui.settings

import android.Manifest
import android.app.TimePickerDialog
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.rcgchandu.ryanknowledge.data.prefs.AppPreferences
import com.rcgchandu.ryanknowledge.data.prefs.ThemeMode
import com.rcgchandu.ryanknowledge.data.sync.SyncProgressState
import kotlin.math.roundToInt

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(
    prefs: AppPreferences,
    syncProgress: SyncProgressState,
    onBack: () -> Unit,
    onThemeMode: (ThemeMode) -> Unit,
    onFontScalePct: (Int) -> Unit,
    onDailyNewMicroCards: (Int) -> Unit,
    onDailyReviewCap: (Int) -> Unit,
    onIncludeDailyBridge: (Boolean) -> Unit,
    onColdStartDiscovery: (Boolean) -> Unit,
    onWeeklyRhythmTarget: (Int) -> Unit,
    onThinkPause: (Boolean) -> Unit,
    onNudgeEnabled: (Boolean) -> Unit,
    onNudgeTimeMinutes: (Int) -> Unit,
    onWifiSyncEnabled: (Boolean) -> Unit,
    onSyncNow: () -> Unit
) {
    val context = LocalContext.current
    val notifPermLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ ->
        onNudgeEnabled(true)
    }

    val hour = prefs.nudgeTimeMinutes / 60
    val minute = prefs.nudgeTimeMinutes % 60
    val formattedTime = String.format(java.util.Locale.US, "%02d:%02d", hour, minute)

    Column(modifier = Modifier.fillMaxSize()) {
        TopAppBar(
            title = { Text("Settings") },
            navigationIcon = {
                IconButton(onClick = onBack) {
                    Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                }
            }
        )
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            SectionHeader("Appearance")
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                ThemeMode.entries.forEach { mode ->
                    val label = when (mode) {
                        ThemeMode.SYSTEM -> "System"
                        ThemeMode.LIGHT -> "Light"
                        ThemeMode.SEPIA -> "Warm Sepia"
                        ThemeMode.AMOLED_DARK -> "AMOLED Dark"
                    }
                    FilterChip(
                        selected = prefs.themeMode == mode,
                        onClick = { onThemeMode(mode) },
                        label = { Text(label) }
                    )
                }
            }
            Column {
                Text("Reading font size: ${prefs.readingFontScalePct}%", style = MaterialTheme.typography.bodyLarge)
                Slider(
                    value = prefs.readingFontScalePct.toFloat(),
                    onValueChange = { onFontScalePct((it / 5f).roundToInt() * 5) },
                    valueRange = 85f..140f,
                    steps = 10
                )
            }

            HorizontalDivider()
            SectionHeader("Daily Habit Floor")
            Column {
                Text("New micro-cards per day: ${prefs.dailyNewMicroCards}", style = MaterialTheme.typography.bodyLarge)
                Slider(
                    value = prefs.dailyNewMicroCards.toFloat(),
                    onValueChange = { onDailyNewMicroCards(it.roundToInt()) },
                    valueRange = 1f..5f,
                    steps = 3
                )
            }
            Column {
                Text("Daily recall cap: ${prefs.dailyReviewCap}", style = MaterialTheme.typography.bodyLarge)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(0, 3, 5, 8, 10, 15, 20).forEach { cap ->
                        FilterChip(
                            selected = prefs.dailyReviewCap == cap,
                            onClick = { onDailyReviewCap(cap) },
                            label = { Text("$cap") }
                        )
                    }
                }
            }
            Column {
                Text(
                    "Weekly rhythm target: ${prefs.weeklyRhythmTarget}/7 days (${7 - prefs.weeklyRhythmTarget} grace days)",
                    style = MaterialTheme.typography.bodyLarge
                )
                Slider(
                    value = prefs.weeklyRhythmTarget.toFloat(),
                    onValueChange = { onWeeklyRhythmTarget(it.roundToInt()) },
                    valueRange = 3f..7f,
                    steps = 3
                )
            }
            ToggleRow("Include daily Concept Bridge", "1 cross-pillar connection per session", prefs.includeDailyBridge, onIncludeDailyBridge)
            ToggleRow("Cold-start discovery", "Introduce up to 2 unseen recall cards/day from active tracks", prefs.coldStartDiscovery, onColdStartDiscovery)

            HorizontalDivider()
            SectionHeader("Audio & Reminders")
            ToggleRow("3-second think pause", "Pause between recall question and answer in Listen mode", prefs.ttsThinkPauseEnabled, onThinkPause)
            ToggleRow(
                "Smart daily nudge",
                "Skips automatically if today's goal is already done",
                prefs.nudgeEnabled
            ) { checked ->
                if (checked && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    notifPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                } else {
                    onNudgeEnabled(checked)
                }
            }
            if (prefs.nudgeEnabled) {
                OutlinedButton(onClick = {
                    TimePickerDialog(context, { _, h, m -> onNudgeTimeMinutes(h * 60 + m) }, hour, minute, true).show()
                }) {
                    Text("Nudge time: $formattedTime")
                }
            }

            HorizontalDivider()
            SectionHeader("Offline Library & Delta Sync")
            ToggleRow("Daily Wi-Fi delta checks", "Downloads only changed courses or labs on unmetered Wi-Fi", prefs.wifiDeltaSyncEnabled, onWifiSyncEnabled)
            Button(
                onClick = onSyncNow,
                enabled = !syncProgress.isSyncing,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(if (syncProgress.isSyncing) syncProgress.message else "Sync Now")
            }
            if (prefs.lastSyncStatus.isNotBlank()) {
                Text(
                    "Status: ${prefs.lastSyncStatus}",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            Spacer(Modifier.height(24.dp))
        }
    }
}

@Composable
private fun SectionHeader(title: String) {
    Text(title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
}

@Composable
private fun ToggleRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Column(modifier = Modifier.weight(1f).padding(end = 12.dp)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
