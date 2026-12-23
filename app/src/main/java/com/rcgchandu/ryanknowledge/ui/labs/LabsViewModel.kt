package com.rcgchandu.ryanknowledge.ui.labs

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.data.content.CourseEntity
import com.rcgchandu.ryanknowledge.data.progress.LabProgressEntity
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class LabsCatalogUiState(
    val courses: List<CourseEntity> = emptyList(),
    val progressByCourse: Map<String, LabProgressEntity> = emptyMap()
)

class LabsViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(LabsCatalogUiState())
    val state: StateFlow<LabsCatalogUiState> = _state.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            val courses = container.contentDb.catalogDao().getAllCourses()
            val progress = container.progressDb.labProgressDao().getAll().associateBy { it.courseSlug }
            _state.value = LabsCatalogUiState(courses = courses, progressByCourse = progress)
        }
    }

    fun recordLabVisit(courseSlug: String, activeSec: Int) {
        viewModelScope.launch {
            container.learningRepository.recordLabVisit(courseSlug, activeSec)
            refresh()
        }
    }

    companion object {
        fun factory(container: AppContainer): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    LabsViewModel(container) as T
            }
    }
}
