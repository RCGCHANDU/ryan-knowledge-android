package com.rcgchandu.ryanknowledge.ui.session

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.Headphones
import androidx.compose.material.icons.rounded.Hub
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.webkit.WebViewAssetLoader
import com.rcgchandu.ryanknowledge.domain.fsrs.RecallRating
import com.rcgchandu.ryanknowledge.domain.session.SessionItem
import com.rcgchandu.ryanknowledge.ui.theme.SuccessGreen

@Composable
fun SessionScreen(
    state: SessionUiState,
    themeKey: String,
    fontScalePct: Int,
    assetLoader: WebViewAssetLoader,
    onClose: () -> Unit,
    onCompleteMicroCard: () -> Unit,
    onRevealRecall: () -> Unit,
    onRateRecall: (RecallRating) -> Unit,
    onCompleteBridge: () -> Unit,
    onSkip: () -> Unit,
    onKeepGoing: () -> Unit,
    onToggleBookmark: () -> Unit,
    onSaveNote: (String) -> Unit,
    onOpenChapter: (String, String, String?) -> Unit,
    onOpenLab: (String) -> Unit,
    onListenDeck: () -> Unit
) {
    var showNoteDialog by remember { mutableStateOf(false) }

    if (showNoteDialog) {
        var noteText by remember(state.existingNote) { mutableStateOf(state.existingNote) }
        AlertDialog(
            onDismissRequest = { showNoteDialog = false },
            title = { Text("Quick note") },
            text = {
                OutlinedTextField(
                    value = noteText,
                    onValueChange = { noteText = it },
                    modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text("Capture a takeaway or question…") },
                    minLines = 3
                )
            },
            confirmButton = {
                Button(onClick = {
                    onSaveNote(noteText)
                    showNoteDialog = false
                }) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { showNoteDialog = false }) { Text("Cancel") }
            }
        )
    }

    if (state.isLoading) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator()
        }
        return
    }

    if (state.sessionComplete || state.currentItem == null) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                Icons.Rounded.CheckCircle,
                contentDescription = "Session complete",
                tint = SuccessGreen,
                modifier = Modifier.size(72.dp)
            )
            Spacer(Modifier.height(16.dp))
            Text("You hit today's goal!", style = MaterialTheme.typography.headlineMedium)
            Spacer(Modifier.height(8.dp))
            Text(
                text = "Consistency beats intensity. Come back tomorrow — or grab 3 more cards while you have momentum.",
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center
            )
            Spacer(Modifier.height(28.dp))
            Button(
                onClick = onKeepGoing,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 52.dp),
                shape = RoundedCornerShape(16.dp)
            ) {
                Text("Keep going (+3 cards)")
            }
            Spacer(Modifier.height(10.dp))
            OutlinedButton(
                onClick = onClose,
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp),
                shape = RoundedCornerShape(16.dp)
            ) {
                Text("Back to Today")
            }
        }
        return
    }

    val item = state.currentItem!!
    val total = state.queue.size.coerceAtLeast(1)
    val progress = (state.currentIndex.toFloat() / total.toFloat()).coerceIn(0f, 1f)

    Column(modifier = Modifier.fillMaxSize()) {
        // Top Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onClose) {
                Icon(Icons.Rounded.Close, contentDescription = "Exit session")
            }
            Text(
                text = "${state.currentIndex + 1} / $total",
                style = MaterialTheme.typography.labelLarge,
                modifier = Modifier.weight(1f)
            )
            IconButton(onClick = onListenDeck) {
                Icon(Icons.Rounded.Headphones, contentDescription = "Listen")
            }
            IconButton(onClick = onToggleBookmark) {
                Icon(
                    imageVector = if (state.isBookmarked) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                    contentDescription = if (state.isBookmarked) "Remove bookmark" else "Bookmark"
                )
            }
            IconButton(onClick = { showNoteDialog = true }) {
                Icon(Icons.Rounded.EditNote, contentDescription = "Add note")
            }
        }
        LinearProgressIndicator(
            progress = { progress },
            modifier = Modifier.fillMaxWidth()
        )

        // Content Body
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 12.dp)
        ) {
            when (item) {
                is SessionItem.MicroCardItem -> {
                    Text(
                        text = "${item.courseTitle} · ${item.chapterTitle}",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary
                    )
                    Spacer(Modifier.height(6.dp))
                    MicroCardWebView(
                        html = item.microCard.html,
                        hasMath = item.microCard.hasMath,
                        hasMermaid = item.microCard.hasMermaid,
                        themeKey = themeKey,
                        fontScalePct = fontScalePct,
                        assetLoader = assetLoader,
                        onOpenChapter = onOpenChapter,
                        onOpenLab = onOpenLab
                    )
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        TextButton(onClick = {
                            onOpenChapter(item.courseSlug, item.chapterSlug, item.microCard.headingId)
                        }) {
                            Icon(Icons.Rounded.MenuBook, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Full chapter")
                        }
                        TextButton(onClick = { onOpenLab(item.courseSlug) }) {
                            Icon(Icons.Rounded.Science, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Open lab")
                        }
                    }
                }

                is SessionItem.RecallItem -> {
                    val kindLabel = when (item.recallCard.kind) {
                        "takeaway" -> "Takeaway Recall"
                        "quiz", "selfcheck" -> "Active Recall"
                        else -> "Concept Recall"
                    }
                    RecallFlipCard(
                        front = item.recallCard.front,
                        back = item.recallCard.back,
                        hint = item.recallCard.hint,
                        kindLabel = kindLabel,
                        revealed = state.answerRevealed,
                        intervalPreviews = state.intervalPreviews,
                        onReveal = onRevealRecall,
                        onRate = onRateRecall
                    )
                }

                is SessionItem.BridgeItem -> {
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        shape = RoundedCornerShape(20.dp)
                    ) {
                        Column(modifier = Modifier.padding(20.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Rounded.Hub, contentDescription = null, tint = MaterialTheme.colorScheme.secondary)
                                Spacer(Modifier.width(8.dp))
                                Text("Cross-Pillar Concept Bridge", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.secondary)
                            }
                            Spacer(Modifier.height(12.dp))
                            Text(item.bridge.title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.SemiBold)
                            Spacer(Modifier.height(10.dp))
                            Text(item.bridge.summary, style = MaterialTheme.typography.bodyLarge)
                        }
                    }
                }

                is SessionItem.LabBonusItem -> {
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        shape = RoundedCornerShape(20.dp)
                    ) {
                        Column(modifier = Modifier.padding(20.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Rounded.Science, contentDescription = null, tint = MaterialTheme.colorScheme.tertiary)
                                Spacer(Modifier.width(8.dp))
                                Text("Optional Bonus · Try the Lab", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.tertiary)
                            }
                            Spacer(Modifier.height(12.dp))
                            Text(item.title, style = MaterialTheme.typography.headlineSmall)
                            Spacer(Modifier.height(8.dp))
                            Text(item.course.labDescription, style = MaterialTheme.typography.bodyLarge)
                        }
                    }
                }
            }
        }

        // Bottom thumb-zone controls for non-recall items
        if (item !is SessionItem.RecallItem) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                when (item) {
                    is SessionItem.MicroCardItem -> {
                        Button(
                            onClick = onCompleteMicroCard,
                            modifier = Modifier.weight(1f).heightIn(min = 52.dp),
                            shape = RoundedCornerShape(16.dp)
                        ) { Text("Done · Next") }
                    }
                    is SessionItem.BridgeItem -> {
                        Button(
                            onClick = onCompleteBridge,
                            modifier = Modifier.weight(1f).heightIn(min = 52.dp),
                            shape = RoundedCornerShape(16.dp)
                        ) { Text("Got the connection") }
                    }
                    is SessionItem.LabBonusItem -> {
                        OutlinedButton(
                            onClick = onSkip,
                            modifier = Modifier.heightIn(min = 52.dp),
                            shape = RoundedCornerShape(16.dp)
                        ) { Text("Skip") }
                        Button(
                            onClick = { onOpenLab(item.courseSlug) },
                            modifier = Modifier.weight(1f).heightIn(min = 52.dp),
                            shape = RoundedCornerShape(16.dp)
                        ) { Text("Launch Lab") }
                    }
                    else -> {}
                }
            }
        }
    }
}
