package com.rcgchandu.ryanknowledge.webview

import android.app.Activity
import android.content.Intent
import android.content.pm.ActivityInfo
import android.net.Uri
import android.webkit.JsResult
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

open class LabWebViewClient(
    private val assetLoader: WebViewAssetLoader,
    private val courseSlug: String,
    private val onOpenChapter: (courseSlug: String, chapterSlug: String, anchor: String?) -> Unit,
    private val onOpenPythonSource: (path: String) -> Unit,
    private val onOpenExternal: (Uri) -> Unit,
    private val onRenderCrash: () -> Unit
) : WebViewClient() {

    override fun shouldInterceptRequest(
        view: WebView,
        request: WebResourceRequest
    ): WebResourceResponse {
        val uri = request.url
        val scheme = uri.scheme?.lowercase() ?: ""
        if (scheme == "data") {
            return WebResourceResponse("text/plain", "UTF-8", 200, "OK", emptyMap(), java.io.ByteArrayInputStream(ByteArray(0)))
        }
        if (scheme == "https" && uri.host.equals(ReaderAssetLoader.DOMAIN, ignoreCase = true)) {
            return assetLoader.shouldInterceptRequest(uri) ?: WebMimeTypes.notFound(uri.path ?: "")
        }
        return WebMimeTypes.forbidden()
    }

    override fun shouldOverrideUrlLoading(
        view: WebView,
        request: WebResourceRequest
    ): Boolean {
        val uri = request.url ?: return false
        return handleUri(view, uri)
    }

    @Deprecated("Deprecated in Java")
    override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean =
        handleUri(view, Uri.parse(url))

    override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
        onRenderCrash()
        return true
    }

    private fun handleUri(view: WebView, uri: Uri): Boolean {
        val raw = uri.toString()
        val scheme = uri.scheme?.lowercase() ?: ""
        val path = uri.path ?: ""

        // Intercept embed-bridge.js .md forwarding: index.html#/course/<slug>/<chapter>
        val fragment = uri.fragment ?: ""
        if (fragment.startsWith("/course/") || raw.contains("index.html#/course/") || raw.contains("#/course/")) {
            val f = if (fragment.startsWith("/course/")) fragment else raw.substringAfter("#")
            val parsed = ReaderWebViewClient.parseCourseRoute(f)
            if (parsed != null) {
                onOpenChapter(parsed.first, parsed.second, parsed.third)
                return true
            }
        }

        // Intercept downloadable/viewable Python files inside applied-computing-ai lab
        if (path.lowercase().endsWith(".py")) {
            onOpenPythonSource(path.trimStart('/'))
            return true
        }

        // Keep internal lab navigation inside the offline WebView
        if (scheme == "https" && uri.host.equals(ReaderAssetLoader.DOMAIN, ignoreCase = true)) {
            if (path.endsWith(".md", ignoreCase = true)) {
                val base = path.substringAfterLast('/').removeSuffix(".md")
                if (courseSlug.isNotBlank() && base.isNotBlank()) {
                    onOpenChapter(courseSlug, base, null)
                    return true
                }
            }
            return false
        }

        // External links open outside WebView
        if (scheme == "http" || scheme == "https" || scheme == "mailto") {
            onOpenExternal(uri)
            runCatching {
                view.context.startActivity(
                    Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                )
            }
            return true
        }

        return true
    }

    companion object {
        @JvmStatic
        @android.annotation.SuppressLint("SetJavaScriptEnabled")
        fun configureLabWebView(
            webView: WebView,
            onConfirm: (message: String, onYes: () -> Unit, onNo: () -> Unit) -> Unit = { _, _, onNo -> onNo() }
        ) {
            webView.settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = false
                allowContentAccess = false
                mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
                cacheMode = android.webkit.WebSettings.LOAD_NO_CACHE
                useWideViewPort = true
                loadWithOverviewMode = true
                setSupportZoom(true)
                builtInZoomControls = true
                displayZoomControls = false
            }
            webView.webChromeClient = object : WebChromeClient() {
                override fun onJsConfirm(
                    view: WebView?,
                    url: String?,
                    message: String?,
                    result: JsResult?
                ): Boolean {
                    onConfirm(
                        message.orEmpty(),
                        { result?.confirm() },
                        { result?.cancel() }
                    )
                    return true
                }
            }
        }

        @JvmStatic
        fun setLabOrientation(activity: Activity, landscape: Boolean) {
            activity.requestedOrientation = if (landscape) {
                ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
            } else {
                ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            }
        }
    }
}
