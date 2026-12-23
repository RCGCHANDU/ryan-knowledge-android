package com.rcgchandu.ryanknowledge.ui.learn

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.data.content.ChapterEntity
import com.rcgchandu.ryanknowledge.data.content.CourseEntity
import com.rcgchandu.ryanknowledge.data.content.LearningPathEntity
import com.rcgchandu.ryanknowledge.data.content.LearningPathMilestoneDto
import com.rcgchandu.ryanknowledge.data.content.PillarEntity
import com.rcgchandu.ryanknowledge.domain.text.DisplayTextFormatter
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json

data class PathMilestoneModel(
    val index: Int,
    val courseSlug: String,
    val courseTitle: String,
    val chapterSlug: String?,
    val chapterTitle: String?,
    val note: String,
    val isCompleted: Boolean
)

data class LearnUiState(
    val pillars: List<PillarEntity> = emptyList(),
    val courses: List<CourseEntity> = emptyList(),
    val paths: List<LearningPathEntity> = emptyList(),
    val activeTrackIds: Set<String> = emptySet(),
    val selectedCourse: CourseEntity? = null,
    val courseChapters: List<ChapterEntity> = emptyList(),
    val selectedPath: LearningPathEntity? = null,
    val pathMilestones: List<PathMilestoneModel> = emptyList(),
    val completedChapterKeys: Set<String> = emptySet(),
    val statusNotice: String? = null
)

class LearnViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(LearnUiState())
    val state: StateFlow<LearnUiState> = _state.asStateFlow()
    private val json = Json { ignoreUnknownKeys = true }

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

    fun loadPath(pathId: String) {
        viewModelScope.launch {
            val paths = container.contentDb.catalogDao().getAllLearningPaths()
            val path = paths.firstOrNull { it.id == pathId }
            val courses = container.contentDb.catalogDao().getAllCourses().associateBy { it.slug }
            val completed = container.progressDb.progressDao().getCompletedChapterKeys().toSet()
            val activeIds = container.progressDb.activeTrackDao().getAll().map { it.trackId }.toSet()
            val rawMilestones = path?.milestonesJson?.let {
                runCatching { json.decodeFromString<List<LearningPathMilestoneDto>>(it) }.getOrDefault(emptyList())
            }.orEmpty()

            val resolvedMilestones = rawMilestones.mapIndexed { idx, m ->
                val courseTitle = courses[m.course]?.shortTitle ?: DisplayTextFormatter.slugToTitle(m.course)
                val chapterSlug = m.chapter?.takeIf { it.isNotBlank() }
                val chapterEntity = if (chapterSlug != null) {
                    container.contentDb.chapterDao().getChapter(m.course, chapterSlug)
                } else {
                    null
                }
                val isCompleted = chapterSlug != null && "${m.course}/$chapterSlug" in completed
                PathMilestoneModel(
                    index = idx + 1,
                    courseSlug = m.course,
                    courseTitle = courseTitle,
                    chapterSlug = chapterSlug,
                    chapterTitle = chapterEntity?.title,
                    note = m.note,
                    isCompleted = isCompleted
                )
            }

            _state.value = _state.value.copy(
                selectedPath = path,
                pathMilestones = resolvedMilestones,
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
