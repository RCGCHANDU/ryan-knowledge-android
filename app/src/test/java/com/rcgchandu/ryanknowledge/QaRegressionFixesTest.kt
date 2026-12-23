package com.rcgchandu.ryanknowledge

import androidx.compose.ui.graphics.Color
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.util.UnstableApi
import androidx.test.core.app.ApplicationProvider
import com.rcgchandu.ryanknowledge.audio.TtsEngineAdapter
import com.rcgchandu.ryanknowledge.audio.TtsPlayer
import com.rcgchandu.ryanknowledge.audio.TtsUtteranceListener
import com.rcgchandu.ryanknowledge.data.content.Fts4QuerySanitizer
import com.rcgchandu.ryanknowledge.domain.reader.ChapterHtmlPreprocessor
import com.rcgchandu.ryanknowledge.domain.text.DisplayTextFormatter
import com.rcgchandu.ryanknowledge.ui.search.SearchViewModel
import com.rcgchandu.ryanknowledge.ui.search.parseHighlightedSnippet
import com.rcgchandu.ryanknowledge.webview.ReaderBridgeHelper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class QaRegressionFixesTest {

    @Test
    fun readerBridgeParsesCourseAndLabHashRoutes() {
        val chAction = ReaderBridgeHelper.parseMessage(
            """{"type":"navigate","href":"#/course/chemistry/math-survival-kit"}"""
        )
        assertEquals(
            ReaderBridgeHelper.BridgeAction.OpenChapter("chemistry", "math-survival-kit", null),
            chAction
        )

        val anchorAction = ReaderBridgeHelper.parseMessage(
            """{"type":"navigate","href":"https://appassets.androidplatform.net/reader/shell.html#/course/chemistry/ch13-chemical-kinetics?anchor=rate-laws"}"""
        )
        assertEquals(
            ReaderBridgeHelper.BridgeAction.OpenChapter("chemistry", "ch13-chemical-kinetics", "rate-laws"),
            anchorAction
        )

        val labAction = ReaderBridgeHelper.parseMessage(
            """{"type":"navigate","href":"#/labs/computation-info?lab=entropy-coin"}"""
        )
        assertEquals(
            ReaderBridgeHelper.BridgeAction.OpenLab("computation-info"),
            labAction
        )
    }

    @Test
    fun chapterHtmlPreprocessorHydratesLabsAndQuizzesWithoutSpoilers() {
        val raw = """
            <p>Try the coin experiment:</p>
            <p>&lt;!-- LAB:entropy-coin --&gt;</p>
            <p>&lt;!-- QUIZ_START --&gt;</p>
            <h3 id="q1">Q1: What is the entropy of a fair coin?</h3>
            <ul>
              <li><label class="task-item"><input type="checkbox" disabled /> 0 bits</label></li>
              <li><label class="task-item"><input type="checkbox" disabled checked /> 1 bit</label></li>
            </ul>
            <blockquote><p><strong>Hint:</strong> Think log2(2). <strong>Explanation:</strong> A fair coin has two equally likely outcomes, giving 1 bit.</p></blockquote>
            <p>&lt;!-- QUIZ_END --&gt;</p>
        """.trimIndent()

        val out = ChapterHtmlPreprocessor.preprocess(raw, "computation-info")

        assertFalse("Raw LAB comment must not remain", out.contains("LAB:entropy-coin"))
        assertFalse("Raw QUIZ_START must not remain", out.contains("QUIZ_START"))
        assertFalse("Raw QUIZ_END must not remain", out.contains("QUIZ_END"))
        assertTrue("Lab card should link to labs route", out.contains("#/labs/computation-info?lab=entropy-coin"))
        assertFalse("Pre-checked checkbox must not spoil answer", out.contains("checked"))
        assertFalse("Disabled checkbox must not remain", out.contains("disabled"))
        assertTrue("Correct option metadata preserved", out.contains("""data-correct="true""""))
        assertTrue("Hint collapsed in details", out.contains("""class="study-details rkr-quiz-hint""""))
        assertTrue("Explanation hidden until answered", out.contains("""class="rkr-quiz-feedback" hidden"""))
    }

    @Test
    fun displayTextFormatterCleansLatexSpeedsPluralsAndSlugs() {
        val samples = listOf(
            "2.6 Half-Life Intuition (t{1/2})",
            "2.8 Solubility Product (K{sp}) and the Common Ion Effect",
            "Worked Example 1: Using Z{\\text{eff}} \\approx Z - S to Predict Period 3 Trends",
            "2.2 Just How Big Is 6.022 \\times 10^{23}?",
            "Worked Example 3: Comparing Red vs. Blue Firework Photons (E = \\frac{hc}{\\lambda})",
            "Von Neumann Entropy (\$S(\\rho)\$)"
        )
        for (sample in samples) {
            val formatted = DisplayTextFormatter.formatMathText(sample)
            assertFalse("No '{' in $formatted", formatted.contains('{'))
            assertFalse("No '}' in $formatted", formatted.contains('}'))
            assertFalse("No '$' in $formatted", formatted.contains('$'))
            assertFalse("No '\\' in $formatted", formatted.contains('\\'))
        }
        assertEquals("2.2 Just How Big Is 6.022 × 10²³?", DisplayTextFormatter.formatMathText("2.2 Just How Big Is 6.022 \\times 10^{23}?"))
        assertEquals("Von Neumann Entropy (S(ρ))", DisplayTextFormatter.formatMathText("Von Neumann Entropy (\$S(\\rho)\$)"))

        assertEquals("0.8x", DisplayTextFormatter.formatPlaybackSpeed(0.8f))
        assertEquals("1.0x", DisplayTextFormatter.formatPlaybackSpeed(1.0f))
        assertEquals("1.25x", DisplayTextFormatter.formatPlaybackSpeed(1.25f))
        assertEquals("1.5x", DisplayTextFormatter.formatPlaybackSpeed(1.5f))
        assertEquals("1.75x", DisplayTextFormatter.formatPlaybackSpeed(1.75f))
        assertEquals("2.0x", DisplayTextFormatter.formatPlaybackSpeed(2.0f))

        assertEquals("0 active days", DisplayTextFormatter.pluralize(0, "active day", "active days"))
        assertEquals("1 active day", DisplayTextFormatter.pluralize(1, "active day", "active days"))
        assertEquals("3 active days", DisplayTextFormatter.pluralize(3, "active day", "active days"))

        assertEquals("Micro-card", DisplayTextFormatter.formatTargetType("micro_card"))
        assertEquals("Computation Info", DisplayTextFormatter.slugToTitle("computation-info"))
    }

    @Test
    fun searchDetectsSymbolQueriesAndRendersHighlightsWithoutRawBrackets() {
        assertTrue(Fts4QuerySanitizer.requiresLiteralMatch("C++"))
        assertTrue(Fts4QuerySanitizer.requiresLiteralMatch("C#"))
        assertTrue(Fts4QuerySanitizer.requiresLiteralMatch(".NET"))
        assertFalse(Fts4QuerySanitizer.requiresLiteralMatch("entropy"))
        assertFalse(Fts4QuerySanitizer.requiresLiteralMatch("experimental design"))

        val snippet = SearchViewModel.buildLiteralSnippet(
            "Systems programming in C++ gives deterministic memory control.",
            "C++"
        )
        assertTrue(snippet.contains(SearchViewModel.HIGHLIGHT_START))
        assertTrue(snippet.contains(SearchViewModel.HIGHLIGHT_END))

        val annotated = parseHighlightedSnippet(snippet, Color.Blue)
        assertFalse(annotated.text.contains(SearchViewModel.HIGHLIGHT_START))
        assertFalse(annotated.text.contains(SearchViewModel.HIGHLIGHT_END))
        assertFalse(annotated.text.contains("[C++]"))
        assertTrue(annotated.text.contains("C++"))
        assertTrue("Highlighted span should be attached", annotated.spanStyles.isNotEmpty())
    }

    @UnstableApi
    @Test
    fun ttsPlayerSpeedChangeOnSecondItemPreservesQueueIndex() {
        val fakeTts = object : TtsEngineAdapter {
            override fun setUtteranceListener(listener: TtsUtteranceListener) {}
            override fun isAvailable(): Boolean = true
            override fun maxSpeechInputLength(): Int = 3500
            override fun setSpeechRate(rate: Float) {}
            override fun speak(text: String, utteranceId: String): Boolean = true
            override fun stop() {}
            override fun shutdown() {}
        }
        val player = TtsPlayer(
            context = ApplicationProvider.getApplicationContext(),
            ttsAdapter = fakeTts
        )
        val items = listOf(
            MediaItem.Builder().setMediaId("item-1")
                .setMediaMetadata(MediaMetadata.Builder().setTitle("Why Logarithms Are Pure Magic").build())
                .build(),
            MediaItem.Builder().setMediaId("item-2")
                .setMediaMetadata(MediaMetadata.Builder().setTitle("Shannon Entropy").build())
                .build()
        )
        player.setMediaItems(items, 0, 0L)
        player.prepare()
        player.play()
        Shadows.shadowOf(android.os.Looper.getMainLooper()).idle()

        player.seekToNextMediaItem()
        Shadows.shadowOf(android.os.Looper.getMainLooper()).idle()
        assertEquals(1, player.currentMediaItemIndex)
        assertEquals(1, player.uiState.value.currentIndex)

        player.playbackParameters = PlaybackParameters(1.5f)
        Shadows.shadowOf(android.os.Looper.getMainLooper()).idle()
        assertEquals(1, player.currentMediaItemIndex)
        assertEquals(1, player.uiState.value.currentIndex)
        assertEquals(1.5f, player.uiState.value.speed, 0.01f)

        player.release()
    }

    @Test
    fun listenItem_toMediaItem_setsLocalConfigurationUriAndMetadata() {
        val item = com.rcgchandu.ryanknowledge.audio.ListenItem(
            id = "mc:math-ch01-0",
            title = "The Everyday Hook",
            subtitle = "Mathematics",
            isRecall = false,
            spokenText = "The Everyday Hook. Numbers are patterns."
        )
        val mediaItem = item.toMediaItem()
        org.junit.Assert.assertNotNull(
            "MediaItem must carry a localConfiguration URI so Media3 MediaSession accepts setMediaItems",
            mediaItem.localConfiguration
        )
        assertEquals("ryanknowledge://listen/mc:math-ch01-0", mediaItem.localConfiguration?.uri?.toString())
        assertEquals("The Everyday Hook. Numbers are patterns.", mediaItem.mediaMetadata.extras?.getString("spokenText"))
    }
}
