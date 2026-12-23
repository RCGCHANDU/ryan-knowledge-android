package com.rcgchandu.ryanknowledge.webview

import android.content.Context
import android.net.Uri
import android.webkit.WebResourceRequest
import android.webkit.WebView
import androidx.test.core.app.ApplicationProvider
import com.rcgchandu.ryanknowledge.data.prefs.ThemeMode
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class OverlayAndWebViewClientsTest {

    @Test
    fun overlayPathHandlerPrefersDeltaFallsBackToAssetAndBlocksTraversal() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        val deltaDir = File(ctx.noBackupFilesDir, "test_overlay_labs").apply {
            deleteRecursively()
            mkdirs()
        }
        val overrideFile = File(deltaDir, "custom.js").apply {
            writeText("console.log('delta');")
        }
        val handler = OverlayPathHandler(ctx, deltaDir, "labs")

        val deltaResp = handler.handle("custom.js")!!
        assertEquals(200, deltaResp.statusCode)
        assertEquals("application/javascript", deltaResp.mimeType)
        assertEquals("console.log('delta');", deltaResp.data.bufferedReader().readText())

        // Falls back cleanly to APK bundled labs/embed-bridge.js
        val assetResp = handler.handle("embed-bridge.js")!!
        assertEquals(200, assetResp.statusCode)
        assertEquals("application/javascript", assetResp.mimeType)
        assertTrue(assetResp.data.bufferedReader().readText().isNotBlank())

        // Blocks path traversal by returning null
        val travResp = handler.handle("../secret.txt")
        org.junit.Assert.assertNull(travResp)

        // MIME types for API 26-29
        assertEquals("font/woff2", WebMimeTypes.resolve("KaTeX_Main-Regular.woff2"))
        assertEquals("text/css", WebMimeTypes.resolve("katex.min.css"))
        assertEquals("image/svg+xml", WebMimeTypes.resolve("icon.svg"))
        overrideFile.delete()
        deltaDir.deleteRecursively()
    }

    @Test
    fun readerAndLabClientsBlockExternalAndInterceptRoutes() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        val loader = ReaderAssetLoader.create(ctx)
        val wv = WebView(ctx)
        var capturedCourse: Triple<String, String, String?>? = null
        var capturedPy: String? = null

        val labClient = LabWebViewClient(
            assetLoader = loader,
            courseSlug = "mathematics",
            onOpenChapter = { c, ch, a -> capturedCourse = Triple(c, ch, a) },
            onOpenPythonSource = { p -> capturedPy = p },
            onOpenExternal = {},
            onRenderCrash = {}
        )

        val externalReq = fakeReq("https://evil.example/tracker.js")
        assertEquals(403, labClient.shouldInterceptRequest(wv, externalReq).statusCode)

        val overrideCh = labClient.shouldOverrideUrlLoading(
            wv,
            fakeReq("https://appassets.androidplatform.net/index.html#/course/mathematics/vol05-calculus?anchor=sec-1")
        )
        assertTrue(overrideCh)
        assertEquals(Triple("mathematics", "vol05-calculus", "sec-1"), capturedCourse)

        val overridePy = labClient.shouldOverrideUrlLoading(
            wv,
            fakeReq("https://appassets.androidplatform.net/labs/applied-computing-ai/demo.py")
        )
        assertTrue(overridePy)
        assertEquals("labs/applied-computing-ai/demo.py", capturedPy)

        assertEquals("amoled", ThemeCssMapper.readerThemeKey(ThemeMode.AMOLED_DARK, false))
        assertEquals("dark", ThemeCssMapper.labThemeKey(ThemeMode.AMOLED_DARK, false))
        assertEquals(90, ThemeCssMapper.labTextZoom(80))
        assertEquals(120, ThemeCssMapper.labTextZoom(140))
    }

    private fun fakeReq(url: String): WebResourceRequest = object : WebResourceRequest {
        override fun getUrl(): Uri = Uri.parse(url)
        override fun isForMainFrame(): Boolean = false
        override fun isRedirect(): Boolean = false
        override fun hasGesture(): Boolean = false
        override fun getMethod(): String = "GET"
        override fun getRequestHeaders(): MutableMap<String, String> = mutableMapOf()
    }
}
