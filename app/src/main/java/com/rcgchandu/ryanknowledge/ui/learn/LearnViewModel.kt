package com.rcgchandu.ryanknowledge.ui.learn

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.data.content.ChapterEntity
import com.rcgchandu.ryanknowledge.data.content.CourseEntity
import com.rcgchandu.ryanknowledge.data.content.LearningPathEntity
import com.rcgchandu.ryanknowledge.data.content.PillarEntity
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class LearnUiState(
    val pillars: List<PillarEntity> = emptyList(),
    val courses: List<CourseEntity> = emptyList(),
    val paths: List<LearningPathEntity> = emptyList(),
    val activeTrackIds: Set<String> = emptySet(),
    val selectedCourse: CourseEntity? = null,
    val courseChapters: List<ChapterEntity> = emptyList(),
    val completedChapterKeys: Set<String> = emptySet(),
    val statusNotice: String? = null
)

class LearnViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(LearnUiState())
    val state: StateFlow<LearnUiState> = _state.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            val pillars = container.contentDb.catalogDao().getAllPillars()
            val courses = container.contentDb.catalogDao().getAllCourses()
            val paths = container.contentDb.catalogDao().getAllLearningPaths()
            val activeIds = container.progressDb.activeTrackDao().getAll().map { it.trackId }.toSet()
            val completedCh = container.progressDb.progressDao().getCompletedChapterKeys().toSet()
            _state.value = _state.value.copy(
                pillars = pillars,
                courses = courses,
                paths = paths,
                activeTrackIds = activeIds,
                completedChapterKeys = completedCh
            )
        }
    }

    fun loadCourse(courseSlug: String) {
        viewModelScope.launch {
            val course = container.contentDb.catalogDao().getCourseBySlug(courseSlug)
            val chapters = container.contentDb.chapterDao().getChaptersForCourse(courseSlug)
            val completed = container.progressDb.progressDao().getCompletedChapterKeys().toSet()
            val activeIds = container.progressDb.activeTrackDao().getAll().map { it.trackId }.toSet()
            _state.value = _state.value.copy(
                selectedCourse = course,
                courseChapters = chapters,
                completedChapterKeys = completed,
                activeTrackIds = activeIds
            )
        }
    }

    fun toggleTrack(trackId: String, trackType: String) {
        viewModelScope.launch {
            val cur = container.progressDb.activeTrackDao().getAll()
            if (cur.any { it.trackId == trackId }) {
                container.learningRepository.unpinActiveTrack(trackId)
                _state.value = _state.value.copy(statusNotice = "Removed from active tracks")
            } else {
                val replaced = cur.size >= 2
                container.learningRepository.pinActiveTrack(trackId, trackType)
                _state.value = _state.value.copy(
                    statusNotice = if (replaced) "Pinned (replaced oldest track to keep daily habit tiny)" else "Pinned to Today's Session"
                )
            }
            refresh()
        }
    }

    fun clearNotice() {
        _state.value = _state.value.copy(statusNotice = null)
    }

    companion object {
        fun factory(container: AppContainer): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    LearnViewModel(container) as T
            }
    }
}
