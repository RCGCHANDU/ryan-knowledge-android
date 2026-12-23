package com.rcgchandu.ryanknowledge.ui.search

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import com.rcgchandu.ryanknowledge.domain.text.DisplayTextFormatter

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SearchScreen(
    state: SearchUiState,
    onQueryChange: (String) -> Unit,
    onFilterChange: (String?) -> Unit,
    onOpenChapter: (courseSlug: String, chapterSlug: String) -> Unit,
    onOpenLab: (courseSlug: String) -> Unit
) {
    val filters = listOf(
        null to "All",
        "chapter" to "Chapters",
        "micro_card" to "Cards",
        "glossary" to "Glossary",
        "lab" to "Labs"
    )
    val highlightColor = MaterialTheme.colorScheme.primary

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp)
    ) {
        Text("Search", style = MaterialTheme.typography.headlineMedium, modifier = Modifier.padding(top = 12.dp, bottom = 8.dp))
        OutlinedTextField(
            value = state.query,
            onValueChange = onQueryChange,
            modifier = Modifier.fillMaxWidth(),
            placeholder = { Text("Search 335 chapters, terms, labs…") },
            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
            trailingIcon = {
                if (state.query.isNotEmpty()) {
                    IconButton(onClick = { onQueryChange("") }) {
                        Icon(Icons.Rounded.Close, contentDescription = "Clear search")
                    }
                }
            },
            singleLine = true,
            shape = RoundedCornerShape(14.dp)
        )
        Spacer(Modifier.height(8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            filters.forEach { (type, label) ->
                FilterChip(
                    selected = state.filterType == type,
                    onClick = { onFilterChange(type) },
                    label = { Text(label) }
                )
            }
        }
        Spacer(Modifier.height(8.dp))
        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            if (state.query.isBlank()) {
                item {
                    Text(
                        "Try searching \"entropy\", \"Bayes\", \"C++\", or \"experimental design\".",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(vertical = 20.dp)
                    )
                }
            } else if (!state.isSearching && state.results.isEmpty()) {
                item {
                    Text(
                        "No matches found for \"${state.query}\".",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.padding(vertical = 20.dp)
                    )
                }
            }
            items(state.results, key = { it.rowid }) { hit ->
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable {
                            when {
                                hit.entityType == "lab" -> onOpenLab(hit.courseSlug)
                                !hit.chapterSlug.isNullOrBlank() -> onOpenChapter(hit.courseSlug, hit.chapterSlug)
                            }
                        },
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text(
                            text = "${DisplayTextFormatter.formatTargetType(hit.entityType).uppercase()} · ${hit.subtitle}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(hit.title, style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        if (hit.matchedSnippet.isNotBlank()) {
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = parseHighlightedSnippet(hit.matchedSnippet, highlightColor),
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(16.dp)) }
        }
    }
}

internal fun parseHighlightedSnippet(raw: String, highlightColor: Color): AnnotatedString =
    buildAnnotatedString {
        var i = 0
        while (i < raw.length) {
            val start = raw.indexOf(SearchViewModel.HIGHLIGHT_START, i)
            if (start < 0) {
                append(raw.substring(i).replace(SearchViewModel.HIGHLIGHT_END.toString(), ""))
                break
            }
            if (start > i) {
                append(raw.substring(i, start))
            }
            val end = raw.indexOf(SearchViewModel.HIGHLIGHT_END, start + 1)
            if (end < 0) {
                append(raw.substring(start + 1))
                break
            }
            withStyle(SpanStyle(fontWeight = FontWeight.SemiBold, color = highlightColor)) {
                append(raw.substring(start + 1, end))
            }
            i = end + 1
        }
    }
