package com.rcgchandu.ryanknowledge.ui.bridges

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.rcgchandu.ryanknowledge.AppContainer
import com.rcgchandu.ryanknowledge.data.content.BridgeLinkDto
import com.rcgchandu.ryanknowledge.data.content.ConceptBridgeEntity
import com.rcgchandu.ryanknowledge.data.content.GlossaryEntryDto
import com.rcgchandu.ryanknowledge.data.content.PillarEntity
import com.rcgchandu.ryanknowledge.domain.text.DisplayTextFormatter
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json

data class BridgeCardModel(
    val id: String,
    val title: String,
    val summary: String,
    val links: List<BridgeLinkDto>,
    val pillars: List<String>,
    val explored: Boolean
)

data class GlossaryEntryModel(
    val courseSlug: String,
    val courseTitle: String,
    val definition: String,
    val introducedChapterSlug: String?
)

data class GlossaryBridgeModel(
    val id: String,
    val term: String,
    val courseTitles: List<String>,
    val entries: List<GlossaryEntryModel>
)

data class BridgesUiState(
    val pillars: List<PillarEntity> = emptyList(),
    val selectedPillarId: String? = null,
    val bridges: List<BridgeCardModel> = emptyList(),
    val glossaryBridges: List<GlossaryBridgeModel> = emptyList()
)

class BridgesViewModel(private val container: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(BridgesUiState())
    val state: StateFlow<BridgesUiState> = _state.asStateFlow()
    private val json = Json { ignoreUnknownKeys = true }

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            val pillars = container.contentDb.catalogDao().getAllPillars()
            val courseTitleBySlug = container.contentDb.catalogDao().getAllCourses()
                .associate { it.slug to it.shortTitle }
            val selected = _state.value.selectedPillarId
            val rawBridges: List<ConceptBridgeEntity> = if (selected == null) {
                container.contentDb.bridgeDao().getAll()
            } else {
                container.contentDb.bridgeDao().getByPillar(selected)
            }
            val explored = container.progressDb.bridgeExplorationDao().getAll().map { it.bridgeId }.toSet()
            val models = rawBridges.map { b ->
                val links = runCatching { json.decodeFromString<List<BridgeLinkDto>>(b.linksJson) }.getOrDefault(emptyList())
                val brPillars = runCatching { json.decodeFromString<List<String>>(b.pillarsJson) }.getOrDefault(emptyList())
                BridgeCardModel(b.id, b.title, b.summary, links, brPillars, b.id in explored)
            }
            val glossary = container.contentDb.glossaryDao().getBridgeTerms()
                .filter { selected == null || it.pillarsJson.contains("\"$selected\"") }
                .map { entity ->
                    val rawEntries = runCatching {
                        json.decodeFromString<List<GlossaryEntryDto>>(entity.entriesJson)
                    }.getOrDefault(emptyList())
                    val entryModels = rawEntries.map { e ->
                        val title = e.courseTitle.ifBlank {
                            courseTitleBySlug[e.courseSlug] ?: DisplayTextFormatter.slugToTitle(e.courseSlug)
                        }
                        GlossaryEntryModel(
                            courseSlug = e.courseSlug,
                            courseTitle = title,
                            definition = DisplayTextFormatter.formatMathText(e.definition),
                            introducedChapterSlug = e.introducedChapterSlug?.takeIf { it.isNotBlank() }
                        )
                    }
                    val titles = entryModels.map { it.courseTitle }.distinct().ifEmpty {
                        runCatching { json.decodeFromString<List<String>>(entity.coursesJson) }
                            .getOrDefault(emptyList())
                            .map { slug -> courseTitleBySlug[slug] ?: DisplayTextFormatter.slugToTitle(slug) }
                            .distinct()
                    }
                    GlossaryBridgeModel(
                        id = entity.id,
                        term = DisplayTextFormatter.formatMathText(entity.term),
                        courseTitles = titles,
                        entries = entryModels
                    )
                }
            _state.value = BridgesUiState(
                pillars = pillars,
                selectedPillarId = selected,
                bridges = models,
                glossaryBridges = glossary
            )
        }
    }

    fun selectPillar(pillarId: String?) {
        _state.value = _state.value.copy(selectedPillarId = pillarId)
        refresh()
    }

    fun markExplored(bridgeId: String) {
        viewModelScope.launch {
            container.learningRepository.recordBridgeExplored(bridgeId)
            refresh()
        }
    }

    companion object {
        fun factory(container: AppContainer): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T =
                    BridgesViewModel(container) as T
            }
    }
}
