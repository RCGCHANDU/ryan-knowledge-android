package com.rcgchandu.ryanknowledge.domain.speech

/**
 * Pure-Kotlin deterministic Markdown / LaTeX / code / Mermaid-to-spoken-prose normalizer,
 * mirroring build.py's clean_for_tts() and verified against shared golden_vectors.json.
 */
object SpeechTextNormalizer {
    private val MERMAID_RE = Regex("```mermaid[\\s\\S]*?```", RegexOption.IGNORE_CASE)
    private val FENCED_CODE_RE = Regex("```([a-zA-Z0-9_+#.-]*)\\s*\\n[\\s\\S]*?```")
    private val DETAILS_RE = Regex("<details[^>]*>\\s*<summary[^>]*>([\\s\\S]*?)</summary>([\\s\\S]*?)</details>", RegexOption.IGNORE_CASE)
    private val CALLOUT_RE = Regex("^>\\s*\\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\\]\\s*(.*)$", setOf(RegexOption.MULTILINE, RegexOption.IGNORE_CASE))
    private val DISPLAY_MATH_RE = Regex("\\$\\$([\\s\\S]*?)\\$\\$")
    private val INLINE_MATH_RE = Regex("(?<!\\\\)\\$(?!\\s)([^$\\n]+?)(?<!\\s)(?<!\\\\)\\$")
    private val MD_LINK_RE = Regex("\\[([^\\]]+)]\\([^)]+\\)")
    private val HTML_TAG_RE = Regex("<[^>]+>")
    private val INLINE_CODE_RE = Regex("`([^`]+)`")
    private val BOLD_ITALIC_RE = Regex("(\\*\\*|__)(.*?)\\1|(\\*|_)(.*?)\\3")
    private val HEADING_MARKER_RE = Regex("^#{1,6}\\s+", RegexOption.MULTILINE)
    private val BLOCKQUOTE_MARKER_RE = Regex("^>\\s?", RegexOption.MULTILINE)
    private val TABLE_BLOCK_RE = Regex("(?:^\\|.*\\|\\s*$(?:\\n|$)){2,}", RegexOption.MULTILINE)
    private val TABLE_SEP_RE = Regex("^\\|[\\s:|-]+\\|$")
    private val MULTI_SPACE_RE = Regex("[ \\t]{2,}")
    private val MULTI_NEWLINE_RE = Regex("\\n{3,}")
    private val BIG_O_RE = Regex("\\b([OΘΩ]|\\\\Theta|\\\\Omega)\\s*\\(([^)]+)\\)")
    private val SQRT_N_RE = Regex("\\\\sqrt\\s*\\[([^]]+)]\\s*\\{([^{}]*)}")
    private val SQRT_RE = Regex("\\\\sqrt\\s*\\{([^{}]*)}")
    private val FRAC_RE = Regex("\\\\(?:d?frac)\\s*\\{([^{}]*)}\\s*\\{([^{}]*)}")
    private val MATHBB_RE = Regex("\\\\mathbb\\s*\\{([A-Z])}")
    private val WRAP_CMD_RE = Regex("\\\\(?:text|mathrm|mathbf|mathit|operatorname|boldsymbol|hat|bar|tilde|vec)\\s*\\{([^{}]*)}")
    private val POWER_BRACE_RE = Regex("\\^\\{([^{}]+)}")
    private val POWER_SIMPLE_RE = Regex("\\^(-?\\d+|[a-zA-Z])")
    private val SUB_BRACE_RE = Regex("_\\{([^{}]+)}")
    private val SUB_SIMPLE_RE = Regex("_([a-zA-Z0-9]+)")
    private val UNKNOWN_CMD_RE = Regex("\\\\([a-zA-Z]+)")

    private val SYMBOL_LOOKUP: Map<String, String> = mapOf(
        "\\varepsilon" to " epsilon ",
        "\\rightarrow" to " approaches ",
        "\\Rightarrow" to " implies ",
        "\\Leftrightarrow" to " if and only if ",
        "\\leftrightarrow" to " corresponds to ",
        "\\propto" to " proportional to ",
        "\\approx" to " approximately ",
        "\\equiv" to " equivalent to ",
        "\\notin" to " not in ",
        "\\forall" to " for all ",
        "\\exists" to " there exists ",
        "\\partial" to " partial ",
        "\\infty" to " infinity ",
        "\\lambda" to " lambda ",
        "\\theta" to " theta ",
        "\\sigma" to " sigma ",
        "\\Sigma" to " sigma ",
        "\\Delta" to " delta ",
        "\\Omega" to " omega ",
        "\\Theta" to " theta ",
        "\\alpha" to " alpha ",
        "\\gamma" to " gamma ",
        "\\delta" to " delta ",
        "\\kappa" to " kappa ",
        "\\omega" to " omega ",
        "\\beta" to " beta ",
        "\\cdot" to " dot ",
        "\\times" to " times ",
        "\\nabla" to " del ",
        "\\leq" to " less than or equal to ",
        "\\geq" to " greater than or equal to ",
        "\\neq" to " not equal to ",
        "\\mid" to " given ",
        "\\sum" to " sum ",
        "\\int" to " integral ",
        "\\lim" to " limit ",
        "\\log" to " log ",
        "\\sin" to " sine ",
        "\\cos" to " cosine ",
        "\\tan" to " tangent ",
        "\\exp" to " exp ",
        "\\cup" to " union ",
        "\\cap" to " intersection ",
        "\\rho" to " rho ",
        "\\phi" to " phi ",
        "\\psi" to " psi ",
        "\\tau" to " tau ",
        "\\eta" to " eta ",
        "\\chi" to " chi ",
        "\\pm" to " plus or minus ",
        "\\to" to " approaches ",
        "\\in" to " in ",
        "\\le" to " less than or equal to ",
        "\\ge" to " greater than or equal to ",
        "\\ne" to " not equal to ",
        "\\pi" to " pi ",
        "\\mu" to " mu ",
        "\\nu" to " nu ",
        "\\left" to " ",
        "\\right" to " ",
        "\\," to " ",
        "\\;" to " ",
        "\\:" to " ",
        "\\!" to "",
        "\\quad" to " ",
        "\\qquad" to " "
    )

    private val SYMBOL_RE: Regex = Regex(
        SYMBOL_LOOKUP.keys
            .sortedByDescending { it.length }
            .joinToString("|") { Regex.escape(it) }
    )
    private val STRAY_DOLLAR_RE = Regex("(?<!\\\\)\\$(?!\\d)")

    fun normalize(raw: String, disableInlineMath: Boolean = false): String {
        if (raw.isBlank()) return ""
        var text = if (raw.contains('\r')) raw.replace("\r\n", "\n") else raw

        if (text.contains("```")) {
            text = MERMAID_RE.replace(text) { " Diagram omitted. " }
            text = FENCED_CODE_RE.replace(text) { m ->
                val lang = m.groupValues[1].trim()
                if (lang.isNotEmpty()) {
                    val spokenLang = lang.replaceFirstChar { it.uppercase() }
                    " Code example in $spokenLang omitted. "
                } else {
                    " Code example omitted. "
                }
            }
        }

        if (text.contains("<details", ignoreCase = true)) {
            text = DETAILS_RE.replace(text) { m ->
                val summary = m.groupValues[1].trim()
                val body = m.groupValues[2].trim()
                "$summary. $body"
            }
        }

        if (text.contains("[!")) {
            text = CALLOUT_RE.replace(text) { m ->
                val kind = m.groupValues[1].lowercase().replaceFirstChar { it.uppercase() }
                val rest = m.groupValues[2].trim()
                if (rest.isNotEmpty()) "$kind: $rest" else "$kind:"
            }
        }

        if (text.contains('|')) {
            text = TABLE_BLOCK_RE.replace(text) { m ->
                speakTable(m.value)
            }
        }

        // Always normalize display math $$...$$ even when disableInlineMath = true (e.g. economics).
        if (text.contains("$$")) {
            text = DISPLAY_MATH_RE.replace(text) { m ->
                " " + normalizeLatex(m.groupValues[1]) + ". "
            }
        }

        if (!disableInlineMath && text.contains('$')) {
            text = replaceInlineMathLinear(text)
            if (text.contains('$')) {
                text = STRAY_DOLLAR_RE.replace(text, " ")
            }
        }

        if (text.contains("](")) {
            text = MD_LINK_RE.replace(text) { it.groupValues[1] }
        }
        if (text.contains('`')) {
            text = INLINE_CODE_RE.replace(text) { it.groupValues[1] }
        }
        if (text.contains('<')) {
            text = HTML_TAG_RE.replace(text, " ")
        }
        if (text.contains('#')) {
            text = HEADING_MARKER_RE.replace(text, "")
        }
        if (text.contains('>')) {
            text = BLOCKQUOTE_MARKER_RE.replace(text, "")
        }
        if (text.contains('*') || text.contains('_')) {
            text = BOLD_ITALIC_RE.replace(text) { m ->
                m.groupValues[2].ifEmpty { m.groupValues[4] }
            }
        }

        // Clean any leftover latex command fragments outside math delimiters
        if (text.contains('\\')) {
            text = normalizeLatex(text)
        }

        if (text.contains("```")) text = text.replace("```", " ")
        if (text.contains('\\')) text = text.replace("\\", " ")
        text = MULTI_SPACE_RE.replace(text, " ")
        if (text.contains("\n\n\n")) text = MULTI_NEWLINE_RE.replace(text, "\n\n")
        return text.trim()
    }

    private fun replaceInlineMathLinear(input: String): String {
        val sb = StringBuilder(input.length + 32)
        val n = input.length
        var i = 0
        while (i < n) {
            val ch = input[i]
            if (ch == '$' && (i == 0 || input[i - 1] != '\\') && i + 1 < n && !input[i + 1].isWhitespace()) {
                var j = i + 1
                var foundEnd = -1
                while (j < n) {
                    val cj = input[j]
                    if (cj == '\n') break
                    if (cj == '$' && input[j - 1] != '\\') {
                        if (!input[j - 1].isWhitespace()) {
                            foundEnd = j
                        }
                        break
                    }
                    j++
                }
                if (foundEnd > i + 1) {
                    sb.append(' ').append(normalizeLatex(input.substring(i + 1, foundEnd))).append(' ')
                    i = foundEnd + 1
                    continue
                }
            }
            sb.append(ch)
            i++
        }
        return sb.toString()
    }

    private fun speakTable(block: String): String {
        val rows = block.trim().lines()
            .map { it.trim() }
            .filter { it.isNotEmpty() && !TABLE_SEP_RE.matches(it) }
            .map { line ->
                line.trim('|').split('|').map { it.trim() }
            }
        if (rows.isEmpty()) return " Table omitted. "
        val cols = rows.maxOf { it.size }
        val dataRows = if (rows.size > 1) rows.drop(1) else rows
        return if (cols == 2 && dataRows.size <= 4) {
            dataRows.joinToString(" ") { r ->
                val c1 = r.getOrElse(0) { "" }
                val c2 = r.getOrElse(1) { "" }
                if (c2.isNotEmpty()) "$c1: $c2." else "$c1."
            }
        } else {
            " Table with $cols columns and ${dataRows.size} rows omitted. "
        }
    }

    private fun normalizeLatex(exprRaw: String): String {
        var s = exprRaw.trim()
        if (s.isEmpty()) return ""

        // Fast path when expression contains no LaTeX commands or special operators
        val hasBackslash = s.contains('\\')
        if (!hasBackslash && !s.contains('^') && !s.contains('_') &&
            !s.contains('=') && !s.contains('+') && !s.contains('{') &&
            !s.contains('}') && !s.contains('(') && !s.contains('Θ') && !s.contains('Ω')
        ) {
            return s
        }

        // Big-O / Theta / Omega notation
        if (s.contains('(') && (s.contains('O') || s.contains('Θ') || s.contains('Ω') || s.contains("\\Theta") || s.contains("\\Omega"))) {
            s = BIG_O_RE.replace(s) { m ->
                val sym = when (m.groupValues[1]) {
                    "O" -> "big O"
                    "\\Theta", "Θ" -> "theta"
                    "\\Omega", "Ω" -> "omega"
                    else -> m.groupValues[1]
                }
                "$sym of ${m.groupValues[2]}"
            }
        }

        // Recursive innermost-first \frac, \sqrt, \mathbb, text wrappers
        if (s.contains('\\')) {
            val hasFrac = s.contains("frac")
            val hasSqrt = s.contains("sqrt")
            val hasMathbb = s.contains("mathbb")
            val hasWrap = s.contains("\\text") || s.contains("\\math") || s.contains("\\oper") ||
                s.contains("\\bold") || s.contains("\\hat") || s.contains("\\bar") ||
                s.contains("\\tilde") || s.contains("\\vec")
            if (hasFrac || hasSqrt || hasMathbb || hasWrap) {
                repeat(8) {
                    val prev = s
                    if (hasFrac && s.contains("frac")) {
                        s = FRAC_RE.replace(s) { m -> " ${m.groupValues[1]} over ${m.groupValues[2]} " }
                    }
                    if (hasSqrt && s.contains("sqrt")) {
                        s = SQRT_N_RE.replace(s) { m -> " ${m.groupValues[1]}-th root of ${m.groupValues[2]} " }
                        s = SQRT_RE.replace(s) { m -> " square root of ${m.groupValues[1]} " }
                    }
                    if (hasMathbb && s.contains("mathbb")) {
                        s = MATHBB_RE.replace(s) { m ->
                            when (m.groupValues[1]) {
                                "R" -> " real numbers "
                                "N" -> " natural numbers "
                                "Z" -> " integers "
                                "Q" -> " rational numbers "
                                "C" -> " complex numbers "
                                else -> " ${m.groupValues[1]} "
                            }
                        }
                    }
                    if (hasWrap && s.contains('\\')) {
                        s = WRAP_CMD_RE.replace(s) { m -> " ${m.groupValues[1]} " }
                    }
                    if (s == prev) return@repeat
                }
            }

            if (s.contains('\\')) {
                s = SYMBOL_RE.replace(s) { m -> SYMBOL_LOOKUP[m.value] ?: m.value }
            }
        }

        // Powers and subscripts
        if (s.contains('^')) {
            if (s.contains('{')) s = POWER_BRACE_RE.replace(s) { m -> powerToWords(m.groupValues[1].trim()) }
            s = POWER_SIMPLE_RE.replace(s) { m -> powerToWords(m.groupValues[1].trim()) }
        }
        if (s.contains('_')) {
            if (s.contains('{')) s = SUB_BRACE_RE.replace(s) { m -> " sub ${m.groupValues[1].trim()} " }
            s = SUB_SIMPLE_RE.replace(s) { m -> " sub ${m.groupValues[1].trim()} " }
        }

        // Equality & operators
        if (s.contains('=')) s = s.replace("=", " equals ")
        if (s.contains('+')) s = s.replace("+", " plus ")
        if (s.contains('^')) s = s.replace("^", " to the power of ")

        // Any remaining unknown \command -> strip backslash
        if (s.contains('\\')) {
            s = UNKNOWN_CMD_RE.replace(s) { m -> " ${m.groupValues[1]} " }
            s = s.replace("\\", " ")
        }
        if (s.contains('{') || s.contains('}')) {
            s = s.replace("{", " ").replace("}", " ")
        }
        if (s.contains("  ")) {
            s = MULTI_SPACE_RE.replace(s, " ")
        }
        return s.trim()
    }

    private fun powerToWords(exp: String): String = when (exp) {
        "2" -> " squared "
        "3" -> " cubed "
        "-1" -> " inverse "
        else -> " to the power of $exp "
    }
}
