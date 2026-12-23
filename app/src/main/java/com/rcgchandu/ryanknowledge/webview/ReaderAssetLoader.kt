package com.rcgchandu.ryanknowledge.webview

import android.content.Context
import androidx.webkit.WebViewAssetLoader
import java.io.File

object ReaderAssetLoader {
    const val DOMAIN = "appassets.androidplatform.net"
    const val ORIGIN = "https://$DOMAIN"
    const val READER_SHELL_URL = "$ORIGIN/reader/shell.html"

    fun create(
        context: Context,
        overlayRootDir: File = File(context.noBackupFilesDir, "mobile_content")
    ): WebViewAssetLoader = WebViewAssetLoader.Builder()
        .setDomain(DOMAIN)
        .setHttpAllowed(false)
        .addPathHandler("/site/vendor/", SafeAssetsPathHandler(context, "site/vendor"))
        .addPathHandler("/reader/", SafeAssetsPathHandler(context, "reader"))
        .addPathHandler("/labs/", OverlayPathHandler(context, File(overlayRootDir, "labs"), "labs"))
        .addPathHandler("/site/mobile/", OverlayPathHandler(context, overlayRootDir, "site/mobile"))
        .build()

    fun labUrl(courseSlug: String, labTheme: String): String =
        "$ORIGIN/labs/$courseSlug/index.html?embed=labs&theme=$labTheme"
}
