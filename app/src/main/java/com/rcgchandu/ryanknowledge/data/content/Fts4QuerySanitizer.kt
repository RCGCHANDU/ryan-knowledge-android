package com.rcgchandu.ryanknowledge.data.content

import java.util.Locale

/**
 * Converts arbitrary user input into a crash-proof SQLite FTS4 Standard Query Syntax expression.
 * Also detects punctuation-significant queries (like "C++", "C#", ".NET") that SQLite's unicode61
 * tokenizer cannot represent accurately and should instead use a literal substring search.
 */
object Fts4QuerySanitizer {
    private val TOKEN_REGEX = Regex("[\\p{L}\\p{N}]+")
    private val SYMBOL_TOKEN_REGEX = Regex("""(?:\.[A-Za-z0-9]+|[A-Za-z0-9]+[+#]{1,2}(?![A-Za-z0-9]))""")
    private val RESERVED = setOf("AND", "OR", "NOT", "NEAR")
    private const val MAX_TOKENS = 10

    fun requiresLiteralMatch(raw: String): Boolean {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return false
        return SYMBOL_TOKEN_REGEX.containsMatchIn(trimmed)
    }

    fun literalLikePattern(raw: String): String {
        val escaped = raw.trim().lowercase(Locale.US)
            .replace("\\", "\\\\")
            .replace("%", "\\%")
            .replace("_", "\\_")
        return "%$escaped%"
    }

    fun sanitize(raw: String): String? {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return null
        val tokens = TOKEN_REGEX.findAll(trimmed)
            .map { it.value }
            .filter { it.isNotEmpty() }
            .take(MAX_TOKENS)
            .map { tok ->
                if (tok.uppercase(Locale.US) in RESERVED) "\"$tok\"" else "$tok*"
            }
            .toList()
        return if (tokens.isEmpty()) null else tokens.joinToString(" ")
    }
}
