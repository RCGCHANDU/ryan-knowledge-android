package com.rcgchandu.ryanknowledge.ui.session

import android.annotation.SuppressLint
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import com.rcgchandu.ryanknowledge.webview.ReaderAssetLoader
import com.rcgchandu.ryanknowledge.webview.ReaderWebViewClient
import com.rcgchandu.ryanknowledge.webview.ThemeCssMapper
import org.json.JSONObject

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun MicroCardWebView(
    html: String,
    hasMath: Boolean,
    hasMermaid: Boolean,
    themeKey: String,
    fontScalePct: Int,
    assetLoader: WebViewAssetLoader,
    onOpenChapter: (String, String, String?) -> Unit,
    onOpenLab: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    var heightPx by remember { mutableIntStateOf(640) }
    var pageLoaded by remember { mutableStateOf(false) }
    var webViewRef by remember { mutableStateOf<WebView?>(null) }
    val density = LocalDensity.current

    fun renderCurrent(wv: WebView?) {
        if (wv == null || !pageLoaded) return
        val js = ThemeCssMapper.buildRenderCardJs(html, hasMath, hasMermaid, themeKey, fontScalePct)
        wv.evaluateJavascript(js, null)
    }

    LaunchedEffect(html, hasMath, hasMermaid, themeKey, fontScalePct, pageLoaded) {
        renderCurrent(webViewRef)
    }

    val heightDp = with(density) { heightPx.toDp() }.coerceAtLeast(160.dp)

    AndroidView(
        modifier = modifier
            .fillMaxWidth()
            .height(heightDp),
        factory = { ctx ->
            WebView(ctx).apply {
                layoutParams = ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                )
                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = false
                    allowFileAccess = false
                    allowContentAccess = false
                    mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                    cacheMode = WebSettings.LOAD_NO_CACHE
                }
                setBackgroundColor(0x00000000)

                val handleHeightMessage: (String) -> Unit = { raw ->
                    runCatching {
                        val obj = JSONObject(raw)
                        if (obj.optString("type") == "height") {
                            val px = obj.optInt("px", 0)
                            if (px > 0) {
                                post { heightPx = (px * resources.displayMetrics.density).toInt().coerceAtLeast(320) }
                            }
                        }
                    }
                }

                if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                    WebViewCompat.addWebMessageListener(
                        this,
                        "RkrBridge",
                        setOf(ReaderAssetLoader.ORIGIN)
                    ) { _, message, _, _, _ ->
                        message.data?.let(handleHeightMessage)
                    }
                } else {
                    addJavascriptInterface(
                        object {
                            @JavascriptInterface
                            fun onHeightChanged(px: Int) {
                                if (px > 0) {
                                    post { heightPx = (px * resources.displayMetrics.density).toInt().coerceAtLeast(320) }
                                }
                            }
                        },
                        "rkrNativeHeight"
                    )
                }

                webViewClient = object : ReaderWebViewClient(
                    assetLoader = assetLoader,
                    onOpenChapter = onOpenChapter,
                    onOpenLab = onOpenLab
                ) {
                    override fun onPageFinished(view: WebView, url: String) {
                        super.onPageFinished(view, url)
                        pageLoaded = true
                        renderCurrent(view)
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

    DisposableEffect(Unit) {
        onDispose { webViewRef = null }
    }
}
