package com.rcgchandu.ryanknowledge.webview

import android.content.Context
import android.webkit.WebResourceResponse
import androidx.webkit.WebViewAssetLoader
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileInputStream
import java.io.IOException

object WebMimeTypes {
    private val MAP = mapOf(
        "html" to "text/html",
        "htm" to "text/html",
        "js" to "application/javascript",
        "mjs" to "application/javascript",
        "css" to "text/css",
        "json" to "application/json",
        "svg" to "image/svg+xml",
        "woff2" to "font/woff2",
        "woff" to "font/woff",
        "ttf" to "font/ttf",
        "otf" to "font/otf",
        "png" to "image/png",
        "jpg" to "image/jpeg",
        "jpeg" to "image/jpeg",
        "webp" to "image/webp",
        "gif" to "image/gif",
        "ico" to "image/x-icon",
        "txt" to "text/plain",
        "py" to "text/plain",
        "md" to "text/markdown"
    )

    fun resolve(path: String): String {
        val clean = path.substringBefore('?').substringBefore('#')
        val ext = clean.substringAfterLast('.', "").lowercase()
        return MAP[ext] ?: "application/octet-stream"
    }

    fun responseHeaders(): Map<String, String> = mapOf(
        "Cache-Control" to "no-store",
        "X-Content-Type-Options" to "nosniff"
    )

    fun notFound(path: String): WebResourceResponse = WebResourceResponse(
        "text/plain",
        "UTF-8",
        404,
        "Not Found",
        responseHeaders(),
        ByteArrayInputStream("Not found: $path".toByteArray(Charsets.UTF_8))
    )

    fun forbidden(): WebResourceResponse = WebResourceResponse(
        "text/plain",
        "UTF-8",
        403,
        "Forbidden",
        responseHeaders(),
        ByteArrayInputStream(ByteArray(0))
    )
}

/**
 * Safe APK assets handler with explicit MIME types fixing API 26-29 .js/.woff2 resolution bugs.
 */
class SafeAssetsPathHandler(
    private val context: Context,
    private val assetPrefix: String
) : WebViewAssetLoader.PathHandler {
    private val normalizedPrefix = assetPrefix.trim('/')

    override fun handle(path: String): WebResourceResponse {
        val clean = path.substringBefore('?').substringBefore('#').trimStart('/')
        if (clean.isEmpty() || containsTraversal(clean)) {
            return WebMimeTypes.forbidden()
        }
        val assetPath = if (normalizedPrefix.isEmpty()) clean else "$normalizedPrefix/$clean"
        return try {
            val stream = context.assets.open(assetPath)
            WebResourceResponse(
                WebMimeTypes.resolve(clean),
                "UTF-8",
                200,
                "OK",
                WebMimeTypes.responseHeaders(),
                stream
            )
        } catch (_: IOException) {
            WebMimeTypes.notFound(clean)
        }
    }

    private fun containsTraversal(rel: String): Boolean {
        val segments = rel.replace('\\', '/').split('/')
        return segments.any { it == ".." || it.contains('\u0000') }
    }
}

/**
 * Custom overlay path handler checking [deltaDir] first with strict canonical path-traversal
 * guards, then seamlessly falling back to APK assets under [assetPrefix].
 * Solves androidx.webkit.InternalStoragePathHandler's non-null 404 non-fallback trap.
 */
class OverlayPathHandler(
    private val context: Context,
    private val deltaDir: File,
    private val assetPrefix: String = "labs"
) : WebViewAssetLoader.PathHandler {
    private val normalizedPrefix = assetPrefix.trim('/')
    private val canonicalDeltaDir: File by lazy { deltaDir.canonicalFile }

    override fun handle(path: String): WebResourceResponse? {
        val clean = path.substringBefore('?').substringBefore('#').trimStart('/')
        if (clean.isEmpty() || clean.contains('\u0000') || clean.replace('\\', '/').split('/').any { it == ".." }) {
            return null
        }

        // 1. Check delta overlay directory first
        val candidate = File(deltaDir, clean)
        val canonicalCandidate = try {
            candidate.canonicalFile
        } catch (_: IOException) {
            return null
        }
        val deltaRootPrefix = canonicalDeltaDir.path.let {
            if (it.endsWith(File.separator)) it else it + File.separator
        }
        if (!canonicalCandidate.path.startsWith(deltaRootPrefix) && canonicalCandidate != canonicalDeltaDir) {
            return null
        }

        if (canonicalCandidate.isFile && canonicalCandidate.canRead()) {
            return try {
                WebResourceResponse(
                    WebMimeTypes.resolve(clean),
                    "UTF-8",
                    200,
                    "OK",
                    WebMimeTypes.responseHeaders(),
                    FileInputStream(canonicalCandidate)
                )
            } catch (_: IOException) {
                fallbackToAssets(clean)
            }
        }

        // 2. Seamless fallback to APK bundled assets
        return fallbackToAssets(clean)
    }

    private fun fallbackToAssets(clean: String): WebResourceResponse? {
        val assetPath = if (normalizedPrefix.isEmpty()) clean else "$normalizedPrefix/$clean"
        return try {
            val stream = context.assets.open(assetPath)
            WebResourceResponse(
                WebMimeTypes.resolve(clean),
                "UTF-8",
                200,
                "OK",
                WebMimeTypes.responseHeaders(),
                stream
            )
        } catch (_: IOException) {
            null
        }
    }
}
