package com.rcgchandu.ryanknowledge.data.content

import kotlinx.serialization.Serializable

@Serializable
data class MobileManifestDto(
    val schemaVersion: Int,
    val repoVersion: String = "",
    val contentHash: String,
    val stats: ManifestStatsDto = ManifestStatsDto(),
    val files: Map<String, ManifestFileEntryDto> = emptyMap()
)

@Serializable
data class ManifestStatsDto(
    val pillars: Int = 0,
    val courses: Int = 0,
    val chapters: Int = 0,
    val microCards: Int = 0,
    val flashcards: Int = 0,
    val glossaryTerms: Int = 0,
    val bridges: Int = 0,
    val labs: Int = 0,
    val labFiles: Int = 0
)

@Serializable
data class ManifestFileEntryDto(
    val sha256: String,
    val bytes: Long,
    val kind: String,
    val courseSlug: String? = null,
    val sourcePath: String? = null
)

@Serializable
data class MobileCatalogDto(
    val site: SiteInfoDto = SiteInfoDto(),
    val pillars: List<PillarDto> = emptyList(),
    val courses: List<CourseCatalogDto> = emptyList(),
    val learningPaths: List<LearningPathDto> = emptyList()
)

@Serializable
data class SiteInfoDto(
    val title: String = "Ryan's Knowledge Repository",
    val subtitle: String = "",
    val version: String = ""
)

@Serializable
data class PillarDto(
    val id: String,
    val title: String,
    val shortTitle: String,
    val description: String = "",
    val accent: String = "#2563eb",
    val accentDark: String = "#60a5fa",
    val icon: String = "",
    val courses: List<String> = emptyList()
)

@Serializable
data class CourseCatalogDto(
    val slug: String,
    val pillar: String,
    val title: String,
    val shortTitle: String,
    val tagline: String = "",
    val labTitle: String = "",
    val labDescription: String = "",
    val labType: String = "embedded-tab",
    val labUrl: String = "",
    val prerequisites: List<String> = emptyList(),
    val wordCount: Int = 0,
    val readMinutes: Int = 0,
    val chapterCount: Int = 0,
    val cardCount: Int = 0,
    val chapters: List<ChapterMetaDto> = emptyList()
)

@Serializable
data class ChapterMetaDto(
    val index: Int,
    val slug: String,
    val section: String = "",
    val title: String,
    val summary: String = "",
    val chapterKind: String = "lesson",
    val wordCount: Int = 0,
    val readMinutes: Int = 0,
    val cardCount: Int = 0,
    val hasMath: Boolean = false,
    val hasMermaid: Boolean = false
)

@Serializable
data class LearningPathDto(
    val id: String,
    val title: String,
    val subtitle: String = "",
    val description: String = "",
    val milestones: List<LearningPathMilestoneDto> = emptyList()
)

@Serializable
data class LearningPathMilestoneDto(
    val course: String,
    val chapter: String,
    val note: String = ""
)

@Serializable
data class GlossaryTermDto(
    val id: String,
    val term: String,
    val normKey: String,
    val courses: List<String> = emptyList(),
    val pillars: List<String> = emptyList(),
    val isBridge: Boolean = false,
    val entries: List<GlossaryEntryDto> = emptyList()
)

@Serializable
data class GlossaryEntryDto(
    val courseSlug: String,
    val courseTitle: String = "",
    val pillar: String = "",
    val definition: String = "",
    val sourceRef: String = "",
    val introducedChapterSlug: String? = null
)

@Serializable
data class FlashcardDto(
    val id: String,
    val kind: String,
    val front: String,
    val back: String,
    val frontTts: String = "",
    val backTts: String = "",
    val pillar: String = "",
    val courses: List<String> = emptyList(),
    val linkedChapters: List<LinkedChapterRefDto> = emptyList(),
    val microCardId: String? = null,
    val unlockScope: String = "chapter",
    val isBridge: Boolean = false,
    val hint: String = ""
)

@Serializable
data class LinkedChapterRefDto(
    val courseSlug: String,
    val chapterSlug: String
)

@Serializable
data class BridgesEnvelopeDto(
    val bridges: List<ConceptBridgeDto> = emptyList()
)

@Serializable
data class ConceptBridgeDto(
    val id: String,
    val title: String,
    val summary: String = "",
    val courses: List<String> = emptyList(),
    val links: List<BridgeLinkDto> = emptyList()
)

@Serializable
data class BridgeLinkDto(
    val courseSlug: String,
    val courseTitle: String = "",
    val pillar: String = "",
    val chapterSlug: String = "",
    val chapterTitle: String = ""
)

@Serializable
data class CourseBundleDto(
    val slug: String,
    val pillar: String,
    val title: String,
    val shortTitle: String = "",
    val chapters: List<ChapterBundleDto> = emptyList()
)

@Serializable
data class ChapterBundleDto(
    val index: Int,
    val slug: String,
    val section: String = "",
    val title: String,
    val summary: String = "",
    val chapterKind: String = "lesson",
    val wordCount: Int = 0,
    val readMinutes: Int = 0,
    val toc: List<TocItemDto> = emptyList(),
    val relatedChapters: List<RelatedChapterDto> = emptyList(),
    val cards: List<MicroCardDto> = emptyList()
)

@Serializable
data class TocItemDto(
    val level: Int,
    val id: String,
    val text: String
)

@Serializable
data class RelatedChapterDto(
    val courseSlug: String,
    val courseTitle: String = "",
    val pillar: String = "",
    val chapterSlug: String,
    val title: String = "",
    val reason: String = ""
)

@Serializable
data class MicroCardDto(
    val id: String,
    val order: Int,
    val title: String,
    val headingId: String? = null,
    val cardKind: String = "concept",
    val wordCount: Int = 0,
    val estSeconds: Int = 60,
    val hasMath: Boolean = false,
    val hasMermaid: Boolean = false,
    val html: String,
    val plainText: String,
    val ttsText: String
)
