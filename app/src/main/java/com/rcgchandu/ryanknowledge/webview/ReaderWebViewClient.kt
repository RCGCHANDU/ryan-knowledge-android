package com.rcgchandu.ryanknowledge.webview

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

open class ReaderWebViewClient(
    private val assetLoader: WebViewAssetLoader,
    private val onOpenChapter: (courseSlug: String, chapterSlug: String, anchor: String?) -> Unit = { _, _, _ -> },
    private val onOpenLab: (courseSlug: String) -> Unit = {},
    private val onOpenGlossary: (termId: String) -> Unit = {},
    private val onOpenExternal: (Uri) -> Unit = {},
    private val onRenderCrash: () -> Unit = {}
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

        // Allow internal reader shell loads
        if (scheme == "https" && uri.host.equals(ReaderAssetLoader.DOMAIN, ignoreCase = true) && !raw.contains("#/")) {
            return false
        }

        // Glossary deep link
        if (scheme == "rkr" && uri.host == "glossary") {
            val id = uri.lastPathSegment?.takeIf { it.isNotBlank() } ?: return true
            onOpenGlossary(id)
            return true
        }

        // Hash route interception (#/course/<slug>/<chapter>?anchor=... or #/labs/<slug>)
        val fragment = uri.fragment ?: ""
        if (fragment.startsWith("/course/") || raw.contains("#/course/")) {
            val f = if (fragment.startsWith("/course/")) fragment else raw.substringAfter("#")
            val parsed = parseCourseRoute(f)
            if (parsed != null) {
                onOpenChapter(parsed.first, parsed.second, parsed.third)
                return true
            }
        }
        if (fragment.startsWith("/labs/") || raw.contains("#/labs/")) {
            val f = if (fragment.startsWith("/labs/")) fragment else raw.substringAfter("#")
            val slug = f.removePrefix("/labs/").substringBefore('?').substringBefore('/').trim()
            if (slug.isNotEmpty()) {
                onOpenLab(slug)
                return true
            }
        }

        // External browser / mailto
        if (scheme == "http" || scheme == "https" || scheme == "mailto") {
            onOpenExternal(uri)
            try {
                val intent = Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                view.context.startActivity(intent)
            } catch (_: ActivityNotFoundException) {
            } catch (_: SecurityException) {
            }
            return true
        }

        return true
    }

    companion object {
        internal fun parseCourseRoute(fragment: String): Triple<String, String, String?>? {
            val pathPart = fragment.substringBefore('?').removePrefix("/course/").trim('/')
            val parts = pathPart.split('/').filter { it.isNotBlank() }
            if (parts.size < 2) return null
            val course = parts[0]
            val chapter = parts[1]
            val query = fragment.substringAfter('?', "")
            val anchor = query.split('&')
                .firstOrNull { it.startsWith("anchor=") }
                ?.substringAfter("anchor=")
                ?.takeIf { it.isNotBlank() }
            return Triple(course, chapter, anchor)
        }
    }
}
