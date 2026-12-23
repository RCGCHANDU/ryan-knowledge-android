package com.rcgchandu.ryanknowledge.ui.reader

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.data.content.ChapterEntity
import com.rcgchandu.ryanknowledge.data.content.MicroCardEntity
import com.rcgchandu.ryanknowledge.data.content.TocItemDto
import com.rcgchandu.ryanknowledge.domain.reader.ChapterHtmlPreprocessor
import com.rcgchandu.ryanknowledge.domain.text.DisplayTextFormatter
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json

data class ChapterReaderUiState(
    val isLoading: Boolean = true,
    val chapter: ChapterEntity? = null,
    val courseTitle: String = "",
    val composedHtml: String = "",
    val toc: List<TocItemDto> = emptyList(),
    val isCompleted: Boolean = false,
    val isBookmarked: Boolean = false,
    val noteBody: String = ""
)

class ChapterReaderViewModel(
    private val container: AppContainer,
    private val courseSlug: String,
    private val chapterSlug: String
) : ViewModel() {
    private val _state = MutableStateFlow(ChapterReaderUiState())
    val state: StateFlow<ChapterReaderUiState> = _state.asStateFlow()
    private val json = Json { ignoreUnknownKeys = true }

    init {
        load()
    }

    private fun load() {
        viewModelScope.launch {
            val course = container.contentDb.catalogDao().getCourseBySlug(courseSlug)
            val chapter = container.contentDb.chapterDao().getChapter(courseSlug, chapterSlug)
            val cards: List<MicroCardEntity> = container.contentDb.microCardDao().getCardsForChapter(courseSlug, chapterSlug)
            val rawHtml = buildString {
                if (chapter != null) {
                    append("<h1>").append(escapeHtml(chapter.title)).append("</h1>\n")
                }
                cards.forEach { card ->
                    append(card.html).append("\n")
                }
            }
            val html = ChapterHtmlPreprocessor.preprocess(rawHtml, courseSlug)
            val toc = chapter?.tocJson?.let {
                runCatching { json.decodeFromString<List<TocItemDto>>(it) }.getOrDefault(emptyList())
            }.orEmpty().map { item ->
                item.copy(text = DisplayTextFormatter.formatMathText(item.text))
            }
            val chKey = "$courseSlug/$chapterSlug"
            val progress = container.progressDb.progressDao().getChapterProgress(chKey)
            val bookmarked = container.progressDb.bookmarkDao().getByKey("chapter:$chKey") != null
            val note = container.progressDb.noteDao().getByKey("chapter:$chKey")?.body.orEmpty()
            _state.value = ChapterReaderUiState(
                isLoading = false,
                chapter = chapter,
                courseTitle = course?.shortTitle ?: courseSlug,
                composedHtml = html,
                toc = toc,
                isCompleted = progress?.completedAtUtcMs != null,
                isBookmarked = bookmarked,
                noteBody = note
            )
        }
    }

    fun markChapterRead() {
        viewModelScope.launch {
            container.learningRepository.completeChapter(courseSlug, chapterSlug)
            _state.value = _state.value.copy(isCompleted = true)
        }
    }

    fun toggleBookmark() {
        val ch = _state.value.chapter ?: return
        viewModelScope.launch {
            val key = "chapter:$courseSlug/$chapterSlug"
            val bookmarked = container.learningRepository.toggleBookmark(
                targetKey = key,
                targetType = "chapter",
                targetId = "$courseSlug/$chapterSlug",
                courseSlug = courseSlug,
                chapterSlug = chapterSlug,
                titleSnapshot = ch.title
            )
            _state.value = _state.value.copy(isBookmarked = bookmarked)
        }
    }

    fun saveNote(body: String) {
        val ch = _state.value.chapter ?: return
        viewModelScope.launch {
            val key = "chapter:$courseSlug/$chapterSlug"
            container.learningRepository.saveNote(
                targetKey = key,
                targetType = "chapter",
                targetId = "$courseSlug/$chapterSlug",
                courseSlug = courseSlug,
                chapterSlug = chapterSlug,
                titleSnapshot = ch.title,
                body = body
            )
            _state.value = _state.value.copy(noteBody = body.trim())
        }
    }

    private fun escapeHtml(text: String): String =
        text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

    companion object {
        fun factory(
            container: AppContainer,
            courseSlug: String,
            chapterSlug: String
        ): ViewModelProvider.Factory = object : ViewModelProvider.Factory {
            @Suppress("UNCHECKED_CAST")
            override fun <T : ViewModel> create(modelClass: Class<T>): T =
                ChapterReaderViewModel(container, courseSlug, chapterSlug) as T
        }
    }
}
