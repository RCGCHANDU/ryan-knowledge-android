package com.rcgchandu.ryanknowledge.ui.saved

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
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
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.rcgchandu.ryanknowledge.data.progress.UserNoteEntity
import com.rcgchandu.ryanknowledge.domain.text.DisplayTextFormatter

@Composable
fun SavedScreen(
    state: SavedUiState,
    onDeleteBookmark: (String) -> Unit,
    onUpdateNote: (UserNoteEntity, String) -> Unit,
    onOpenChapter: (courseSlug: String, chapterSlug: String) -> Unit
) {
    var tabIndex by remember { mutableIntStateOf(0) }
    var editingNote by remember { mutableStateOf<UserNoteEntity?>(null) }

    editingNote?.let { note ->
        var body by remember(note.targetKey) { mutableStateOf(note.body) }
        AlertDialog(
            onDismissRequest = { editingNote = null },
            title = { Text(note.titleSnapshot, maxLines = 1, overflow = TextOverflow.Ellipsis) },
            text = {
                OutlinedTextField(
                    value = body,
                    onValueChange = { body = it },
                    modifier = Modifier.fillMaxWidth(),
                    minLines = 3
                )
            },
            confirmButton = {
                Button(onClick = { onUpdateNote(note, body); editingNote = null }) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { editingNote = null }) { Text("Cancel") }
            }
        )
    }

    Column(modifier = Modifier.fillMaxSize()) {
        Text(
            "Saved",
            style = MaterialTheme.typography.headlineMedium,
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)
        )
        TabRow(selectedTabIndex = tabIndex) {
            Tab(selected = tabIndex == 0, onClick = { tabIndex = 0 }, text = { Text("Bookmarks (${state.bookmarks.size})") })
            Tab(selected = tabIndex == 1, onClick = { tabIndex = 1 }, text = { Text("Notes (${state.notes.size})") })
        }

        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth().padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item { Spacer(Modifier.height(4.dp)) }
            if (tabIndex == 0) {
                if (state.bookmarks.isEmpty()) {
                    item {
                        Text(
                            "Tap the bookmark icon on any micro-card or chapter to keep it handy here.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(vertical = 20.dp)
                        )
                    }
                }
                items(state.bookmarks, key = { it.targetKey }) { bm ->
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable(enabled = !bm.chapterSlug.isNullOrBlank()) {
                                bm.chapterSlug?.let { onOpenChapter(bm.courseSlug, it) }
                            },
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(bm.titleSnapshot, style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                                Text(
                                    "${DisplayTextFormatter.formatTargetType(bm.targetType)} · ${state.courseTitleBySlug[bm.courseSlug] ?: DisplayTextFormatter.slugToTitle(bm.courseSlug)}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            IconButton(onClick = { onDeleteBookmark(bm.targetKey) }) {
                                Icon(Icons.Rounded.DeleteOutline, contentDescription = "Remove bookmark")
                            }
                        }
                    }
                }
            } else {
                if (state.notes.isEmpty()) {
                    item {
                        Text(
                            "Quick personal notes attached to cards or chapters appear here and are backed up automatically.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(vertical = 20.dp)
                        )
                    }
                }
                items(state.notes, key = { it.targetKey }) { note ->
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable(enabled = !note.chapterSlug.isNullOrBlank()) {
                                note.chapterSlug?.let { onOpenChapter(note.courseSlug, it) }
                            },
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.Top) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(note.titleSnapshot, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Spacer(Modifier.height(4.dp))
                                Text(note.body, style = MaterialTheme.typography.bodyMedium)
                            }
                            IconButton(onClick = { editingNote = note }) {
                                Icon(Icons.Rounded.Edit, contentDescription = "Edit note")
                            }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(16.dp)) }
        }
    }
}
