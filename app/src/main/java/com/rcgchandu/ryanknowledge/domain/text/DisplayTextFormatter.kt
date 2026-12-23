package com.rcgchandu.ryanknowledge.domain.text

import java.util.Locale
import kotlin.math.roundToInt

/**
 * Shared display-formatting utilities for UI surfaces that render plain Compose text
 * (Table of Contents, Search results, Saved bookmarks, Today streak copy, Listen speed chips).
 */
object DisplayTextFormatter {

    private val LATEX_COMMANDS = listOf(
        "\\leftrightarrow" to "↔",
        "\\Rightarrow" to "⇒",
        "\\rightarrow" to "→",
        "\\leftarrow" to "←",
        "\\approx" to "≈",
        "\\equiv" to "≡",
        "\\times" to "×",
        "\\cdot" to "·",
        "\\infty" to "∞",
        "\\Delta" to "Δ",
        "\\Sigma" to "Σ",
        "\\Omega" to "Ω",
        "\\Gamma" to "Γ",
        "\\Theta" to "Θ",
        "\\Lambda" to "Λ",
        "\\Phi" to "Φ",
        "\\Psi" to "Ψ",
        "\\Pi" to "Π",
        "\\alpha" to "α",
        "\\beta" to "β",
        "\\gamma" to "γ",
        "\\delta" to "δ",
        "\\epsilon" to "ε",
        "\\varepsilon" to "ε",
        "\\zeta" to "ζ",
        "\\eta" to "η",
        "\\theta" to "θ",
        "\\lambda" to "λ",
        "\\mu" to "μ",
        "\\nu" to "ν",
        "\\xi" to "ξ",
        "\\pi" to "π",
        "\\rho" to "ρ",
        "\\sigma" to "σ",
        "\\tau" to "τ",
        "\\phi" to "φ",
        "\\varphi" to "φ",
        "\\chi" to "χ",
        "\\psi" to "ψ",
        "\\omega" to "ω",
        "\\leq" to "≤",
        "\\geq" to "≥",
        "\\neq" to "≠",
        "\\le" to "≤",
        "\\ge" to "≥",
        "\\pm" to "±",
        "\\mp" to "∓",
        "\\propto" to "∝",
        "\\partial" to "∂",
        "\\nabla" to "∇",
        "\\sum" to "∑",
        "\\prod" to "∏",
        "\\int" to "∫",
        "\\sqrt" to "√",
        "\\in" to "∈",
        "\\notin" to "∉",
        "\\subset" to "⊂",
        "\\subseteq" to "⊆",
        "\\cup" to "∪",
        "\\cap" to "∩",
        "\\forall" to "∀",
        "\\exists" to "∃",
        "\\to" to "→",
        "\\degree" to "°",
        "\\circ" to "°"
    )

    private val SUPERSCRIPT_MAP = mapOf(
        '0' to '⁰', '1' to '¹', '2' to '²', '3' to '³', '4' to '⁴',
        '5' to '⁵', '6' to '⁶', '7' to '⁷', '8' to '⁸', '9' to '⁹',
        '+' to '⁺', '-' to '⁻', '=' to '⁼', '(' to '⁽', ')' to '⁾',
        'n' to 'ⁿ', 'i' to 'ⁱ'
    )

    private val SUBSCRIPT_MAP = mapOf(
        '0' to '₀', '1' to '₁', '2' to '₂', '3' to '₃', '4' to '₄',
        '5' to '₅', '6' to '₆', '7' to '₇', '8' to '₈', '9' to '₉',
        '+' to '₊', '-' to '₋', '=' to '₌', '(' to '₍', ')' to '₎',
        'a' to 'ₐ', 'e' to 'ₑ', 'h' to 'ₕ', 'i' to 'ᵢ', 'j' to 'ⱼ',
        'k' to 'ₖ', 'l' to 'ₗ', 'm' to 'ₘ', 'n' to 'ₙ', 'o' to 'ₒ',
        'p' to 'ₚ', 'r' to 'ᵣ', 's' to 'ₛ', 't' to 'ₜ', 'u' to 'ᵤ',
        'v' to 'ᵥ', 'x' to 'ₓ'
    )

    private val FRAC_REGEX = Regex("""\\d?frac\{([^{}]+)\}\{([^{}]+)\}""")
    private val TEXT_WRAP_REGEX = Regex("""\\(?:text|mathrm|mathbf|mathit|operatorname|mathcal|mathbb)\{([^{}]+)\}""")
    private val SUP_BRACE_REGEX = Regex("""\^\{([^{}]+)\}""")
    private val SUB_BRACE_REGEX = Regex("""_\{([^{}]+)\}""")
    private val SUP_SINGLE_REGEX = Regex("""\^([0-9n+\-])""")
    private val SUB_SINGLE_REGEX = Regex("""_([0-9aehijklmnoprstuvx])""")
    // Upstream exporter sometimes strips '_' before braces, producing t{1/2}, K{sp}, Z{eff}
    private val STRIPPED_SUB_REGEX = Regex("""([A-Za-z])\{([^{}]+)\}""")
    private val MULTI_SPACE_REGEX = Regex("""\s{2,}""")

    /**
     * Converts raw or partially-stripped LaTeX math inside plain text (TOC headings, search titles,
     * search snippets) into clean, readable Unicode without leaking `$`, `\`, or `{}`.
     */
    fun formatMathText(raw: String): String {
        if (raw.isEmpty()) return raw
        if (!raw.contains('$') && !raw.contains('\\') && !raw.contains('{') && !raw.contains('^')) {
            return raw
        }

        var s = raw
            .replace("$$", "")
            .replace("$", "")

        // Unwrap \text{...}, \mathrm{...}, etc. (repeat twice for light nesting)
        repeat(2) {
            s = TEXT_WRAP_REGEX.replace(s) { it.groupValues[1] }
        }

        // Convert \frac{a}{b} -> a/b
        repeat(2) {
            s = FRAC_REGEX.replace(s) { "${it.groupValues[1]}/${it.groupValues[2]}" }
        }

        // Replace LaTeX commands with Unicode symbols
        for ((cmd, sym) in LATEX_COMMANDS) {
            if (s.contains(cmd)) {
                s = Regex("""${Regex.escape(cmd)}(?![A-Za-z])""").replace(s, sym)
            }
        }

        // Remove decorative sizing/spacing commands like \left, \right, \, \; \! \quad
        s = s.replace(Regex("""\\(?:left|right|big|Big|bigg|Bigg|quad|qquad)(?![A-Za-z])"""), "")
        s = s.replace(Regex("""\\[,;:!]"""), " ")

        // Superscripts: ^{...} and ^2
        s = SUP_BRACE_REGEX.replace(s) { m -> toSuperscriptOrFallback(m.groupValues[1]) }
        s = SUP_SINGLE_REGEX.replace(s) { m -> toSuperscriptOrFallback(m.groupValues[1]) }

        // Subscripts: _{...} and _0
        s = SUB_BRACE_REGEX.replace(s) { m -> toSubscriptOrFallback(m.groupValues[1]) }
        s = SUB_SINGLE_REGEX.replace(s) { m -> toSubscriptOrFallback(m.groupValues[1]) }

        // Partially stripped subscripts from upstream exporter (e.g. t{1/2}, K{sp}, Z{eff})
        s = STRIPPED_SUB_REGEX.replace(s) { m ->
            val base = m.groupValues[1]
            val inner = m.groupValues[2].trim()
            base + toSubscriptOrFallback(inner)
        }

        // Strip any remaining stray LaTeX braces or unknown backslash commands
        s = s.replace("{", "").replace("}", "")
        s = s.replace(Regex("""\\([A-Za-z]+)"""), "$1")
        s = MULTI_SPACE_REGEX.replace(s, " ").trim()
        return s
    }

    private fun toSuperscriptOrFallback(text: String): String {
        val mapped = text.map { SUPERSCRIPT_MAP[it] }
        return if (mapped.all { it != null }) {
            mapped.joinToString("") { it.toString() }
        } else {
            "^$text"
        }
    }

    private fun toSubscriptOrFallback(text: String): String {
        if (text == "1/2") return "₁/₂"
        val mapped = text.map { SUBSCRIPT_MAP[it] }
        return if (mapped.all { it != null }) {
            mapped.joinToString("") { it.toString() }
        } else {
            text
        }
    }

    /**
     * Formats Listen Mode playback speed cleanly and consistently:
     * 0.8f -> "0.8x", 1.0f -> "1.0x", 1.25f -> "1.25x", 1.5f -> "1.5x", 1.75f -> "1.75x", 2.0f -> "2.0x".
     */
    fun formatPlaybackSpeed(speed: Float): String {
        val hundredths = (speed * 100f).roundToInt()
        return if (hundredths % 10 == 0) {
            String.format(Locale.US, "%.1fx", hundredths / 100.0)
        } else {
            String.format(Locale.US, "%.2fx", hundredths / 100.0)
        }
    }

    /**
     * Formats internal target_type keys into user-facing labels.
     */
    fun formatTargetType(targetType: String): String = when (targetType.lowercase(Locale.US)) {
        "micro_card" -> "Micro-card"
        "chapter" -> "Chapter"
        "flashcard" -> "Flashcard"
        "glossary" -> "Glossary"
        "bridge" -> "Concept bridge"
        "lab" -> "Interactive lab"
        else -> slugToTitle(targetType.replace('_', '-'))
    }

    /**
     * Formats singular/plural counts cleanly (e.g., "1 active day" vs "2 active days").
     */
    fun pluralize(count: Int, singular: String, plural: String): String =
        "$count ${if (count == 1) singular else plural}"

    /**
     * Fallback humanizer for hyphenated slugs when a catalog title is unavailable.
     */
    fun slugToTitle(slug: String): String {
        val cleaned = slug.trim().replace('_', '-')
        if (cleaned.isEmpty()) return ""
        return cleaned.split('-')
            .filter { it.isNotBlank() }
            .joinToString(" ") { part ->
                when (part.lowercase(Locale.US)) {
                    "ai" -> "AI"
                    "ml" -> "ML"
                    "cs" -> "CS"
                    "info" -> "Info"
                    "and", "of", "the", "in", "to", "for" -> part.lowercase(Locale.US)
                    else -> part.replaceFirstChar { it.titlecase(Locale.US) }
                }
            }
            .replaceFirstChar { it.titlecase(Locale.US) }
    }
}
