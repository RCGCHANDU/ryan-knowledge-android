package com.rcgchandu.ryanknowledge.audio

import android.content.ComponentName
import android.content.Context
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import androidx.core.content.ContextCompat
import com.rcgchandu.ryanknowledge.data.prefs.UserPreferencesRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class ListenUiState(
    val connected: Boolean = false,
    val isVisible: Boolean = false,
    val isPlaying: Boolean = false,
    val activeTitle: String = "",
    val activeSubtitle: String = "",
    val currentIndex: Int = 0,
    val totalItems: Int = 0,
    val speed: Float = 1.0f,
    val thinkPauseEnabled: Boolean = true,
    val thinkPauseSec: Int = 3,
    val missingTtsVoice: Boolean = false,
    val errorMessage: String? = null
)

class ListenController(
    private val context: Context,
    private val queueRepository: ListenQueueRepository,
    private val prefsRepo: UserPreferencesRepository
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val _state = MutableStateFlow(ListenUiState())
    val state: StateFlow<ListenUiState> = _state.asStateFlow()

    private var controller: MediaController? = null
    private var pendingItems: List<MediaItem>? = null

    private fun ensureConnected(onReady: (MediaController) -> Unit) {
        val existing = controller
        if (existing != null) {
            onReady(existing)
            return
        }
        val token = SessionToken(context, ComponentName(context, ListenPlaybackService::class.java))
        val future = MediaController.Builder(context, token).buildAsync()
        future.addListener(
            {
                runCatching { future.get() }.onSuccess { mc ->
                    controller = mc
                    mc.addListener(playerListener)
                    _state.value = _state.value.copy(connected = true)
                    val queued = pendingItems
                    pendingItems = null
                    if (queued != null) {
                        mc.setMediaItems(queued, 0, 0L)
                        mc.prepare()
                        mc.play()
                    }
                    syncFromController(mc)
                    onReady(mc)
                }
            },
            ContextCompat.getMainExecutor(context)
        )
    }

    private val playerListener = object : Player.Listener {
        override fun onEvents(player: Player, events: Player.Events) {
            controller?.let { syncFromController(it) }
        }
    }

    fun startTodayDeck() {
        scope.launch {
            val prefs = prefsRepo.current()
            val queue = queueRepository.buildTodayQueue()
            if (queue.isEmpty()) {
                _state.value = _state.value.copy(errorMessage = "No items ready to listen yet.")
                return@launch
            }
            val items = queue.map { it.toMediaItem() }
            _state.value = _state.value.copy(
                isVisible = true,
                activeTitle = queue.first().title,
                activeSubtitle = queue.first().subtitle,
                totalItems = queue.size,
                speed = prefs.ttsSpeechRate,
                thinkPauseEnabled = prefs.ttsThinkPauseEnabled,
                thinkPauseSec = (prefs.ttsThinkPauseMs / 1000L).toInt().coerceAtLeast(0),
                errorMessage = null
            )
            playItems(items, prefs.ttsSpeechRate)
        }
    }

    fun startChapter(courseSlug: String, chapterSlug: String) {
        scope.launch {
            val prefs = prefsRepo.current()
            val queue = queueRepository.buildChapterQueue(courseSlug, chapterSlug)
            if (queue.isEmpty()) return@launch
            val items = queue.map { it.toMediaItem() }
            _state.value = _state.value.copy(
                isVisible = true,
                activeTitle = queue.first().title,
                activeSubtitle = queue.first().subtitle,
                totalItems = queue.size,
                speed = prefs.ttsSpeechRate,
                thinkPauseEnabled = prefs.ttsThinkPauseEnabled,
                thinkPauseSec = (prefs.ttsThinkPauseMs / 1000L).toInt().coerceAtLeast(0),
                errorMessage = null
            )
            playItems(items, prefs.ttsSpeechRate)
        }
    }

    private fun playItems(items: List<MediaItem>, speed: Float) {
        val mc = controller
        if (mc == null) {
            pendingItems = items
            ensureConnected { connected ->
                connected.playbackParameters = PlaybackParameters(speed.coerceIn(0.8f, 2.0f))
            }
        } else {
            mc.setMediaItems(items, 0, 0L)
            mc.playbackParameters = PlaybackParameters(speed.coerceIn(0.8f, 2.0f))
            mc.prepare()
            mc.play()
        }
    }

    fun togglePlayPause() {
        val mc = controller ?: return
        if (mc.isPlaying || mc.playWhenReady) mc.pause() else mc.play()
    }

    fun seekNext() {
        controller?.seekToNextMediaItem()
    }

    fun seekPrevious() {
        controller?.seekToPreviousMediaItem()
    }

    fun setSpeed(speed: Float) {
        val clamped = speed.coerceIn(0.8f, 2.0f)
        controller?.playbackParameters = PlaybackParameters(clamped)
        _state.value = _state.value.copy(speed = clamped)
        scope.launch { prefsRepo.setTtsSpeechRate(clamped) }
    }

    fun setThinkPauseEnabled(enabled: Boolean) {
        _state.value = _state.value.copy(thinkPauseEnabled = enabled)
        scope.launch { prefsRepo.setTtsThinkPauseEnabled(enabled) }
    }

    fun stopAndDismiss() {
        controller?.stop()
        _state.value = _state.value.copy(isPlaying = false, isVisible = false)
    }

    private fun syncFromController(mc: MediaController) {
        val item = mc.currentMediaItem
        _state.value = _state.value.copy(
            isPlaying = mc.playWhenReady && mc.playbackState != Player.STATE_ENDED,
            activeTitle = item?.mediaMetadata?.title?.toString() ?: _state.value.activeTitle,
            activeSubtitle = item?.mediaMetadata?.subtitle?.toString() ?: _state.value.activeSubtitle,
            currentIndex = mc.currentMediaItemIndex.coerceAtLeast(0),
            totalItems = mc.mediaItemCount,
            speed = mc.playbackParameters.speed,
            isVisible = _state.value.isVisible || mc.mediaItemCount > 0 && mc.playWhenReady
        )
    }
}
