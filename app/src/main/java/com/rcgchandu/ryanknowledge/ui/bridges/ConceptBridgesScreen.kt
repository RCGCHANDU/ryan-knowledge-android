package com.rcgchandu.ryanknowledge.ui.bridges

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.rcgchandu.ryanknowledge.ui.components.SubScreenTopBar
import com.rcgchandu.ryanknowledge.ui.theme.SuccessGreen

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ConceptBridgesScreen(
    state: BridgesUiState,
    onBack: () -> Unit,
    onSelectPillar: (String?) -> Unit,
    onOpenChapter: (courseSlug: String, chapterSlug: String, bridgeId: String?) -> Unit
) {
    var tabIndex by remember { mutableIntStateOf(0) }
    var expandedTermIds by remember { mutableStateOf(setOf<String>()) }

    Column(modifier = Modifier.fillMaxSize()) {
        SubScreenTopBar(
            title = "Concept Bridges",
            onBack = onBack
        )
        TabRow(selectedTabIndex = tabIndex) {
            Tab(selected = tabIndex == 0, onClick = { tabIndex = 0 }, text = { Text("Bridges (${state.bridges.size})") })
            Tab(selected = tabIndex == 1, onClick = { tabIndex = 1 }, text = { Text("Glossary (${state.glossaryBridges.size})") })
        }
        FlowRow(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            FilterChip(
                selected = state.selectedPillarId == null,
                onClick = { onSelectPillar(null) },
                label = { Text("All") }
            )
            state.pillars.forEach { p ->
                FilterChip(
                    selected = state.selectedPillarId == p.id,
                    onClick = { onSelectPillar(if (state.selectedPillarId == p.id) null else p.id) },
                    label = { Text(p.icon.ifBlank { p.shortTitle.take(6) }) }
                )
            }
        }
        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (tabIndex == 0) {
                items(state.bridges, key = { it.id }) { br ->
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        shape = RoundedCornerShape(16.dp)
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    br.title,
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.SemiBold,
                                    modifier = Modifier.weight(1f)
                                )
                                if (br.explored) {
                                    Icon(Icons.Rounded.CheckCircle, contentDescription = "Explored", tint = SuccessGreen)
                                }
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(br.summary, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(8.dp))
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                br.links.forEach { link ->
                                    if (link.chapterSlug.isNotBlank()) {
                                        AssistChip(
                                            onClick = { onOpenChapter(link.courseSlug, link.chapterSlug, br.id) },
                                            label = { Text(link.courseTitle.ifBlank { link.courseSlug }, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            } else {
                items(state.glossaryBridges, key = { it.id }) { term ->
                    val expanded = term.id in expandedTermIds
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                expandedTermIds = if (expanded) {
                                    expandedTermIds - term.id
                                } else {
                                    expandedTermIds + term.id
                                }
                            },
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = term.term,
                                        style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.Medium
                                    )
                                    Text(
                                        text = term.courseTitles.joinToString(" · "),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.primary
                                    )
                                }
                                Icon(
                                    imageVector = if (expanded) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
                                    contentDescription = if (expanded) "Collapse definition" else "Expand definition",
                                    tint = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            AnimatedVisibility(visible = expanded) {
                                Column(modifier = Modifier.padding(top = 10.dp)) {
                                    if (term.entries.isEmpty()) {
                                        Text(
                                            text = "No definition available.",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    } else {
                                        term.entries.forEachIndexed { idx, entry ->
                                            if (idx > 0) {
                                                HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))
                                            }
                                            Text(
                                                text = entry.courseTitle,
                                                style = MaterialTheme.typography.labelMedium,
                                                fontWeight = FontWeight.SemiBold,
                                                color = MaterialTheme.colorScheme.primary
                                            )
                                            if (entry.definition.isNotBlank()) {
                                                Spacer(Modifier.height(2.dp))
                                                Text(
                                                    text = entry.definition,
                                                    style = MaterialTheme.typography.bodyMedium,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                                )
                                            }
                                            val chSlug = entry.introducedChapterSlug
                                            if (!chSlug.isNullOrBlank()) {
                                                Spacer(Modifier.height(6.dp))
                                                AssistChip(
                                                    onClick = { onOpenChapter(entry.courseSlug, chSlug, null) },
                                                    label = { Text("Open in ${entry.courseTitle}", maxLines = 1, overflow = TextOverflow.Ellipsis) }
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(16.dp)) }
        }
    }
}
