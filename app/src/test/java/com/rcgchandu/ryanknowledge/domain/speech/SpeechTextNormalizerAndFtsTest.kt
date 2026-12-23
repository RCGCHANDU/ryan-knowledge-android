package com.rcgchandu.ryanknowledge.domain.speech

import com.rcgchandu.ryanknowledge.data.content.Fts4QuerySanitizer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SpeechTextNormalizerAndFtsTest {

    @Test
    fun normalizesMathMarkdownAndCurrencyGoldenCases() {
        val bigO = SpeechTextNormalizer.normalize("Sorting takes \$O(n \\log n)\$ time.")
        assertTrue(bigO.lowercase().contains("big o"))
        assertFalse(bigO.contains("\\"))
        assertFalse(bigO.contains("$"))

        val nested = SpeechTextNormalizer.normalize("Nested ratio is \$\\frac{\\frac{a}{b}}{c}\$.")
        assertTrue(nested.lowercase().contains("over"))
        assertFalse(nested.contains("\\frac"))
        assertFalse(nested.contains("{"))

        val bayes = SpeechTextNormalizer.normalize("Bayes \$P(A \\mid B) = \\frac{P(B \\mid A) P(A)}{P(B)}\$.")
        assertTrue(bayes.lowercase().contains("given"))
        assertTrue(bayes.lowercase().contains("equals"))
        assertFalse(bayes.contains("\\mid"))

        val currency = SpeechTextNormalizer.normalize(
            "Prices rose from \$20 to \$500 per ton.",
            disableInlineMath = true
        )
        assertTrue(currency.contains("$20"))
        assertTrue(currency.contains("$500"))

        val displayWithCurrency = SpeechTextNormalizer.normalize(
            "At \$50 per unit:\n\n\$\$\\frac{R}{Q} = 50\$\$\n\nwith a \$10 rebate.",
            disableInlineMath = true
        )
        assertTrue(displayWithCurrency.contains("$50"))
        assertTrue(displayWithCurrency.contains("over"))
        assertFalse(displayWithCurrency.contains("$$"))

        val mermaid = SpeechTextNormalizer.normalize("Before.\n\n```mermaid\ngraph TD\nA-->B\n```\n\nAfter.")
        assertTrue(mermaid.contains("Before."))
        assertTrue(mermaid.contains("After."))
        assertFalse(mermaid.contains("-->"))

        val code = SpeechTextNormalizer.normalize("Outline.\n\n```python\ndef f(): return 1\n```\n\nDone.")
        assertTrue(code.contains("Python"))
        assertFalse(code.contains("def f"))

        val tip = SpeechTextNormalizer.normalize("> [!TIP]\n> Always inspect base rates.")
        assertTrue(tip.lowercase().contains("tip:"))
        assertFalse(tip.contains("[!TIP]"))
    }

    @Test
    fun utteranceChunkerRespectsMaxChars() {
        val longText = (1..200).joinToString(" ") { "Sentence number $it explains a key concept clearly." }
        val chunks = UtteranceChunker.chunk(longText, maxChars = 500)
        assertTrue(chunks.size > 5)
        assertTrue(chunks.all { it.length <= 500 })
    }

    @Test
    fun fts4SanitizerHandlesMetacharactersAndReservedWords() {
        assertNull(Fts4QuerySanitizer.sanitize(""))
        assertNull(Fts4QuerySanitizer.sanitize("   \t\n  "))
        assertNull(Fts4QuerySanitizer.sanitize("---"))
        assertNull(Fts4QuerySanitizer.sanitize("***"))
        assertNull(Fts4QuerySanitizer.sanitize("^$@#!?()[]{}~:::"))

        assertEquals("C*", Fts4QuerySanitizer.sanitize("C++"))
        assertEquals("p* hacking*", Fts4QuerySanitizer.sanitize("p-hacking"))
        assertEquals("\"AND\" \"OR\" \"NOT\" \"NEAR\"", Fts4QuerySanitizer.sanitize("AND OR NOT NEAR"))
        val sqli = Fts4QuerySanitizer.sanitize("bayes'; DROP TABLE search_doc; --")
        assertNotNull(sqli)
        assertFalse(sqli!!.contains(";"))
        assertFalse(sqli.contains("'"))
        assertEquals("Gödel*", Fts4QuerySanitizer.sanitize("Gödel"))
    }
}
