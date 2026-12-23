package com.rcgchandu.ryanknowledge.ui.learn

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.PushPin
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.rcgchandu.ryanknowledge.ui.components.SubScreenTopBar
import com.rcgchandu.ryanknowledge.ui.theme.SuccessGreen

@Composable
fun PathDetailScreen(
    state: LearnUiState,
    onBack: () -> Unit,
    onOpenCourse: (courseSlug: String) -> Unit,
    onOpenChapter: (courseSlug: String, chapterSlug: String) -> Unit,
    onTogglePin: (pathId: String) -> Unit
) {
    val path = state.selectedPath
    val pinned = path != null && path.id in state.activeTrackIds

    Column(modifier = Modifier.fillMaxSize()) {
        SubScreenTopBar(
            title = path?.title ?: "Learning Path",
            onBack = onBack,
            actions = {
                if (path != null) {
                    IconButton(onClick = { onTogglePin(path.id) }) {
                        Icon(
                            imageVector = if (pinned) Icons.Rounded.PushPin else Icons.Outlined.PushPin,
                            contentDescription = if (pinned) "Unpin path" else "Pin path",
                            tint = if (pinned) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }
        )

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (path != null) {
                item {
                    Column(modifier = Modifier.padding(top = 4.dp, bottom = 6.dp)) {
                        if (path.subtitle.isNotBlank()) {
                            Text(
                                text = path.subtitle,
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Spacer(Modifier.height(6.dp))
                        }
                        if (path.description.isNotBlank()) {
                            Text(
                                text = path.description,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Spacer(Modifier.height(8.dp))
                        }
                        Text(
                            text = "${state.pathMilestones.size} milestones in sequence",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            }

            items(state.pathMilestones, key = { "${it.index}-${it.courseSlug}-${it.chapterSlug.orEmpty()}" }) { milestone ->
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable {
                            val ch = milestone.chapterSlug
                            if (!ch.isNullOrBlank()) {
                                onOpenChapter(milestone.courseSlug, ch)
                            } else {
                                onOpenCourse(milestone.courseSlug)
                            }
                        },
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Step ${milestone.index} · ${milestone.courseTitle}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Spacer(Modifier.height(2.dp))
                            Text(
                                text = milestone.chapterTitle ?: milestone.courseTitle,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Medium
                            )
                            if (milestone.note.isNotBlank()) {
                                Spacer(Modifier.height(4.dp))
                                Text(
                                    text = milestone.note,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                        if (milestone.isCompleted) {
                            Spacer(Modifier.width(8.dp))
                            Icon(
                                imageVector = Icons.Rounded.CheckCircle,
                                contentDescription = "Completed",
                                tint = SuccessGreen
                            )
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(16.dp)) }
        }
    }
}
