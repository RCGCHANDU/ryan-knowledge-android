package com.rcgchandu.ryanknowledge.ui.reader

import android.annotation.SuppressLint
import android.view.ViewGroup
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.FormatListBulleted
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.Headphones
import androidx.compose.material.icons.rounded.MoreVert
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.webkit.WebViewAssetLoader
import com.rcgchandu.ryanknowledge.ui.components.SubScreenTopBar
import com.rcgchandu.ryanknowledge.ui.theme.SuccessGreen
import com.rcgchandu.ryanknowledge.webview.ReaderAssetLoader
import com.rcgchandu.ryanknowledge.webview.ReaderBridgeHelper
import com.rcgchandu.ryanknowledge.webview.ReaderWebViewClient
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

@SuppressLint("SetJavaScriptEnabled")
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChapterReaderScreen(
    state: ChapterReaderUiState,
    initialAnchor: String?,
    themeKey: String,
    fontScalePct: Int,
    assetLoader: WebViewAssetLoader,
    onBack: () -> Unit,
    onMarkRead: () -> Unit,
    onToggleBookmark: () -> Unit,
    onSaveNote: (String) -> Unit,
    onListenChapter: () -> Unit,
    onOpenLab: (String?) -> Unit,
    onOpenChapter: (String, String, String?) -> Unit
) {
    var showToc by remember { mutableStateOf(false) }
    var showNote by remember { mutableStateOf(false) }
    var showOverflowMenu by remember { mutableStateOf(false) }
    var activeAnchor by remember(initialAnchor) { mutableStateOf(initialAnchor) }
    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var pageLoaded by remember { mutableStateOf(false) }
    val json = remember { Json { encodeDefaults = true } }

    fun render(wv: WebView?, anchor: String?) {
        val ch = state.chapter ?: return
        if (wv == null || !pageLoaded) return
        val payload = buildJsonObject {
            put("html", state.composedHtml)
            put("hasMath", ch.hasMath)
            put("hasMermaid", ch.hasMermaid)
            put("theme", themeKey)
            put("fontScalePct", fontScalePct.coerceIn(85, 140))
            if (!anchor.isNullOrBlank()) put("anchor", anchor)
        }.toString()
        val encoded = json.encodeToString(payload)
        wv.evaluateJavascript("if (window.__rkrRenderCard) { window.__rkrRenderCard($encoded); }", null)
    }

    LaunchedEffect(state.composedHtml, themeKey, fontScalePct, pageLoaded) {
        if (state.composedHtml.isNotEmpty() && pageLoaded) {
            render(webViewRef, activeAnchor)
        }
    }

    if (showToc) {
        ModalBottomSheet(onDismissRequest = { showToc = false }) {
            Column(modifier = Modifier.fillMaxWidth().padding(bottom = 24.dp)) {
                Text(
                    "Table of Contents",
                    style = MaterialTheme.typography.titleLarge,
                    modifier = Modifier.padding(horizontal = 20.dp, vertical = 8.dp)
                )
                LazyColumn {
                    items(state.toc) { item ->
                        Text(
                            text = item.text,
                            style = if (item.level <= 2) MaterialTheme.typography.bodyLarge else MaterialTheme.typography.bodyMedium,
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    activeAnchor = item.id
                                    showToc = false
                                    val safeId = json.encodeToString(item.id)
                                    webViewRef?.evaluateJavascript(
                                        "var el=document.getElementById($safeId); if(el) el.scrollIntoView({behavior:'smooth'});",
                                        null
                                    )
                                }
                                .padding(
                                    start = if (item.level <= 2) 20.dp else 36.dp,
                                    end = 20.dp,
                                    top = 12.dp,
                                    bottom = 12.dp
                                )
                        )
                    }
                }
            }
        }
    }

    if (showNote) {
        var noteText by remember(state.noteBody) { mutableStateOf(state.noteBody) }
        AlertDialog(
            onDismissRequest = { showNote = false },
            title = { Text("Chapter note") },
            text = {
                OutlinedTextField(
                    value = noteText,
                    onValueChange = { noteText = it },
                    modifier = Modifier.fillMaxWidth(),
                    minLines = 3
                )
            },
            confirmButton = {
                Button(onClick = { onSaveNote(noteText); showNote = false }) { Text("Save") }
            },
            dismissButton = {
                TextButton(onClick = { showNote = false }) { Text("Cancel") }
            }
        )
    }

    Column(modifier = Modifier.fillMaxSize()) {
        SubScreenTopBar(
            title = state.chapter?.title ?: state.courseTitle,
            onBack = onBack,
            actions = {
                IconButton(onClick = onListenChapter) {
                    Icon(Icons.Rounded.Headphones, contentDescription = "Listen to chapter")
                }
                IconButton(onClick = onToggleBookmark) {
                    Icon(
                        if (state.isBookmarked) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                        contentDescription = "Bookmark chapter"
                    )
                }
                Box {
                    IconButton(onClick = { showOverflowMenu = true }) {
                        Icon(Icons.Rounded.MoreVert, contentDescription = "More options")
                    }
                    DropdownMenu(
                        expanded = showOverflowMenu,
                        onDismissRequest = { showOverflowMenu = false }
                    ) {
                        DropdownMenuItem(
                            text = { Text("Table of contents") },
                            leadingIcon = { Icon(Icons.AutoMirrored.Rounded.FormatListBulleted, contentDescription = null) },
                            onClick = {
                                showOverflowMenu = false
                                showToc = true
                            }
                        )
                        DropdownMenuItem(
                            text = { Text("Open lab") },
                            leadingIcon = { Icon(Icons.Rounded.Science, contentDescription = null) },
                            onClick = {
                                showOverflowMenu = false
                                onOpenLab(null)
                            }
                        )
                        DropdownMenuItem(
                            text = { Text("Chapter note") },
                            leadingIcon = { Icon(Icons.Rounded.EditNote, contentDescription = null) },
                            onClick = {
                                showOverflowMenu = false
                                showNote = true
                            }
                        )
                    }
                }
            }
        )

        if (state.isLoading) {
            Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
        } else {
            AndroidView(
                modifier = Modifier.weight(1f).fillMaxWidth(),
                factory = { ctx ->
                    WebView(ctx).apply {
                        layoutParams = ViewGroup.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT
                        )
                        settings.apply {
                            javaScriptEnabled = true
                            domStorageEnabled = false
                            allowFileAccess = false
                            allowContentAccess = false
                            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                            cacheMode = WebSettings.LOAD_NO_CACHE
                        }
                        ReaderBridgeHelper.attach(
                            webView = this,
                            onOpenChapter = onOpenChapter,
                            onOpenLab = { slug -> onOpenLab(slug) }
                        )
                        webViewClient = object : ReaderWebViewClient(
                            assetLoader = assetLoader,
                            onOpenChapter = onOpenChapter,
                            onOpenLab = { slug -> onOpenLab(slug) }
                        ) {
                            override fun onPageFinished(view: WebView, url: String) {
                                super.onPageFinished(view, url)
                                pageLoaded = true
                                render(view, activeAnchor)
                            }
                        }
                        loadUrl(ReaderAssetLoader.READER_SHELL_URL)
                        webViewRef = this
                    }
                },
                onRelease = { wv ->
                    webViewRef = null
                    wv.stopLoading()
                    wv.webViewClient = android.webkit.WebViewClient()
                    wv.loadUrl("about:blank")
                    wv.clearHistory()
                    wv.removeAllViews()
                    wv.destroy()
                }
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = "${state.chapter?.readMinutes ?: 0} min · ${state.chapter?.cardCount ?: 0} cards",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                if (state.isCompleted) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = SuccessGreen)
                        Spacer(Modifier.width(6.dp))
                        Text("Completed", color = SuccessGreen, style = MaterialTheme.typography.labelLarge)
                    }
                } else {
                    Button(onClick = onMarkRead) { Text("Mark chapter read") }
                }
            }
        }
    }
}
