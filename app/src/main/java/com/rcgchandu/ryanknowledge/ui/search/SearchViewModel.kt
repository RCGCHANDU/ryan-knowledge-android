package com.rcgchandu.ryanknowledge.ui.search

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.data.content.Fts4QuerySanitizer
import com.rcgchandu.ryanknowledge.data.content.SearchHitRow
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
        val sanitized = Fts4QuerySanitizer.sanitize(cur.query)
        if (sanitized == null) {
            _state.value = cur.copy(results = emptyList(), isSearching = false)
            return
        }
        searchJob = viewModelScope.launch {
            _state.value = _state.value.copy(isSearching = true)
            delay(80L)
            val hits = runCatching {
                container.contentDb.searchDao().search(
                    sanitizedQuery = sanitized,
                    entityType = cur.filterType,
                    titleLike = "%${cur.query.trim().lowercase()}%",
                    limit = 60
                )
            }.getOrDefault(emptyList())
            _state.value = _state.value.copy(results = hits, isSearching = false)
        }
    }

    companion object {
        fun factory(container: AppContainer): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    SearchViewModel(container) as T
            }
    }
}
