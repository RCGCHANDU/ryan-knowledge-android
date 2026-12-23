package com.rcgchandu.ryanknowledge.data.content

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Fts4
import androidx.room.FtsOptions
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(tableName = "pillar")
data class PillarEntity(
    @PrimaryKey val id: String,
    val title: String,
    @ColumnInfo(name = "short_title") val shortTitle: String,
    val description: String,
    @ColumnInfo(name = "accent_hex") val accentHex: String,
    @ColumnInfo(name = "accent_dark_hex") val accentDarkHex: String,
    val icon: String,
    @ColumnInfo(name = "courses_json") val coursesJson: String,
    @ColumnInfo(name = "sort_order") val sortOrder: Int
)

@Entity(
    tableName = "course",
    indices = [Index(value = ["pillar_id"])]
)
data class CourseEntity(
    @PrimaryKey val slug: String,
    @ColumnInfo(name = "pillar_id") val pillarId: String,
    val title: String,
    @ColumnInfo(name = "short_title") val shortTitle: String,
    val tagline: String,
    @ColumnInfo(name = "lab_title") val labTitle: String,
    @ColumnInfo(name = "lab_description") val labDescription: String,
    @ColumnInfo(name = "lab_type") val labType: String,
    @ColumnInfo(name = "lab_url") val labUrl: String,
    @ColumnInfo(name = "prerequisites_json") val prerequisitesJson: String,
    @ColumnInfo(name = "word_count") val wordCount: Int,
    @ColumnInfo(name = "read_minutes") val readMinutes: Int,
    @ColumnInfo(name = "chapter_count") val chapterCount: Int,
    @ColumnInfo(name = "card_count") val cardCount: Int,
    @ColumnInfo(name = "sort_order") val sortOrder: Int
)

@Entity(
    tableName = "chapter",
    indices = [Index(value = ["course_slug", "index_in_course"])]
)
data class ChapterEntity(
    @PrimaryKey @ColumnInfo(name = "chapter_key") val chapterKey: String,
    @ColumnInfo(name = "course_slug") val courseSlug: String,
    @ColumnInfo(name = "chapter_slug") val chapterSlug: String,
    @ColumnInfo(name = "index_in_course") val indexInCourse: Int,
    val section: String,
    val title: String,
    val summary: String,
    @ColumnInfo(name = "chapter_kind") val chapterKind: String,
    @ColumnInfo(name = "word_count") val wordCount: Int,
    @ColumnInfo(name = "read_minutes") val readMinutes: Int,
    @ColumnInfo(name = "card_count") val cardCount: Int,
    @ColumnInfo(name = "has_math") val hasMath: Boolean,
    @ColumnInfo(name = "has_mermaid") val hasMermaid: Boolean,
    @ColumnInfo(name = "toc_json") val tocJson: String,
    @ColumnInfo(name = "related_chapters_json") val relatedChaptersJson: String
)

@Entity(
    tableName = "micro_card",
    indices = [Index(value = ["course_slug", "chapter_slug", "card_order"])]
)
data class MicroCardEntity(
    @PrimaryKey val id: String,
    @ColumnInfo(name = "course_slug") val courseSlug: String,
    @ColumnInfo(name = "chapter_slug") val chapterSlug: String,
    @ColumnInfo(name = "card_order") val orderInChapter: Int,
    val title: String,
    @ColumnInfo(name = "heading_id") val headingId: String?,
    @ColumnInfo(name = "card_kind") val cardKind: String,
    @ColumnInfo(name = "word_count") val wordCount: Int,
    @ColumnInfo(name = "est_seconds") val estSeconds: Int,
    @ColumnInfo(name = "has_math") val hasMath: Boolean,
    @ColumnInfo(name = "has_mermaid") val hasMermaid: Boolean,
    val html: String,
    @ColumnInfo(name = "plain_text") val plainText: String,
    @ColumnInfo(name = "tts_text") val ttsText: String
)

@Entity(
    tableName = "recall_card",
    indices = [Index(value = ["micro_card_id"]), Index(value = ["kind"])]
)
data class RecallCardEntity(
    @PrimaryKey val id: String,
    val kind: String,
    val front: String,
    val back: String,
    @ColumnInfo(name = "front_tts") val frontTts: String,
    @ColumnInfo(name = "back_tts") val backTts: String,
    @ColumnInfo(name = "pillar_id") val pillarId: String,
    @ColumnInfo(name = "courses_json") val coursesJson: String,
    @ColumnInfo(name = "linked_chapters_json") val linkedChaptersJson: String,
    @ColumnInfo(name = "micro_card_id") val microCardId: String?,
    @ColumnInfo(name = "unlock_scope") val unlockScope: String,
    @ColumnInfo(name = "is_bridge") val isBridge: Boolean,
    val hint: String
)

@Entity(
    tableName = "recall_card_chapter_link",
    primaryKeys = ["card_id", "chapter_key"],
    indices = [
        Index(value = ["chapter_key"]),
        Index(value = ["course_slug"]),
        Index(value = ["course_slug", "chapter_slug"])
    ]
)
data class RecallCardChapterLinkEntity(
    @ColumnInfo(name = "card_id") val cardId: String,
    @ColumnInfo(name = "chapter_key") val chapterKey: String,
    @ColumnInfo(name = "course_slug") val courseSlug: String,
    @ColumnInfo(name = "chapter_slug") val chapterSlug: String
)

@Entity(
    tableName = "glossary_term",
    indices = [Index(value = ["norm_key"]), Index(value = ["is_bridge"])]
)
data class GlossaryTermEntity(
    @PrimaryKey val id: String,
    val term: String,
    @ColumnInfo(name = "norm_key") val normKey: String,
    @ColumnInfo(name = "is_bridge") val isBridge: Boolean,
    @ColumnInfo(name = "courses_json") val coursesJson: String,
    @ColumnInfo(name = "pillars_json") val pillarsJson: String,
    @ColumnInfo(name = "entries_json") val entriesJson: String
)

@Entity(tableName = "concept_bridge")
data class ConceptBridgeEntity(
    @PrimaryKey val id: String,
    val title: String,
    val summary: String,
    @ColumnInfo(name = "courses_json") val coursesJson: String,
    @ColumnInfo(name = "pillars_json") val pillarsJson: String,
    @ColumnInfo(name = "links_json") val linksJson: String
)

@Entity(tableName = "learning_path")
data class LearningPathEntity(
    @PrimaryKey val id: String,
    val title: String,
    val subtitle: String,
    val description: String,
    @ColumnInfo(name = "milestones_json") val milestonesJson: String,
    @ColumnInfo(name = "sort_order") val sortOrder: Int
)

@Entity(tableName = "installed_manifest")
data class InstalledManifestEntity(
    @PrimaryKey val id: Int = 1,
    @ColumnInfo(name = "schema_version") val schemaVersion: Int,
    @ColumnInfo(name = "repo_version") val repoVersion: String,
    @ColumnInfo(name = "content_hash") val contentHash: String,
    @ColumnInfo(name = "manifest_json") val manifestJson: String,
    @ColumnInfo(name = "installed_at_utc_ms") val installedAtUtcMs: Long
)

@Entity(
    tableName = "search_doc",
    indices = [
        Index(value = ["entity_type", "entity_id"], unique = true),
        Index(value = ["course_slug"])
    ]
)
data class SearchDocEntity(
    @PrimaryKey(autoGenerate = true) val rowid: Int = 0,
    @ColumnInfo(name = "entity_type") val entityType: String,
    @ColumnInfo(name = "entity_id") val entityId: String,
    @ColumnInfo(name = "course_slug") val courseSlug: String,
    @ColumnInfo(name = "chapter_slug") val chapterSlug: String?,
    @ColumnInfo(name = "pillar_id") val pillarId: String,
    val title: String,
    val subtitle: String,
    @ColumnInfo(name = "body_text") val bodyText: String
)

@Fts4(
    contentEntity = SearchDocEntity::class,
    tokenizer = FtsOptions.TOKENIZER_UNICODE61,
    tokenizerArgs = ["remove_diacritics=1"]
)
@Entity(tableName = "search_doc_fts")
data class SearchDocFtsEntity(
    val title: String,
    val subtitle: String,
    @ColumnInfo(name = "body_text") val bodyText: String
)
