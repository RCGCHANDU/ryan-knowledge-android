package com.rcgchandu.ryanknowledge.ui.search

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.data.content.Fts4QuerySanitizer
import com.rcgchandu.ryanknowledge.data.content.SearchHitRow
import com.rcgchandu.ryanknowledge.domain.text.DisplayTextFormatter
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class SearchUiState(
    val query: String = "",
    val filterType: String? = null,
    val results: List<SearchHitRow> = emptyList(),
    val isSearching: Boolean = false
)

class SearchViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(SearchUiState())
    val state: StateFlow<SearchUiState> = _state.asStateFlow()
    private var searchJob: Job? = null

    fun onQueryChange(raw: String) {
        _state.value = _state.value.copy(query = raw)
        triggerSearch()
    }

    fun onFilterChange(entityType: String?) {
        _state.value = _state.value.copy(filterType = entityType)
        triggerSearch()
    }

    private fun triggerSearch() {
        searchJob?.cancel()
        val cur = _state.value
        val trimmed = cur.query.trim()
        val useLiteral = Fts4QuerySanitizer.requiresLiteralMatch(trimmed)
        val sanitized = Fts4QuerySanitizer.sanitize(trimmed)
        if (!useLiteral && sanitized == null) {
            _state.value = cur.copy(results = emptyList(), isSearching = false)
            return
        }
        searchJob = viewModelScope.launch {
            _state.value = _state.value.copy(isSearching = true)
            delay(80L)
            val rawHits = runCatching {
                if (useLiteral) {
                    val likePattern = Fts4QuerySanitizer.literalLikePattern(trimmed)
                    container.contentDb.searchDao().searchLiteral(
                        rawLike = likePattern,
                        entityType = cur.filterType,
                        limit = 60
                    ).map { row ->
                        row.copy(matchedSnippet = buildLiteralSnippet(row.matchedSnippet, trimmed))
                    }
                } else {
                    container.contentDb.searchDao().search(
                        sanitizedQuery = sanitized!!,
                        entityType = cur.filterType,
                        titleLike = "%${trimmed.lowercase()}%",
                        limit = 60
                    )
                }
            }.getOrDefault(emptyList())

            val formattedHits = rawHits.map { hit ->
                hit.copy(
                    title = DisplayTextFormatter.formatMathText(hit.title),
                    matchedSnippet = DisplayTextFormatter.formatMathText(hit.matchedSnippet)
                )
            }
            _state.value = _state.value.copy(results = formattedHits, isSearching = false)
        }
    }

    companion object {
        const val HIGHLIGHT_START = '\u0001'
        const val HIGHLIGHT_END = '\u0002'

        internal fun buildLiteralSnippet(bodyText: String, query: String): String {
            if (bodyText.isBlank() || query.isBlank()) return ""
            val idx = bodyText.indexOf(query, ignoreCase = true)
            if (idx < 0) return bodyText.take(140).trim()
            val start = (idx - 50).coerceAtLeast(0)
            val end = (idx + query.length + 70).coerceAtMost(bodyText.length)
            val prefix = if (start > 0) "…" else ""
            val suffix = if (end < bodyText.length) "…" else ""
            val before = bodyText.substring(start, idx)
            val matched = bodyText.substring(idx, idx + query.length)
            val after = bodyText.substring(idx + query.length, end)
            return "$prefix$before$HIGHLIGHT_START$matched$HIGHLIGHT_END$after$suffix"
                .replace('\n', ' ')
                .trim()
        }

        fun factory(container: AppContainer): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    SearchViewModel(container) as T
            }
    }
}
