package com.rcgchandu.ryanknowledge.data.content

/**
 * Converts arbitrary user input into a crash-proof SQLite FTS4 Standard Query Syntax expression.
 * Returns null if no searchable Unicode alphanumeric tokens exist.
 */
object Fts4QuerySanitizer {
    private val TOKEN_REGEX = Regex("[\\p{L}\\p{N}]+")
    private val RESERVED = setOf("AND", "OR", "NOT", "NEAR")
    private const val MAX_TOKENS = 10

    fun sanitize(raw: String): String? {
        val tokens = TOKEN_REGEX.findAll(raw.trim())
            .map { it.value }
            .filter { it.isNotEmpty() }
            .take(MAX_TOKENS)
            .map { tok ->
                if (tok.uppercase() in RESERVED) "\"$tok\"" else "$tok*"
            }
            .toList()
        return if (tokens.isEmpty()) null else tokens.joinToString(" ")
    }
}
