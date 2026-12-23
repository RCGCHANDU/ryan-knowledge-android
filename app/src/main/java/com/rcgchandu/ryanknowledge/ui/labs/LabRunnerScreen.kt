package com.rcgchandu.ryanknowledge.ui.labs

import android.app.Activity
import android.view.ViewGroup
import android.webkit.WebView
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ScreenRotation
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.webkit.WebViewAssetLoader
import com.rcgchandu.ryanknowledge.webview.LabWebViewClient
import com.rcgchandu.ryanknowledge.webview.ReaderAssetLoader
import com.rcgchandu.ryanknowledge.webview.ThemeCssMapper
import java.io.File

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LabRunnerScreen(
    courseSlug: String,
    labTitle: String,
    labTheme: String,
    isAmoled: Boolean,
    fontScalePct: Int,
    assetLoader: WebViewAssetLoader,
    onBack: () -> Unit,
    onOpenChapter: (String, String, String?) -> Unit,
    onRecordLabVisit: (activeSec: Int) -> Unit
) {
    val context = LocalContext.current
    val activity = context as? Activity
    var landscape by remember { mutableStateOf(false) }
    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    var pageLoaded by remember { mutableStateOf(false) }
    var confirmPrompt by remember { mutableStateOf<Triple<String, () -> Unit, () -> Unit>?>(null) }
    var pythonSourceModal by remember { mutableStateOf<Pair<String, String>?>(null) }
    var crashCount by remember { mutableStateOf(0) }
    val enterTimeMs = remember { System.currentTimeMillis() }

    LaunchedEffect(labTheme, isAmoled, fontScalePct, pageLoaded) {
        val wv = webViewRef ?: return@LaunchedEffect
        wv.settings.textZoom = ThemeCssMapper.labTextZoom(fontScalePct)
        if (pageLoaded) {
            wv.evaluateJavascript(ThemeCssMapper.buildLabThemeMessageJs(labTheme, isAmoled), null)
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            val activeSec = ((System.currentTimeMillis() - enterTimeMs) / 1000L).toInt().coerceAtLeast(1)
            onRecordLabVisit(activeSec)
            if (activity != null) {
                LabWebViewClient.setLabOrientation(activity, false)
            }
        }
    }

    confirmPrompt?.let { (msg, onYes, onNo) ->
        AlertDialog(
            onDismissRequest = { onNo(); confirmPrompt = null },
            title = { Text("Confirm") },
            text = { Text(msg) },
            confirmButton = {
                Button(onClick = { onYes(); confirmPrompt = null }) { Text("OK") }
            },
            dismissButton = {
                TextButton(onClick = { onNo(); confirmPrompt = null }) { Text("Cancel") }
            }
        )
    }

    pythonSourceModal?.let { (path, code) ->
        AlertDialog(
            onDismissRequest = { pythonSourceModal = null },
            title = { Text(path.substringAfterLast('/')) },
            text = {
                Text(
                    text = code,
                    fontFamily = FontFamily.Monospace,
                    fontSize = 11.sp,
                    modifier = Modifier.verticalScroll(rememberScrollState())
                )
            },
            confirmButton = {
                TextButton(onClick = { pythonSourceModal = null }) { Text("Close") }
            }
        )
    }

    Column(modifier = Modifier.fillMaxSize()) {
        TopAppBar(
            title = {
                Text(
                    text = labTitle.ifBlank { courseSlug },
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    style = MaterialTheme.typography.titleMedium
                )
            },
            navigationIcon = {
                IconButton(onClick = onBack) {
                    Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Back")
                }
            },
            actions = {
                IconButton(onClick = {
                    val activeSec = ((System.currentTimeMillis() - enterTimeMs) / 1000L).toInt().coerceAtLeast(10)
                    onRecordLabVisit(activeSec)
                }) {
                    Icon(Icons.Rounded.CheckCircle, contentDescription = "Mark lab explored")
                }
                IconButton(onClick = {
                    landscape = !landscape
                    if (activity != null) {
                        LabWebViewClient.setLabOrientation(activity, landscape)
                    }
                }) {
                    Icon(Icons.Rounded.ScreenRotation, contentDescription = "Toggle orientation")
                }
            }
        )

        androidx.compose.runtime.key(crashCount) {
            AndroidView(
                modifier = Modifier.weight(1f).fillMaxWidth(),
                factory = { ctx ->
                    WebView(ctx).apply {
                        layoutParams = ViewGroup.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT
                        )
                        LabWebViewClient.configureLabWebView(this) { msg, onYes, onNo ->
                            confirmPrompt = Triple(msg, onYes, onNo)
                        }
                        settings.textZoom = ThemeCssMapper.labTextZoom(fontScalePct)
                        webViewClient = object : LabWebViewClient(
                            assetLoader = assetLoader,
                            courseSlug = courseSlug,
                            onOpenChapter = onOpenChapter,
                            onOpenPythonSource = { path ->
                                val code = readBundledPythonSource(ctx, path)
                                pythonSourceModal = path to code
                            },
                            onOpenExternal = {},
                            onRenderCrash = { crashCount++ }
                        ) {
                            override fun onPageFinished(view: WebView, url: String) {
                                super.onPageFinished(view, url)
                                pageLoaded = true
                                view.evaluateJavascript(
                                    ThemeCssMapper.buildLabThemeMessageJs(labTheme, isAmoled),
                                    null
                                )
                            }
                        }
                        loadUrl(ReaderAssetLoader.labUrl(courseSlug, labTheme))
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
        }
    }
}

private fun readBundledPythonSource(context: android.content.Context, relPath: String): String {
    val clean = relPath.trimStart('/')
    val overlayFile = File(context.noBackupFilesDir, "mobile_content/$clean")
    return runCatching {
        if (overlayFile.isFile) overlayFile.readText(Charsets.UTF_8)
        else context.assets.open(clean).bufferedReader(Charsets.UTF_8).use { it.readText() }
    }.getOrElse { "# Unable to load source file: $clean" }
}
