package com.rcgchandu.ryanknowledge.ui.saved

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.data.progress.BookmarkEntity
import com.rcgchandu.ryanknowledge.data.progress.UserNoteEntity
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class SavedUiState(
    val bookmarks: List<BookmarkEntity> = emptyList(),
    val notes: List<UserNoteEntity> = emptyList(),
    val courseTitleBySlug: Map<String, String> = emptyMap()
)

class SavedViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(SavedUiState())
    val state: StateFlow<SavedUiState> = _state.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            val bookmarks = container.progressDb.bookmarkDao().getAll()
            val notes = container.progressDb.noteDao().getAll()
            val courseTitles = container.contentDb.catalogDao().getAllCourses()
                .associate { it.slug to it.shortTitle }
            _state.value = SavedUiState(
                bookmarks = bookmarks,
                notes = notes,
                courseTitleBySlug = courseTitles
            )
        }
    }

    fun deleteBookmark(targetKey: String) {
        viewModelScope.launch {
            container.progressDb.bookmarkDao().deleteByKey(targetKey)
            refresh()
        }
    }

    fun updateNote(note: UserNoteEntity, newBody: String) {
        viewModelScope.launch {
            container.learningRepository.saveNote(
                targetKey = note.targetKey,
                targetType = note.targetType,
                targetId = note.targetId,
                courseSlug = note.courseSlug,
                chapterSlug = note.chapterSlug,
                titleSnapshot = note.titleSnapshot,
                body = newBody
            )
            refresh()
        }
    }

    companion object {
        fun factory(container: AppContainer): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    SavedViewModel(container) as T
            }
    }
}
