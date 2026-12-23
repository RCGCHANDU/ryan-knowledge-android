package com.rcgchandu.ryanknowledge.ui.today

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.data.content.LearningPathEntity
import com.rcgchandu.ryanknowledge.data.progress.ActiveTrackEntity
import com.rcgchandu.ryanknowledge.domain.habit.ConsistencyCalculator
import com.rcgchandu.ryanknowledge.domain.habit.ConsistencySnapshot
import com.rcgchandu.ryanknowledge.domain.session.SessionDeck
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.time.LocalDate

data class TodayUiState(
    val isLoading: Boolean = true,
    val seedMessage: String? = null,
    val consistency: ConsistencySnapshot? = null,
    val deck: SessionDeck? = null,
    val activeTracks: List<ActiveTrackEntity> = emptyList(),
    val activeTrackLabels: List<String> = emptyList(),
    val allPaths: List<LearningPathEntity> = emptyList(),
    val showOnboarding: Boolean = false,
    val error: String? = null
)

class TodayViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(TodayUiState())
    val state: StateFlow<TodayUiState> = _state.asStateFlow()
    private var refreshJob: Job? = null

    init {
        refresh()
    }

    fun refresh(force: Boolean = false) {
        if (!force && refreshJob?.isActive == true) return
        refreshJob?.cancel()
        refreshJob = viewModelScope.launch {
            try {
                if (container.contentDb.chapterDao().countChapters() == 0) {
                    _state.value = _state.value.copy(
                        isLoading = true,
                        seedMessage = "Preparing your offline library…"
                    )
                    container.contentSeeder.ensureSeeded()
                }
                val prefs = container.preferencesRepository.current()
                val today = LocalDate.now()
                val deck = container.sessionBuilder.buildTodayDeck(localDate = today)
                val activities = container.progressDb.dailyActivityDao().getAll()
                val mastered = container.progressDb.fsrsDao().countMastered()
                val consistency = ConsistencyCalculator.computeSnapshot(
                    activities = activities,
                    today = today,
                    weeklyTarget = prefs.weeklyRhythmTarget,
                    cardsMastered = mastered,
                    dailyFloorActions = minOf(3, prefs.dailyNewMicroCards + 1)
                )
                val tracks = container.progressDb.activeTrackDao().getAll()
                val paths = container.contentDb.catalogDao().getAllLearningPaths()
                val courses = container.contentDb.catalogDao().getAllCourses().associateBy { it.slug }
                val pathMap = paths.associateBy { it.id }
                val labels = tracks.map { t ->
                    if (t.trackType == "path") pathMap[t.trackId]?.title ?: t.trackId
                    else courses[t.trackId]?.shortTitle ?: t.trackId
                }
                _state.value = TodayUiState(
                    isLoading = false,
                    seedMessage = null,
                    consistency = consistency,
                    deck = deck,
                    activeTracks = tracks,
                    activeTrackLabels = labels,
                    allPaths = paths,
                    showOnboarding = !prefs.onboardingDone,
                    error = null
                )
            } catch (e: Exception) {
                if (e is kotlinx.coroutines.CancellationException) throw e
                _state.value = _state.value.copy(
                    isLoading = false,
                    seedMessage = null,
                    error = e.message ?: "Unable to load today's session."
                )
            }
        }
    }

    fun completeOnboarding(selectedPathId: String?) {
        _state.value = _state.value.copy(showOnboarding = false)
        viewModelScope.launch {
            val pathId = selectedPathId ?: "polymath-sequence"
            container.learningRepository.setOnlyActiveTrack(pathId, "path")
            container.preferencesRepository.setOnboardingDone(true)
            refresh(force = true)
        }
    }

    companion object {
        fun factory(container: AppContainer): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    TodayViewModel(container) as T
            }
    }
}
