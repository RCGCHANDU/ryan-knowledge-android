package com.rcgchandu.ryanknowledge.webview

import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject

/**
 * Shared JS <-> Native bridge attached to reader WebViews (`ChapterReaderScreen` and `MicroCardWebView`).
 * Handles:
 * - `{ "type": "height", "px": <int> }` for dynamic card sizing
 * - `{ "type": "navigate", "href": "#/course/<slug>/<chapter>?anchor=..." | "#/labs/<slug>" }`
 *   for same-document hash links that Chromium WebView does not pass to `shouldOverrideUrlLoading`.
 */
object ReaderBridgeHelper {

    sealed class BridgeAction {
        data class Height(val cssPx: Int) : BridgeAction()
        data class OpenChapter(val courseSlug: String, val chapterSlug: String, val anchor: String?) : BridgeAction()
        data class OpenLab(val courseSlug: String) : BridgeAction()
    }

    internal fun parseMessage(rawJson: String): BridgeAction? = runCatching {
        val obj = JSONObject(rawJson)
        when (obj.optString("type")) {
            "height" -> {
                val px = obj.optInt("px", 0)
                if (px > 0) BridgeAction.Height(px) else null
            }
            "navigate" -> {
                val href = obj.optString("href", "").trim()
                parseHref(href)
            }
            else -> null
        }
    }.getOrNull()

    internal fun parseHref(href: String): BridgeAction? {
        if (href.isEmpty()) return null
        val fragment = when {
            href.startsWith("#") -> href.removePrefix("#")
            href.contains("#/") -> href.substringAfter("#")
            else -> href
        }
        if (fragment.startsWith("/course/")) {
            val parsed = ReaderWebViewClient.parseCourseRoute(fragment) ?: return null
            return BridgeAction.OpenChapter(parsed.first, parsed.second, parsed.third)
        }
        if (fragment.startsWith("/labs/")) {
            val slug = fragment.removePrefix("/labs/").substringBefore('?').substringBefore('/').trim()
            if (slug.isNotEmpty()) return BridgeAction.OpenLab(slug)
        }
        return null
    }

    fun attach(
        webView: WebView,
        onHeightCssPx: ((Int) -> Unit)? = null,
        onOpenChapter: (courseSlug: String, chapterSlug: String, anchor: String?) -> Unit,
        onOpenLab: (courseSlug: String) -> Unit
    ) {
        val dispatch: (String) -> Unit = { raw ->
            when (val action = parseMessage(raw)) {
                is BridgeAction.Height -> {
                    onHeightCssPx?.let { cb -> webView.post { cb(action.cssPx) } }
                }
                is BridgeAction.OpenChapter -> {
                    webView.post { onOpenChapter(action.courseSlug, action.chapterSlug, action.anchor) }
                }
                is BridgeAction.OpenLab -> {
                    webView.post { onOpenLab(action.courseSlug) }
                }
                null -> Unit
            }
        }

        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(
                webView,
                "RkrBridge",
                setOf(ReaderAssetLoader.ORIGIN)
            ) { _, message, _, _, _ ->
                message.data?.let(dispatch)
            }
        } else {
            webView.addJavascriptInterface(
                object {
                    @JavascriptInterface
                    fun onHeightChanged(px: Int) {
                        if (px > 0) onHeightCssPx?.let { cb -> webView.post { cb(px) } }
                    }

                    @JavascriptInterface
                    fun onNavigate(href: String) {
                        when (val action = parseHref(href)) {
                            is BridgeAction.OpenChapter -> {
                                webView.post { onOpenChapter(action.courseSlug, action.chapterSlug, action.anchor) }
                            }
                            is BridgeAction.OpenLab -> {
                                webView.post { onOpenLab(action.courseSlug) }
                            }
                            else -> Unit
                        }
                    }
                },
                "rkrNativeHeight"
            )
        }
    }
}
