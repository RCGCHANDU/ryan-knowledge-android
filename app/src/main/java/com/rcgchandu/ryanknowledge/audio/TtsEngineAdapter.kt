package com.rcgchandu.ryanknowledge.audio

import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale

interface TtsUtteranceListener {
    fun onDone(utteranceId: String)
    fun onError(utteranceId: String, errorCode: Int = -1)
}

interface TtsEngineAdapter {
    fun isAvailable(): Boolean
    fun maxSpeechInputLength(): Int
    fun setUtteranceListener(listener: TtsUtteranceListener)
    fun setSpeechRate(rate: Float)
    fun speak(text: String, utteranceId: String): Boolean
    fun stop()
    fun shutdown()
}

class AndroidTtsEngineAdapter(context: Context) : TtsEngineAdapter {
    private val appContext = context.applicationContext
    private var tts: TextToSpeech? = null
    private var ready: Boolean = false
    private var initFinished: Boolean = false
    private var listener: TtsUtteranceListener? = null
    private var pendingSpeak: Pair<String, String>? = null
    private var desiredRate: Float = 1.0f

    init {
        try {
            tts = TextToSpeech(appContext) { status ->
                initFinished = true
                if (status == TextToSpeech.SUCCESS) {
                    val engine = tts ?: return@TextToSpeech
                    val langRes = engine.setLanguage(Locale.US)
                    ready = langRes != TextToSpeech.LANG_MISSING_DATA &&
                        langRes != TextToSpeech.LANG_NOT_SUPPORTED
                    engine.setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                            .build()
                    )
                    engine.setSpeechRate(desiredRate)
                    engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                        override fun onStart(utteranceId: String?) {}
                        override fun onDone(utteranceId: String?) {
                            utteranceId?.let { listener?.onDone(it) }
                        }
                        @Deprecated("Deprecated in Java")
                        override fun onError(utteranceId: String?) {
                            utteranceId?.let { listener?.onError(it, -1) }
                        }
                        override fun onError(utteranceId: String?, errorCode: Int) {
                            utteranceId?.let { listener?.onError(it, errorCode) }
                        }
                    })
                    val queued = pendingSpeak
                    pendingSpeak = null
                    if (ready && queued != null) {
                        speak(queued.first, queued.second)
                    } else if (!ready && queued != null) {
                        listener?.onError(queued.second, TextToSpeech.LANG_MISSING_DATA)
                    }
                } else {
                    ready = false
                    val queued = pendingSpeak
                    pendingSpeak = null
                    if (queued != null) {
                        listener?.onError(queued.second, status)
                    }
                }
            }
        } catch (_: Exception) {
            initFinished = true
            ready = false
        }
    }

    override fun isAvailable(): Boolean = ready

    override fun maxSpeechInputLength(): Int =
        runCatching { TextToSpeech.getMaxSpeechInputLength() }.getOrDefault(4000)

    override fun setUtteranceListener(listener: TtsUtteranceListener) {
        this.listener = listener
    }

    override fun setSpeechRate(rate: Float) {
        desiredRate = rate.coerceIn(0.8f, 2.0f)
        runCatching { tts?.setSpeechRate(desiredRate) }
    }

    override fun speak(text: String, utteranceId: String): Boolean {
        val engine = tts ?: return false
        if (!ready) {
            if (!initFinished) {
                pendingSpeak = text to utteranceId
                return true
            }
            return false
        }
        val res = engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId)
        return res == TextToSpeech.SUCCESS
    }

    override fun stop() {
        pendingSpeak = null
        runCatching { tts?.stop() }
    }

    override fun shutdown() {
        pendingSpeak = null
        ready = false
        initFinished = false
        runCatching { tts?.shutdown() }
        tts = null
    }

    companion object {
        fun installVoiceIntent(): Intent =
            Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
}
