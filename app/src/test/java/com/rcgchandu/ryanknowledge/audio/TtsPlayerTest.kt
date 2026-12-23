package com.rcgchandu.ryanknowledge.audio

import android.content.Context
import android.media.AudioManager
import android.os.Bundle
import android.os.Looper
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.util.UnstableApi
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowLooper
import java.util.concurrent.TimeUnit

@UnstableApi
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class TtsPlayerTest {

    private class FakeAdapter(var available: Boolean = true) : TtsEngineAdapter {
        var listener: TtsUtteranceListener? = null
        val spoken = mutableListOf<Pair<String, String>>()
        var lastRate = 1.0f
        var stopCount = 0

        override fun isAvailable(): Boolean = available
        override fun maxSpeechInputLength(): Int = 4000
        override fun setUtteranceListener(listener: TtsUtteranceListener) {
            this.listener = listener
        }
        override fun setSpeechRate(rate: Float) {
            lastRate = rate
        }
        override fun speak(text: String, utteranceId: String): Boolean {
            spoken.add(text to utteranceId)
            if (!available) listener?.onError(utteranceId, -1)
            return available
        }
        override fun stop() {
            stopCount++
        }
        override fun shutdown() {}
    }

    @Test
    fun playlistTimelineClampsSpeedAndCancelsThinkPauseOnPause() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        val am = ctx.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        Shadows.shadowOf(am).setNextFocusRequestResponse(AudioManager.AUDIOFOCUS_REQUEST_GRANTED)
        val adapter = FakeAdapter()
        val player = TtsPlayer(ctx, Looper.getMainLooper(), adapter)

        val recall = MediaItem.Builder()
            .setMediaId("r1")
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle("Entropy?")
                    .setExtras(Bundle().apply {
                        putBoolean("isRecall", true)
                        putString("questionTts", "What is entropy?")
                        putString("answerTts", "Average surprise.")
                    })
                    .build()
            )
            .build()
        val card2 = MediaItem.Builder()
            .setMediaId("m2")
            .setMediaMetadata(MediaMetadata.Builder().setTitle("Next Card").build())
            .build()

        player.setMediaItems(listOf(recall, card2))
        player.prepare()
        ShadowLooper.idleMainLooper()
        assertEquals(2, player.mediaItemCount)

        player.playbackParameters = PlaybackParameters(3.5f)
        ShadowLooper.idleMainLooper()
        assertEquals(2.0f, adapter.lastRate, 0.01f)

        player.playWhenReady = true
        ShadowLooper.idleMainLooper()
        assertTrue(adapter.spoken.isNotEmpty())
        val firstUttId = adapter.spoken.first().second
        assertTrue(adapter.spoken.first().first.contains("What is entropy?"))

        // Stale utterance callback must be ignored
        adapter.listener?.onDone("0:0:QUESTION:0")
        ShadowLooper.idleMainLooper()
        assertEquals(1, adapter.spoken.size)

        // Complete question -> enters 3s think pause -> pause immediately cancels answer!
        adapter.listener?.onDone(firstUttId)
        ShadowLooper.idleMainLooper()
        assertTrue(player.uiState.value.isThinking)

        player.playWhenReady = false
        ShadowLooper.idleMainLooper()
        ShadowLooper.idleMainLooper(5, TimeUnit.SECONDS)
        assertFalse(player.uiState.value.isThinking)
        assertEquals(1, adapter.spoken.size) // Answer was NOT spoken after pause!

        // Audio focus loss pauses safely
        player.playWhenReady = true
        ShadowLooper.idleMainLooper()
        player.onAudioFocusChange(AudioManager.AUDIOFOCUS_LOSS_TRANSIENT)
        ShadowLooper.idleMainLooper()
        assertFalse(player.playWhenReady)

        player.release()
    }
}
