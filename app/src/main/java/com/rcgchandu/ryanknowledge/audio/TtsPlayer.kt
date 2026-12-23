package com.rcgchandu.ryanknowledge.audio

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioAttributes as PlatformAudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.common.SimpleBasePlayer
import androidx.media3.common.util.UnstableApi
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import com.rcgchandu.ryanknowledge.data.prefs.UserPreferencesRepository
import com.rcgchandu.ryanknowledge.domain.speech.UtteranceChunker
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class TtsPlaybackUiState(
    val activeTitle: String = "",
    val activeSubtitle: String = "",
    val currentIndex: Int = 0,
    val totalItems: Int = 0,
    val isPlaying: Boolean = false,
    val speed: Float = 1.0f,
    val thinkPauseEnabled: Boolean = true,
    val thinkPauseRemainingMs: Long = 0L,
    val isThinking: Boolean = false,
    val missingTtsVoice: Boolean = false,
    val errorMessage: String? = null
)

@UnstableApi
class TtsPlayer @JvmOverloads constructor(
    private val context: Context,
    looper: Looper = Looper.getMainLooper(),
    private val ttsAdapter: TtsEngineAdapter = AndroidTtsEngineAdapter(context),
    private val queueRepository: ListenQueueRepository? = null,
    private val prefsRepo: UserPreferencesRepository? = null
) : SimpleBasePlayer(looper), AudioManager.OnAudioFocusChangeListener {

    private val mainHandler = Handler(looper)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

    private val _uiState = MutableStateFlow(TtsPlaybackUiState())
    val uiState: StateFlow<TtsPlaybackUiState> = _uiState.asStateFlow()

    private var playlistItems: List<MediaItem> = emptyList()
    private var mediaItemDatas: List<MediaItemData> = emptyList()
    private var currentIndex: Int = 0
    private var currentChunkIndex: Int = 0
    private var currentChunks: List<String> = emptyList()
    private var currentPart: Part = Part.PROSE
    private var currentPlaybackState: Int = STATE_IDLE
    private var currentPlayWhenReady: Boolean = false
    private var currentSpeed: Float = 1.0f
    private var thinkPauseEnabled: Boolean = true
    private var thinkPauseMs: Long = 3000L
    private var generationId: Long = 0L
    private var thinkPauseJob: Job? = null
    private var breathJob: Job? = null
    private var noisyReceiverRegistered: Boolean = false
    private var audioFocusRequest: AudioFocusRequest? = null
    private var missingTtsError: Boolean = false

    private enum class Part { PROSE, QUESTION, ANSWER }

    private val noisyReceiver = object : BroadcastReceiver() {
        override fun onReceive(ctx: Context?, intent: Intent?) {
            if (intent?.action == AudioManager.ACTION_AUDIO_BECOMING_NOISY) {
                mainHandler.post { pausePlayback() }
            }
        }
    }

    init {
        ttsAdapter.setUtteranceListener(object : TtsUtteranceListener {
            override fun onDone(utteranceId: String) {
                mainHandler.post { handleUtteranceDone(utteranceId) }
            }

            override fun onError(utteranceId: String, errorCode: Int) {
                mainHandler.post { handleUtteranceError(utteranceId, errorCode) }
            }
        })
        prefsRepo?.let { repo ->
            scope.launch {
                val p = repo.current()
                currentSpeed = p.ttsSpeechRate.coerceIn(0.8f, 2.0f)
                thinkPauseEnabled = p.ttsThinkPauseEnabled
                thinkPauseMs = p.ttsThinkPauseMs.coerceIn(0L, 10000L)
                ttsAdapter.setSpeechRate(currentSpeed)
                publishUiState()
            }
        }
    }

    fun setThinkPause(enabled: Boolean, durationMs: Long = thinkPauseMs) {
        thinkPauseEnabled = enabled
        thinkPauseMs = durationMs.coerceIn(0L, 10000L)
        publishUiState()
    }

    fun isMissingTtsVoice(): Boolean = missingTtsError

    override fun getState(): State {
        val commands = Player.Commands.Builder()
            .addAll(
                COMMAND_PLAY_PAUSE,
                COMMAND_PREPARE,
                COMMAND_STOP,
                COMMAND_SEEK_TO_NEXT,
                COMMAND_SEEK_TO_NEXT_MEDIA_ITEM,
                COMMAND_SEEK_TO_PREVIOUS,
                COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM,
                COMMAND_SEEK_TO_MEDIA_ITEM,
                COMMAND_SET_SPEED_AND_PITCH,
                COMMAND_GET_CURRENT_MEDIA_ITEM,
                COMMAND_GET_TIMELINE,
                COMMAND_GET_METADATA,
                COMMAND_SET_MEDIA_ITEM,
                COMMAND_CHANGE_MEDIA_ITEMS,
                COMMAND_RELEASE
            )
            .build()

        val builder = State.Builder()
            .setAvailableCommands(commands)
            .setPlayWhenReady(currentPlayWhenReady, PLAY_WHEN_READY_CHANGE_REASON_USER_REQUEST)
            .setPlaybackState(currentPlaybackState)
            .setPlaybackParameters(PlaybackParameters(currentSpeed))
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(C.USAGE_MEDIA)
                    .setContentType(C.AUDIO_CONTENT_TYPE_SPEECH)
                    .build()
            )
        if (mediaItemDatas.isNotEmpty()) {
            val safeIdx = currentIndex.coerceIn(0, mediaItemDatas.lastIndex)
            builder.setPlaylist(mediaItemDatas)
            builder.setCurrentMediaItemIndex(safeIdx)
        }
        return builder.build()
    }

    override fun handleSetMediaItems(
        mediaItems: MutableList<MediaItem>,
        startIndex: Int,
        startPositionMs: Long
    ): ListenableFuture<*> {
        cancelPendingTimers()
        stopTtsAndBumpGeneration()
        playlistItems = mediaItems.toList()
        // Stable unique uid per item prevents androidx/media#2607 timeline truncation.
        mediaItemDatas = playlistItems.mapIndexed { idx, item ->
            MediaItemData.Builder("${item.mediaId}#$idx")
                .setMediaItem(item)
                .setMediaMetadata(item.mediaMetadata)
                .build()
        }
        currentIndex = if (playlistItems.isEmpty()) 0 else startIndex.coerceIn(0, playlistItems.lastIndex)
        currentChunkIndex = 0
        currentChunks = emptyList()
        missingTtsError = false
        currentPlaybackState = if (playlistItems.isEmpty()) STATE_IDLE else STATE_READY
        if (currentPlayWhenReady && playlistItems.isNotEmpty()) {
            startSpeakingCurrentItem(resetPart = true)
        }
        publishUiState()
        invalidateState()
        return Futures.immediateVoidFuture()
    }

    override fun handlePrepare(): ListenableFuture<*> {
        currentPlaybackState = if (playlistItems.isEmpty()) STATE_IDLE else STATE_READY
        publishUiState()
        invalidateState()
        return Futures.immediateVoidFuture()
    }

    override fun handleSetPlayWhenReady(playWhenReady: Boolean): ListenableFuture<*> {
        if (playWhenReady) {
            if (!ttsAdapter.isAvailable() && playlistItems.isNotEmpty()) {
                // Still attempt speak so fakes / async engines can report error or play.
                val ok = requestAudioFocus()
                if (!ok) {
                    currentPlayWhenReady = false
                    publishUiState()
                    invalidateState()
                    return Futures.immediateVoidFuture()
                }
            } else if (!requestAudioFocus()) {
                currentPlayWhenReady = false
                publishUiState()
                invalidateState()
                return Futures.immediateVoidFuture()
            }
            registerNoisyReceiver()
            currentPlayWhenReady = true
            missingTtsError = false
            if (playlistItems.isNotEmpty()) {
                currentPlaybackState = STATE_READY
                if (currentChunks.isEmpty()) {
                    startSpeakingCurrentItem(resetPart = true)
                } else {
                    speakCurrentChunk()
                }
            }
        } else {
            pausePlayback()
        }
        publishUiState()
        invalidateState()
        return Futures.immediateVoidFuture()
    }

    override fun handleSeek(
        mediaItemIndex: Int,
        positionMs: Long,
        seekCommand: Int
    ): ListenableFuture<*> {
        if (playlistItems.isEmpty()) return Futures.immediateVoidFuture()
        cancelPendingTimers()
        stopTtsAndBumpGeneration()
        val target = if (mediaItemIndex == C.INDEX_UNSET) currentIndex else mediaItemIndex.coerceIn(0, playlistItems.lastIndex)
        currentIndex = target
        currentChunkIndex = 0
        currentChunks = emptyList()
        currentPlaybackState = STATE_READY
        if (currentPlayWhenReady) {
            startSpeakingCurrentItem(resetPart = true)
        }
        publishUiState()
        invalidateState()
        return Futures.immediateVoidFuture()
    }

    override fun handleSetPlaybackParameters(playbackParameters: PlaybackParameters): ListenableFuture<*> {
        val clamped = playbackParameters.speed.coerceIn(0.8f, 2.0f)
        currentSpeed = clamped
        ttsAdapter.setSpeechRate(clamped)
        if (currentPlayWhenReady && currentChunkIndex in currentChunks.indices && thinkPauseJob?.isActive != true) {
            speakCurrentChunk()
        }
        publishUiState()
        invalidateState()
        return Futures.immediateVoidFuture()
    }

    override fun handleStop(): ListenableFuture<*> {
        cancelPendingTimers()
        stopTtsAndBumpGeneration()
        currentPlayWhenReady = false
        currentPlaybackState = STATE_IDLE
        abandonAudioFocus()
        unregisterNoisyReceiver()
        publishUiState()
        invalidateState()
        return Futures.immediateVoidFuture()
    }

    override fun handleRelease(): ListenableFuture<*> {
        cancelPendingTimers()
        stopTtsAndBumpGeneration()
        abandonAudioFocus()
        unregisterNoisyReceiver()
        ttsAdapter.shutdown()
        scope.cancel()
        return Futures.immediateVoidFuture()
    }

    override fun onAudioFocusChange(focusChange: Int) {
        mainHandler.post {
            when (focusChange) {
                AudioManager.AUDIOFOCUS_LOSS,
                AudioManager.AUDIOFOCUS_LOSS_TRANSIENT,
                AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK -> pausePlayback()
            }
        }
    }

    private fun pausePlayback() {
        cancelPendingTimers()
        stopTtsAndBumpGeneration()
        currentPlayWhenReady = false
        unregisterNoisyReceiver()
        publishUiState()
        invalidateState()
    }

    private fun startSpeakingCurrentItem(resetPart: Boolean) {
        if (currentIndex !in playlistItems.indices) return
        val item = playlistItems[currentIndex]
        val resolved = resolveContent(item)
        val maxLen = minOf((ttsAdapter.maxSpeechInputLength() - 200).coerceAtLeast(200), 3500)

        if (resolved.isRecall) {
            if (resetPart || currentPart == Part.PROSE) {
                currentPart = Part.QUESTION
                currentChunks = UtteranceChunker.chunk("Question. ${resolved.question}", maxLen)
                currentChunkIndex = 0
            }
        } else {
            currentPart = Part.PROSE
            currentChunks = UtteranceChunker.chunk(resolved.prose, maxLen)
            currentChunkIndex = 0
        }
        speakCurrentChunk()
    }

    private fun speakCurrentChunk() {
        if (!currentPlayWhenReady) return
        if (currentChunkIndex !in currentChunks.indices) {
            advanceAfterPartCompleted()
            return
        }
        val gen = ++generationId
        val uttId = "$gen:$currentIndex:${currentPart.name}:$currentChunkIndex"
        ttsAdapter.setSpeechRate(currentSpeed)
        val text = currentChunks[currentChunkIndex]
        val ok = ttsAdapter.speak(text, uttId)
        if (!ok && !ttsAdapter.isAvailable()) {
            missingTtsError = true
            _uiState.value = _uiState.value.copy(
                missingTtsVoice = true,
                errorMessage = "Text-to-Speech voice not installed."
            )
        }
        publishUiState()
    }

    private fun handleUtteranceDone(utteranceId: String) {
        val genPrefix = utteranceId.substringBefore(':').toLongOrNull()
        if (genPrefix == null || genPrefix != generationId) return // Ignore stale callbacks!
        if (!currentPlayWhenReady) return

        currentChunkIndex++
        if (currentChunkIndex < currentChunks.size) {
            speakCurrentChunk()
        } else {
            advanceAfterPartCompleted()
        }
    }

    private fun handleUtteranceError(utteranceId: String, errorCode: Int) {
        val genPrefix = utteranceId.substringBefore(':').toLongOrNull()
        if (genPrefix == null || genPrefix != generationId) return
        missingTtsError = true
        currentPlayWhenReady = false
        cancelPendingTimers()
        _uiState.value = _uiState.value.copy(
            isPlaying = false,
            missingTtsVoice = true,
            errorMessage = "TTS playback unavailable (error $errorCode)."
        )
        invalidateState()
    }

    private fun advanceAfterPartCompleted() {
        if (currentIndex !in playlistItems.indices) return
        val item = playlistItems[currentIndex]
        val resolved = resolveContent(item)
        val maxLen = minOf((ttsAdapter.maxSpeechInputLength() - 200).coerceAtLeast(200), 3500)

        if (resolved.isRecall && currentPart == Part.QUESTION) {
            if (thinkPauseEnabled && thinkPauseMs > 0L) {
                thinkPauseJob?.cancel()
                thinkPauseJob = scope.launch {
                    var remaining = thinkPauseMs
                    _uiState.value = _uiState.value.copy(isThinking = true, thinkPauseRemainingMs = remaining)
                    while (remaining > 0L) {
                        val step = minOf(250L, remaining)
                        delay(step)
                        remaining -= step
                        _uiState.value = _uiState.value.copy(isThinking = true, thinkPauseRemainingMs = remaining)
                    }
                    _uiState.value = _uiState.value.copy(isThinking = false, thinkPauseRemainingMs = 0L)
                    if (!currentPlayWhenReady) return@launch
                    currentPart = Part.ANSWER
                    currentChunks = UtteranceChunker.chunk("Answer. ${resolved.answer}", maxLen)
                    currentChunkIndex = 0
                    speakCurrentChunk()
                }
            } else {
                currentPart = Part.ANSWER
                currentChunks = UtteranceChunker.chunk("Answer. ${resolved.answer}", maxLen)
                currentChunkIndex = 0
                speakCurrentChunk()
            }
            return
        }

        // Advance to next item immediately (recall Q->A keeps its configurable 3s think pause above)
        if (currentIndex + 1 < playlistItems.size) {
            currentIndex++
            currentChunkIndex = 0
            currentChunks = emptyList()
            startSpeakingCurrentItem(resetPart = true)
            invalidateState()
        } else {
            currentPlayWhenReady = false
            currentPlaybackState = STATE_ENDED
            abandonAudioFocus()
            unregisterNoisyReceiver()
            publishUiState()
            invalidateState()
        }
    }

    private fun resolveContent(item: MediaItem): ResolvedSpeakable {
        val extras = item.mediaMetadata.extras
        val cached = queueRepository?.resolve(item.mediaId)
        if (cached != null) {
            return ResolvedSpeakable(
                isRecall = cached.isRecall,
                prose = cached.spokenText,
                question = cached.questionTts,
                answer = cached.answerTts
            )
        }
        val isRecall = extras?.getBoolean("isRecall", false) == true ||
            extras?.getBoolean("is_recall", false) == true
        val q = extras?.getString("questionTts")
            ?: extras?.getString("frontTts")
            ?: item.mediaMetadata.title?.toString().orEmpty()
        val a = extras?.getString("answerTts")
            ?: extras?.getString("backTts")
            ?: item.mediaMetadata.description?.toString().orEmpty()
        val prose = extras?.getString("spokenText")
            ?: "${item.mediaMetadata.title?.toString().orEmpty()}. ${item.mediaMetadata.description?.toString().orEmpty()}"
        return ResolvedSpeakable(isRecall, prose, q, a)
    }

    private fun cancelPendingTimers() {
        thinkPauseJob?.cancel()
        thinkPauseJob = null
        breathJob?.cancel()
        breathJob = null
        _uiState.value = _uiState.value.copy(isThinking = false, thinkPauseRemainingMs = 0L)
    }

    private fun stopTtsAndBumpGeneration() {
        generationId++
        ttsAdapter.stop()
    }

    private fun requestAudioFocus(): Boolean {
        val req = audioFocusRequest ?: AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
            .setAudioAttributes(
                PlatformAudioAttributes.Builder()
                    .setUsage(PlatformAudioAttributes.USAGE_MEDIA)
                    .setContentType(PlatformAudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
            )
            .setWillPauseWhenDucked(true)
            .setOnAudioFocusChangeListener(this, mainHandler)
            .build()
            .also { audioFocusRequest = it }
        return audioManager.requestAudioFocus(req) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
    }

    private fun abandonAudioFocus() {
        audioFocusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
    }

    private fun registerNoisyReceiver() {
        if (noisyReceiverRegistered) return
        val filter = IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY)
        runCatching {
            ContextCompat.registerReceiver(
                context,
                noisyReceiver,
                filter,
                ContextCompat.RECEIVER_NOT_EXPORTED
            )
            noisyReceiverRegistered = true
        }
    }

    private fun unregisterNoisyReceiver() {
        if (!noisyReceiverRegistered) return
        runCatching { context.unregisterReceiver(noisyReceiver) }
        noisyReceiverRegistered = false
    }

    private fun publishUiState() {
        val meta = playlistItems.getOrNull(currentIndex)?.mediaMetadata
        _uiState.value = _uiState.value.copy(
            activeTitle = meta?.title?.toString().orEmpty(),
            activeSubtitle = meta?.subtitle?.toString().orEmpty(),
            currentIndex = currentIndex,
            totalItems = playlistItems.size,
            isPlaying = currentPlayWhenReady,
            speed = currentSpeed,
            thinkPauseEnabled = thinkPauseEnabled,
            missingTtsVoice = missingTtsError,
            errorMessage = if (missingTtsError) _uiState.value.errorMessage else null
        )
    }

    private data class ResolvedSpeakable(
        val isRecall: Boolean,
        val prose: String,
        val question: String,
        val answer: String
    )
}
