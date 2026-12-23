package com.rcgchandu.ryanknowledge.ui.session

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.domain.fsrs.Fsrs5Scheduler
import com.rcgchandu.ryanknowledge.domain.fsrs.RecallRating
import com.rcgchandu.ryanknowledge.domain.session.SessionItem
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class SessionUiState(
    val isLoading: Boolean = true,
    val queue: List<SessionItem> = emptyList(),
    val currentIndex: Int = 0,
    val answerRevealed: Boolean = false,
    val completedCount: Int = 0,
    val isBookmarked: Boolean = false,
    val existingNote: String = "",
    val sessionComplete: Boolean = false,
    val floorJustMet: Boolean = false,
    val intervalPreviews: Map<RecallRating, String> = emptyMap(),
    val retryCounts: Map<String, Int> = emptyMap()
) {
    val currentItem: SessionItem? get() = queue.getOrNull(currentIndex)
}

class SessionViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(SessionUiState())
    val state: StateFlow<SessionUiState> = _state.asStateFlow()

    init {
        loadTodayDeck()
    }

    private fun loadTodayDeck() {
        viewModelScope.launch {
            val deck = container.sessionBuilder.buildTodayDeck()
            if (deck.items.isEmpty()) {
                val extra = container.sessionBuilder.buildKeepGoingBatch(count = 3)
                _state.value = SessionUiState(
                    isLoading = false,
                    queue = extra,
                    sessionComplete = extra.isEmpty()
                )
            } else {
                _state.value = SessionUiState(
                    isLoading = false,
                    queue = deck.items,
                    currentIndex = 0
                )
            }
            refreshCurrentItemMeta()
        }
    }

    private fun refreshCurrentItemMeta() {
        val item = _state.value.currentItem ?: return
        viewModelScope.launch {
            val key = bookmarkKeyFor(item)
            val bookmarked = container.progressDb.bookmarkDao().getByKey(key) != null
            val note = container.progressDb.noteDao().getByKey(key)?.body.orEmpty()
            val previews = if (item is SessionItem.RecallItem) {
                val retention = container.preferencesRepository.current().fsrsDesiredRetention.toDouble()
                Fsrs5Scheduler.previewIntervals(item.toFsrsState(), System.currentTimeMillis(), retention)
            } else {
                emptyMap()
            }
            _state.value = _state.value.copy(
                isBookmarked = bookmarked,
                existingNote = note,
                intervalPreviews = previews
            )
        }
    }

    fun revealAnswer() {
        _state.value = _state.value.copy(answerRevealed = true)
    }

    fun completeCurrentMicroCard() {
        val item = _state.value.currentItem as? SessionItem.MicroCardItem ?: return
        viewModelScope.launch {
            container.learningRepository.completeMicroCard(item.microCardId, item.courseSlug, item.chapterSlug)
            advance()
        }
    }

    fun rateCurrentRecall(rating: RecallRating) {
        val item = _state.value.currentItem as? SessionItem.RecallItem ?: return
        viewModelScope.launch {
            val outcome = container.learningRepository.recordRecallReview(item.cardId, rating)
            val curState = _state.value
            val retries = curState.retryCounts[item.cardId] ?: 0
            val shouldRequeue = outcome.requeueInSession && retries < 2
            val updatedQueue = curState.queue.toMutableList()
            val updatedRetries = curState.retryCounts.toMutableMap()
            if (shouldRequeue) {
                updatedRetries[item.cardId] = retries + 1
                val updatedEntity = item.stateEntity.copy(
                    state = outcome.updatedCard.state.name,
                    stability = outcome.updatedCard.stability,
                    difficulty = outcome.updatedCard.difficulty,
                    dueUtcMs = outcome.updatedCard.dueUtcMs,
                    lastReviewUtcMs = outcome.updatedCard.lastReviewUtcMs,
                    reps = outcome.updatedCard.reps,
                    lapses = outcome.updatedCard.lapses
                )
                updatedQueue.add(item.copy(stateEntity = updatedEntity))
            }
            _state.value = curState.copy(queue = updatedQueue, retryCounts = updatedRetries)
            advance()
        }
    }

    fun completeCurrentBridge() {
        val item = _state.value.currentItem as? SessionItem.BridgeItem ?: return
        viewModelScope.launch {
            container.learningRepository.recordBridgeExplored(item.bridgeId)
            advance()
        }
    }

    fun skipOrDismissCurrent() {
        advance()
    }

    fun keepGoing() {
        viewModelScope.launch {
            val exclude = _state.value.queue.filterIsInstance<SessionItem.MicroCardItem>().map { it.microCardId }.toSet()
            val batch = container.sessionBuilder.buildKeepGoingBatch(count = 3, excludeCardIds = exclude)
            if (batch.isNotEmpty()) {
                _state.value = _state.value.copy(
                    queue = _state.value.queue + batch,
                    currentIndex = _state.value.currentIndex + if (_state.value.sessionComplete) 0 else 1,
                    sessionComplete = false,
                    answerRevealed = false
                )
                refreshCurrentItemMeta()
            }
        }
    }

    fun toggleBookmark() {
        val item = _state.value.currentItem ?: return
        viewModelScope.launch {
            val key = bookmarkKeyFor(item)
            val (type, targetId, chSlug) = bookmarkTargetFor(item)
            val nowBookmarked = container.learningRepository.toggleBookmark(
                targetKey = key,
                targetType = type,
                targetId = targetId,
                courseSlug = item.courseSlug,
                chapterSlug = chSlug,
                titleSnapshot = item.title
            )
            _state.value = _state.value.copy(isBookmarked = nowBookmarked)
        }
    }

    fun saveNote(body: String) {
        val item = _state.value.currentItem ?: return
        viewModelScope.launch {
            val key = bookmarkKeyFor(item)
            val (type, targetId, chSlug) = bookmarkTargetFor(item)
            container.learningRepository.saveNote(
                targetKey = key,
                targetType = type,
                targetId = targetId,
                courseSlug = item.courseSlug,
                chapterSlug = chSlug,
                titleSnapshot = item.title,
                body = body
            )
            _state.value = _state.value.copy(existingNote = body.trim())
        }
    }

    private fun advance() {
        val cur = _state.value
        val nextIdx = cur.currentIndex + 1
        if (nextIdx >= cur.queue.size) {
            _state.value = cur.copy(
                completedCount = cur.completedCount + 1,
                sessionComplete = true,
                answerRevealed = false
            )
        } else {
            _state.value = cur.copy(
                currentIndex = nextIdx,
                completedCount = cur.completedCount + 1,
                answerRevealed = false
            )
            refreshCurrentItemMeta()
        }
    }

    private fun bookmarkKeyFor(item: SessionItem): String = when (item) {
        is SessionItem.MicroCardItem -> "micro_card:${item.microCardId}"
        is SessionItem.RecallItem -> "recall:${item.cardId}"
        is SessionItem.BridgeItem -> "bridge:${item.bridgeId}"
        is SessionItem.LabBonusItem -> "lab:${item.courseSlug}"
    }

    private fun bookmarkTargetFor(item: SessionItem): Triple<String, String, String?> = when (item) {
        is SessionItem.MicroCardItem -> Triple("micro_card", item.microCardId, item.chapterSlug)
        is SessionItem.RecallItem -> Triple("recall", item.cardId, null)
        is SessionItem.BridgeItem -> Triple("bridge", item.bridgeId, null)
        is SessionItem.LabBonusItem -> Triple("lab", item.courseSlug, item.chapterSlug)
    }

    companion object {
        fun factory(container: AppContainer): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    SessionViewModel(container) as T
            }
    }
}
