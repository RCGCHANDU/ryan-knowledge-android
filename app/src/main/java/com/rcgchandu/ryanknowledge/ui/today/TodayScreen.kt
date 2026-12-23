package com.rcgchandu.ryanknowledge.ui.today

import com.rcgchandu.ryanknowledge.domain.text.DisplayTextFormatter

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Headphones
import androidx.compose.material.icons.rounded.Hub
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.rcgchandu.ryanknowledge.domain.habit.DayStatus
import com.rcgchandu.ryanknowledge.ui.theme.GraceAmber
import com.rcgchandu.ryanknowledge.ui.theme.SuccessGreen

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TodayScreen(
    state: TodayUiState,
    onStartSession: () -> Unit,
    onListenToday: () -> Unit,
    onOpenBridges: () -> Unit,
    onOpenLabs: () -> Unit,
    onOpenSettings: () -> Unit,
    onCompleteOnboarding: (String?) -> Unit,
    onRetry: () -> Unit
) {
    if (state.error != null) {
        Box(modifier = Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(state.error, color = MaterialTheme.colorScheme.error)
                Spacer(Modifier.height(12.dp))
                Button(onClick = onRetry) { Text("Retry") }
            }
        }
        return
    }

    if (!state.isLoading && state.showOnboarding && state.allPaths.isNotEmpty()) {
        OnboardingPathPicker(
            paths = state.allPaths.map { it.id to (it.title to it.subtitle) },
            onContinue = onCompleteOnboarding
        )
        return
    }

    val consistency = state.consistency
    val deck = state.deck

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp)
    ) {
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(top = 12.dp, bottom = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Header
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Ryan Knowledge", style = MaterialTheme.typography.headlineMedium)
                    Text(
                        text = consistency?.statusMessage ?: "Tiny steps, lasting mastery",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                IconButton(onClick = onOpenSettings) {
                    Icon(Icons.Rounded.Settings, contentDescription = "Settings")
                }
            }

            if (state.isLoading) {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(18.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        CircularProgressIndicator(modifier = Modifier.size(28.dp))
                        Spacer(Modifier.width(16.dp))
                        Text(
                            text = state.seedMessage ?: "Loading your daily desk…",
                            style = MaterialTheme.typography.bodyLarge
                        )
                    }
                }
            }

            // Daily Goal Ring + Forgiving Weekly Rhythm Card
            if (consistency != null) {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Column(modifier = Modifier.padding(18.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            DailyRing(
                                progress = consistency.todayProgressRatio,
                                floorMet = consistency.floorMetToday
                            )
                            Spacer(Modifier.width(18.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = if (consistency.floorMetToday) "Today's goal complete" else "Today's 2–3 min goal",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.SemiBold
                                )
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = "${consistency.weeklyActiveDays}/${consistency.weeklyTarget} days this week · ${consistency.graceDaysRemaining} grace left",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Spacer(Modifier.height(6.dp))
                                Text(
                                    text = "${DisplayTextFormatter.pluralize(consistency.totalActiveDays, "active day", "active days")} · ${consistency.cardsMastered} mastered",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.primary
                                )
                            }
                        }
                        Spacer(Modifier.height(16.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            consistency.weekCells.forEach { cell ->
                                WeekDayBadge(label = cell.dayLabel, status = cell.status)
                            }
                        }
                    }
                }
            }

            // Today's Deck Preview Card
            if (deck != null) {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Column(modifier = Modifier.padding(18.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                Icons.Rounded.AutoAwesome,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = "Today's deck · ~${deck.estimatedMinutes} min",
                                style = MaterialTheme.typography.labelLarge,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                        Spacer(Modifier.height(8.dp))
                        Text(
                            text = deck.nextTeaserTitle,
                            style = MaterialTheme.typography.titleMedium,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                        Spacer(Modifier.height(8.dp))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            if (deck.microCards.isNotEmpty()) {
                                PillChip("${deck.microCards.size} micro-card${if (deck.microCards.size > 1) "s" else ""}")
                            }
                            if (deck.recalls.isNotEmpty()) {
                                PillChip("${deck.recalls.size} quick recall${if (deck.recalls.size > 1) "s" else ""}")
                            }
                            if (deck.bridges.isNotEmpty()) {
                                PillChip("1 concept bridge")
                            }
                            if (deck.labBonuses.isNotEmpty()) {
                                PillChip("Optional lab")
                            }
                        }
                    }
                }
            }

            // Active Tracks
            if (state.activeTrackLabels.isNotEmpty()) {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(
                        text = "Active tracks",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        state.activeTrackLabels.forEach { label ->
                            AssistChip(onClick = {}, label = { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) })
                        }
                    }
                }
            }

            // Quick Links
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                QuickLinkCard(
                    title = "Concept Bridges",
                    subtitle = "43 cross-pillar links",
                    icon = { Icon(Icons.Rounded.Hub, contentDescription = null, tint = MaterialTheme.colorScheme.secondary) },
                    onClick = onOpenBridges,
                    modifier = Modifier.weight(1f)
                )
                QuickLinkCard(
                    title = "Interactive Labs",
                    subtitle = "25 offline labs",
                    icon = { Icon(Icons.Rounded.Science, contentDescription = null, tint = MaterialTheme.colorScheme.tertiary) },
                    onClick = onOpenLabs,
                    modifier = Modifier.weight(1f)
                )
            }
        }

        // Thumb-zone primary CTAs
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 12.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Button(
                onClick = onStartSession,
                modifier = Modifier
                    .weight(1f)
                    .heightIn(min = 52.dp),
                shape = RoundedCornerShape(16.dp)
            ) {
                Icon(Icons.Rounded.PlayArrow, contentDescription = null)
                Spacer(Modifier.width(6.dp))
                Text(
                    text = if (consistency?.floorMetToday == true) "Keep Going" else "Start Today's Session",
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            OutlinedButton(
                onClick = onListenToday,
                modifier = Modifier.heightIn(min = 52.dp),
                shape = RoundedCornerShape(16.dp)
            ) {
                Icon(Icons.Rounded.Headphones, contentDescription = "Listen to today's session")
                Spacer(Modifier.width(4.dp))
                Text("Listen")
            }
        }
    }
}

@Composable
private fun DailyRing(progress: Float, floorMet: Boolean) {
    val trackColor = MaterialTheme.colorScheme.surfaceVariant
    val activeColor = if (floorMet) SuccessGreen else MaterialTheme.colorScheme.primary
    val pct = (progress.coerceIn(0f, 1f) * 100).toInt()
    Box(
        modifier = Modifier
            .size(72.dp)
            .semantics { contentDescription = "Daily progress $pct percent" },
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val stroke = 8.dp.toPx()
            drawArc(
                color = trackColor,
                startAngle = 0f,
                sweepAngle = 360f,
                useCenter = false,
                style = Stroke(stroke, cap = StrokeCap.Round)
            )
            if (progress > 0f) {
                drawArc(
                    color = activeColor,
                    startAngle = -90f,
                    sweepAngle = progress.coerceIn(0f, 1f) * 360f,
                    useCenter = false,
                    style = Stroke(stroke, cap = StrokeCap.Round)
                )
            }
        }
        if (floorMet) {
            Icon(Icons.Rounded.Check, contentDescription = "Done", tint = SuccessGreen, modifier = Modifier.size(28.dp))
        } else {
            Text("$pct%", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun WeekDayBadge(label: String, status: DayStatus) {
    val bg: Color
    val fg: Color
    val borderColor: Color
    val desc: String
    when (status) {
        DayStatus.DONE -> {
            bg = SuccessGreen.copy(alpha = 0.16f)
            fg = SuccessGreen
            borderColor = SuccessGreen
            desc = "$label completed"
        }
        DayStatus.GRACE -> {
            bg = GraceAmber.copy(alpha = 0.16f)
            fg = GraceAmber
            borderColor = GraceAmber.copy(alpha = 0.6f)
            desc = "$label grace day"
        }
        DayStatus.PENDING -> {
            bg = MaterialTheme.colorScheme.surfaceVariant
            fg = MaterialTheme.colorScheme.onSurface
            borderColor = MaterialTheme.colorScheme.outline
            desc = "$label pending"
        }
        DayStatus.FUTURE -> {
            bg = Color.Transparent
            fg = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f)
            borderColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.5f)
            desc = "$label upcoming"
        }
    }
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.semantics { contentDescription = desc }
    ) {
        Box(
            modifier = Modifier
                .size(34.dp)
                .clip(CircleShape)
                .background(bg)
                .border(1.5.dp, borderColor, CircleShape),
            contentAlignment = Alignment.Center
        ) {
            if (status == DayStatus.DONE) {
                Icon(Icons.Rounded.Check, contentDescription = null, tint = fg, modifier = Modifier.size(18.dp))
            } else {
                Text(label, style = MaterialTheme.typography.labelMedium, color = fg, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

@Composable
private fun PillChip(text: String) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(8.dp))
            .background(MaterialTheme.colorScheme.surfaceVariant)
            .padding(horizontal = 10.dp, vertical = 4.dp)
    ) {
        Text(text, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun QuickLinkCard(
    title: String,
    subtitle: String,
    icon: @Composable () -> Unit,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier.clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            icon()
            Spacer(Modifier.height(8.dp))
            Text(title, style = MaterialTheme.typography.labelLarge, maxLines = 1)
            Text(subtitle, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun OnboardingPathPicker(
    paths: List<Pair<String, Pair<String, String>>>,
    onContinue: (String?) -> Unit
) {
    var selected by remember {
        mutableStateOf(
            paths.firstOrNull { it.first == "polymath-sequence" }?.first ?: paths.first().first
        )
    }
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(20.dp)
    ) {
        Text("Pick your starting path", style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(6.dp))
        Text(
            "Start with just 2–3 minutes a day. You can switch or pin up to 2 paths anytime.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant
        )
        Spacer(Modifier.height(16.dp))
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            paths.forEach { (id, info) ->
                val isSelected = id == selected
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { selected = id }
                        .border(
                            width = if (isSelected) 2.dp else 1.dp,
                            color = if (isSelected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                            shape = RoundedCornerShape(14.dp)
                        ),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        RadioButton(selected = isSelected, onClick = { selected = id })
                        Spacer(Modifier.width(8.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(info.first, style = MaterialTheme.typography.titleMedium)
                            if (info.second.isNotBlank()) {
                                Text(
                                    info.second,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(12.dp))
        Button(
            onClick = { onContinue(selected) },
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 52.dp),
            shape = RoundedCornerShape(16.dp)
        ) {
            Text("Start Learning")
        }
        TextButton(
            onClick = { onContinue("polymath-sequence") },
            modifier = Modifier.align(Alignment.CenterHorizontally)
        ) {
            Text("Skip (use Polymath Sequence)")
        }
    }
}
