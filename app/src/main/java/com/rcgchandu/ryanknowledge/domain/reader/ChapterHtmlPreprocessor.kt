package com.rcgchandu.ryanknowledge.domain.reader

import com.rcgchandu.ryanknowledge.domain.text.DisplayTextFormatter

/**
 * Transforms raw embedded directives in composed chapter HTML into interactive widgets:
 * - `<!-- LAB:<id> -->` (or HTML-escaped `&lt;!-- LAB:<id> --&gt;`) -> interactive lab launch card
 * - `<!-- QUIZ_START --> ... <!-- QUIZ_END -->` -> interactive quiz with hidden hints/explanations
 *   and un-checked, clickable options (preventing answer spoilers).
 */
object ChapterHtmlPreprocessor {

    private val LAB_DIRECTIVE_REGEX = Regex(
        """(?:<p>\s*)?(?:&lt;|<)!--\s*LAB:([a-zA-Z0-9_-]+)\s*--(?:&gt;|>)(?:\s*</p>)?""",
        setOf(RegexOption.IGNORE_CASE)
    )

    private val QUIZ_BLOCK_REGEX = Regex(
        """(?:<p>\s*)?(?:&lt;|<)!--\s*QUIZ_START\s*--(?:&gt;|>)(?:\s*</p>)?(.*?)(?:<p>\s*)?(?:&lt;|<)!--\s*QUIZ_END\s*--(?:&gt;|>)(?:\s*</p>)?""",
        setOf(RegexOption.DOT_MATCHES_ALL, RegexOption.IGNORE_CASE)
    )

    private val STRAY_QUIZ_MARKER_REGEX = Regex(
        """(?:<p>\s*)?(?:&lt;|<)!--\s*QUIZ_(?:START|END)\s*--(?:&gt;|>)(?:\s*</p>)?""",
        setOf(RegexOption.IGNORE_CASE)
    )

    private val TASK_LI_REGEX = Regex(
        """<li>\s*<label[^>]*class="[^"]*task-item[^"]*"[^>]*>\s*<input\b([^>]*)/?>\s*(.*?)</label>\s*</li>""",
        setOf(RegexOption.DOT_MATCHES_ALL, RegexOption.IGNORE_CASE)
    )

    private val BLOCKQUOTE_REGEX = Regex(
        """<blockquote>(.*?)</blockquote>""",
        setOf(RegexOption.DOT_MATCHES_ALL, RegexOption.IGNORE_CASE)
    )

    private val HINT_AND_EXPLANATION_REGEX = Regex(
        """<strong>\s*Hint:\s*</strong>\s*(.*?)(?=<strong>\s*Explanation:\s*</strong>|$)""",
        setOf(RegexOption.DOT_MATCHES_ALL, RegexOption.IGNORE_CASE)
    )

    private val EXPLANATION_REGEX = Regex(
        """<strong>\s*Explanation:\s*</strong>\s*(.*)""",
        setOf(RegexOption.DOT_MATCHES_ALL, RegexOption.IGNORE_CASE)
    )

    fun preprocess(html: String, courseSlug: String): String {
        if (html.isEmpty()) return html
        var out = replaceLabDirectives(html, courseSlug)
        out = transformQuizBlocks(out)
        out = STRAY_QUIZ_MARKER_REGEX.replace(out, "")
        return out
    }

    private fun replaceLabDirectives(html: String, courseSlug: String): String {
        if (!html.contains("LAB:", ignoreCase = true)) return html
        return LAB_DIRECTIVE_REGEX.replace(html) { match ->
            val labId = match.groupValues[1].trim()
            val labTitle = DisplayTextFormatter.slugToTitle(labId)
            val safeLabId = escapeAttr(labId)
            val safeCourse = escapeAttr(courseSlug)
            """
            <div class="rkr-lab-card" data-lab-id="$safeLabId">
              <div class="rkr-lab-card-badge">Interactive Lab</div>
              <div class="rkr-lab-card-title">${escapeHtml(labTitle)}</div>
              <p class="rkr-lab-card-desc">Launch the interactive simulation to experiment with this concept hands-on.</p>
              <a class="rkr-lab-launch-btn" href="#/labs/$safeCourse?lab=$safeLabId">Open Interactive Lab →</a>
            </div>
            """.trimIndent()
        }
    }

    private fun transformQuizBlocks(html: String): String {
        if (!html.contains("QUIZ_START", ignoreCase = true)) return html
        var quizIdx = 0
        return QUIZ_BLOCK_REGEX.replace(html) { match ->
            quizIdx++
            val inner = match.groupValues[1]
            val transformedInner = transformQuizInner(inner, quizIdx)
            """<section class="rkr-quiz" data-quiz-id="quiz-$quizIdx">$transformedInner</section>"""
        }
    }

    private fun transformQuizInner(inner: String, quizIdx: Int): String {
        var optionSeq = 0
        // Replace disabled/pre-checked GFM task items with interactive quiz option buttons
        var result = TASK_LI_REGEX.replace(inner) { m ->
            optionSeq++
            val attrs = m.groupValues[1]
            val labelHtml = m.groupValues[2].trim()
            val isCorrect = Regex("""\bchecked\b""", RegexOption.IGNORE_CASE).containsMatchIn(attrs)
            """<li class="rkr-quiz-item"><button type="button" class="rkr-quiz-option" data-correct="$isCorrect" data-option-id="q$quizIdx-$optionSeq"><span class="rkr-quiz-bullet"></span><span class="rkr-quiz-label">$labelHtml</span></button></li>"""
        }

        // Wrap quiz option lists with a helper class so reader.js can group choices per question
        result = result.replace(
            Regex("""<ul>(\s*<li class="rkr-quiz-item">)"""),
            """<ul class="rkr-quiz-options">$1"""
        )

        // Hide hints and explanations so answers are never spoiled before answering
        result = BLOCKQUOTE_REGEX.replace(result) { m ->
            val body = m.groupValues[1].trim()
            val hintMatch = HINT_AND_EXPLANATION_REGEX.find(body)
            val expMatch = EXPLANATION_REGEX.find(body)

            val hintHtml = hintMatch?.groupValues?.get(1)?.trim()
                ?.removeSuffix("</p>")?.removePrefix("<p>")?.trim()
                ?.takeIf { it.isNotEmpty() }
            val expHtml = expMatch?.groupValues?.get(1)?.trim()
                ?.removeSuffix("</p>")?.removePrefix("<p>")?.trim()
                ?.takeIf { it.isNotEmpty() }

            buildString {
                if (hintHtml != null) {
                    append("""<details class="study-details rkr-quiz-hint"><summary>Show hint</summary><p>""")
                    append(hintHtml)
                    append("""</p></details>""")
                }
                append("""<div class="rkr-quiz-feedback" hidden>""")
                if (expHtml != null) {
                    append("""<p><strong>Explanation:</strong> """)
                    append(expHtml)
                    append("""</p>""")
                } else {
                    append(body)
                }
                append("""</div>""")
            }
        }

        return result
    }

    private fun escapeHtml(text: String): String =
        text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

    private fun escapeAttr(text: String): String =
        escapeHtml(text).replace("\"", "&quot;").replace("'", "&#39;")
}
