package com.rcgchandu.ryanknowledge.webview

import com.rcgchandu.ryanknowledge.data.prefs.ThemeMode
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

object ThemeCssMapper {
    private val json = Json { encodeDefaults = true }

    fun readerThemeKey(themeMode: ThemeMode, isSystemDark: Boolean): String = when (themeMode) {
        ThemeMode.SYSTEM -> if (isSystemDark) "amoled" else "light"
        ThemeMode.LIGHT -> "light"
        ThemeMode.SEPIA -> "sepia"
        ThemeMode.AMOLED_DARK -> "amoled"
    }

    fun labThemeKey(themeMode: ThemeMode, isSystemDark: Boolean): String = when (themeMode) {
        ThemeMode.SYSTEM -> if (isSystemDark) "dark" else "light"
        ThemeMode.LIGHT -> "light"
        ThemeMode.SEPIA -> "sepia"
        ThemeMode.AMOLED_DARK -> "dark"
    }

    fun labTextZoom(fontScalePct: Int): Int = fontScalePct.coerceIn(90, 120)

    private fun escapeForJs(jsonLiteral: String): String = jsonLiteral
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
        .replace("\r", "\\r")
        .replace("\n", "\\n")

    fun buildApplyAppearanceJs(themeKey: String, fontScalePct: Int): String {
        val safeTheme = escapeForJs(json.encodeToString(themeKey))
        val safePct = fontScalePct.coerceIn(85, 140)
        return "if (window.__rkrApplyAppearance) { window.__rkrApplyAppearance($safeTheme, $safePct); }"
    }

    fun buildRenderCardJs(
        html: String,
        hasMath: Boolean,
        hasMermaid: Boolean,
        themeKey: String,
        fontScalePct: Int
    ): String {
        val payload = buildJsonObject {
            put("html", html)
            put("hasMath", hasMath)
            put("hasMermaid", hasMermaid)
            put("theme", themeKey)
            put("fontScalePct", fontScalePct.coerceIn(85, 140))
        }.toString()
        val encoded = escapeForJs(json.encodeToString(payload))
        return "if (window.__rkrRenderCard) { window.__rkrRenderCard($encoded); }"
    }

    fun buildLabThemeMessageJs(labTheme: String, isAmoled: Boolean = false): String {
        val safe = escapeForJs(json.encodeToString(labTheme))
        val amoledSnippet = if (isAmoled) {
            """
            (function(){
              var s = document.getElementById('rkr-amoled-override');
              if (!s) {
                s = document.createElement('style');
                s.id = 'rkr-amoled-override';
                s.textContent = 'html, body { background: #000000 !important; background-color: #000000 !important; } :root { --bg: #000000 !important; --background: #000000 !important; }';
                (document.head || document.documentElement).appendChild(s);
              }
            })();
            """.trimIndent()
        } else {
            """
            (function(){
              var s = document.getElementById('rkr-amoled-override');
              if (s && s.parentNode) s.parentNode.removeChild(s);
            })();
            """.trimIndent()
        }
        return "window.postMessage({type:'rkr-theme',theme:$safe},'*');$amoledSnippet"
    }
}
