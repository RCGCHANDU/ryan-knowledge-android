package com.rcgchandu.ryanknowledge.data.content

import androidx.room.ColumnInfo
import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

data class SearchHitRow(
    val rowid: Int,
    @ColumnInfo(name = "entity_type") val entityType: String,
    @ColumnInfo(name = "entity_id") val entityId: String,
    @ColumnInfo(name = "course_slug") val courseSlug: String,
    @ColumnInfo(name = "chapter_slug") val chapterSlug: String?,
    @ColumnInfo(name = "pillar_id") val pillarId: String,
    val title: String,
    val subtitle: String,
    @ColumnInfo(name = "matched_snippet") val matchedSnippet: String
)

@Dao
interface CatalogDao {
    @Query("SELECT * FROM pillar ORDER BY sort_order ASC")
    suspend fun getAllPillars(): List<PillarEntity>

    @Query("SELECT * FROM pillar ORDER BY sort_order ASC")
    fun observePillars(): Flow<List<PillarEntity>>

    @Query("SELECT * FROM course ORDER BY sort_order ASC")
    suspend fun getAllCourses(): List<CourseEntity>

    @Query("SELECT * FROM course ORDER BY sort_order ASC")
    fun observeCourses(): Flow<List<CourseEntity>>

    @Query("SELECT * FROM course WHERE slug = :slug LIMIT 1")
    suspend fun getCourseBySlug(slug: String): CourseEntity?

    @Query("SELECT * FROM course WHERE pillar_id = :pillarId ORDER BY sort_order ASC")
    suspend fun getCoursesByPillar(pillarId: String): List<CourseEntity>

    @Query("SELECT * FROM learning_path ORDER BY sort_order ASC")
    suspend fun getAllLearningPaths(): List<LearningPathEntity>

    @Query("SELECT * FROM learning_path ORDER BY sort_order ASC")
    fun observeLearningPaths(): Flow<List<LearningPathEntity>>

    @Query("SELECT * FROM learning_path WHERE id = :id LIMIT 1")
    suspend fun getLearningPathById(id: String): LearningPathEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertPillars(items: List<PillarEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCourses(items: List<CourseEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertLearningPaths(items: List<LearningPathEntity>)

    @Query("DELETE FROM pillar")
    suspend fun clearPillars()

    @Query("DELETE FROM course")
    suspend fun clearCourses()

    @Query("DELETE FROM learning_path")
    suspend fun clearLearningPaths()
}

@Dao
interface ChapterDao {
    @Query("SELECT * FROM chapter WHERE course_slug = :courseSlug ORDER BY index_in_course ASC")
    suspend fun getChaptersForCourse(courseSlug: String): List<ChapterEntity>

    @Query("SELECT * FROM chapter WHERE course_slug = :courseSlug ORDER BY index_in_course ASC")
    fun observeChaptersForCourse(courseSlug: String): Flow<List<ChapterEntity>>

    @Query("SELECT * FROM chapter WHERE chapter_key = :chapterKey LIMIT 1")
    suspend fun getChapterByKey(chapterKey: String): ChapterEntity?

    @Query("SELECT * FROM chapter WHERE course_slug = :courseSlug AND chapter_slug = :chapterSlug LIMIT 1")
    suspend fun getChapter(courseSlug: String, chapterSlug: String): ChapterEntity?

    @Query("SELECT COUNT(*) FROM chapter")
    suspend fun countChapters(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertChapters(items: List<ChapterEntity>)

    @Query("DELETE FROM chapter WHERE course_slug = :courseSlug")
    suspend fun deleteChaptersForCourse(courseSlug: String)

    @Query("DELETE FROM chapter")
    suspend fun clearChapters()
}

@Dao
interface MicroCardDao {
    @Query("SELECT * FROM micro_card WHERE course_slug = :courseSlug AND chapter_slug = :chapterSlug ORDER BY card_order ASC")
    suspend fun getCardsForChapter(courseSlug: String, chapterSlug: String): List<MicroCardEntity>

    @Query("SELECT * FROM micro_card WHERE course_slug = :courseSlug ORDER BY chapter_slug ASC, card_order ASC")
    suspend fun getCardsForCourse(courseSlug: String): List<MicroCardEntity>

    @Query("SELECT * FROM micro_card WHERE id = :id LIMIT 1")
    suspend fun getById(id: String): MicroCardEntity?

    @Query("SELECT * FROM micro_card WHERE id IN (:ids)")
    suspend fun getByIds(ids: List<String>): List<MicroCardEntity>

    @Query("SELECT COUNT(*) FROM micro_card")
    suspend fun countCards(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCards(items: List<MicroCardEntity>)

    @Query("DELETE FROM micro_card WHERE course_slug = :courseSlug")
    suspend fun deleteCardsForCourse(courseSlug: String)

    @Query("DELETE FROM micro_card")
    suspend fun clearCards()
}

@Dao
interface RecallCardDao {
    @Query("SELECT * FROM recall_card")
    suspend fun getAll(): List<RecallCardEntity>

    @Query("SELECT * FROM recall_card WHERE id = :id LIMIT 1")
    suspend fun getById(id: String): RecallCardEntity?

    @Query("SELECT * FROM recall_card WHERE id IN (:ids)")
    suspend fun getByIds(ids: List<String>): List<RecallCardEntity>

    @Query("SELECT * FROM recall_card WHERE micro_card_id = :microCardId")
    suspend fun getForMicroCard(microCardId: String): List<RecallCardEntity>

    @Query(
        """
        SELECT r.* FROM recall_card r
        INNER JOIN recall_card_chapter_link l ON r.id = l.card_id
        WHERE l.chapter_key = :chapterKey
        """
    )
    suspend fun getForChapter(chapterKey: String): List<RecallCardEntity>

    @Query(
        """
        SELECT * FROM recall_card
        WHERE unlock_scope = 'course_started'
          AND courses_json LIKE '%"' || :courseSlug || '"%'
        """
    )
    suspend fun getCourseStartedCards(courseSlug: String): List<RecallCardEntity>

    @Query(
        """
        SELECT DISTINCT r.* FROM recall_card r
        INNER JOIN recall_card_chapter_link l ON r.id = l.card_id
        WHERE l.course_slug IN (:courseSlugs)
        """
    )
    suspend fun getForCourses(courseSlugs: List<String>): List<RecallCardEntity>

    @Query("SELECT COUNT(*) FROM recall_card")
    suspend fun countRecallCards(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertCards(items: List<RecallCardEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertLinks(items: List<RecallCardChapterLinkEntity>)

    @Query("DELETE FROM recall_card_chapter_link")
    suspend fun clearLinks()

    @Query("DELETE FROM recall_card")
    suspend fun clearCards()
}

@Dao
interface GlossaryDao {
    @Query("SELECT * FROM glossary_term ORDER BY norm_key ASC")
    suspend fun getAll(): List<GlossaryTermEntity>

    @Query("SELECT * FROM glossary_term WHERE is_bridge = 1 ORDER BY norm_key ASC")
    suspend fun getBridgeTerms(): List<GlossaryTermEntity>

    @Query("SELECT * FROM glossary_term WHERE is_bridge = 1 ORDER BY norm_key ASC")
    fun observeBridgeTerms(): Flow<List<GlossaryTermEntity>>

    @Query("SELECT * FROM glossary_term WHERE id = :id LIMIT 1")
    suspend fun getById(id: String): GlossaryTermEntity?

    @Query("SELECT COUNT(*) FROM glossary_term")
    suspend fun countGlossaryTerms(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTerms(items: List<GlossaryTermEntity>)

    @Query("DELETE FROM glossary_term")
    suspend fun clearTerms()
}

@Dao
interface BridgeDao {
    @Query("SELECT * FROM concept_bridge ORDER BY title ASC")
    suspend fun getAll(): List<ConceptBridgeEntity>

    @Query("SELECT * FROM concept_bridge ORDER BY title ASC")
    fun observeAll(): Flow<List<ConceptBridgeEntity>>

    @Query("SELECT * FROM concept_bridge WHERE id = :id LIMIT 1")
    suspend fun getById(id: String): ConceptBridgeEntity?

    @Query("SELECT * FROM concept_bridge WHERE pillars_json LIKE '%' || :pillarId || '%' ORDER BY title ASC")
    suspend fun getByPillar(pillarId: String): List<ConceptBridgeEntity>

    @Query("SELECT COUNT(*) FROM concept_bridge")
    suspend fun countBridges(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertBridges(items: List<ConceptBridgeEntity>)

    @Query("DELETE FROM concept_bridge")
    suspend fun clearBridges()
}

@Dao
interface SearchDao {
    @Query(
        """
        SELECT d.rowid, d.entity_type, d.entity_id, d.course_slug, d.chapter_slug,
               d.pillar_id, d.title, d.subtitle,
               snippet(search_doc_fts, char(1), char(2), '…', -1, 18) AS matched_snippet
        FROM search_doc d
        JOIN search_doc_fts f ON d.rowid = f.rowid
        WHERE search_doc_fts MATCH :sanitizedQuery
          AND (:entityType IS NULL OR d.entity_type = :entityType)
        ORDER BY CASE WHEN lower(d.title) LIKE :titleLike THEN 0 ELSE 1 END,
                 CASE d.entity_type
                     WHEN 'chapter' THEN 0
                     WHEN 'glossary' THEN 1
                     WHEN 'lab' THEN 2
                     ELSE 3
                 END
        LIMIT :limit
        """
    )
    suspend fun search(
        sanitizedQuery: String,
        entityType: String?,
        titleLike: String,
        limit: Int = 60
    ): List<SearchHitRow>

    @Query(
        """
        SELECT d.rowid, d.entity_type, d.entity_id, d.course_slug, d.chapter_slug,
               d.pillar_id, d.title, d.subtitle,
               d.body_text AS matched_snippet
        FROM search_doc d
        WHERE (lower(d.title) LIKE :rawLike ESCAPE '\' OR lower(d.body_text) LIKE :rawLike ESCAPE '\')
          AND (:entityType IS NULL OR d.entity_type = :entityType)
        ORDER BY CASE WHEN lower(d.title) LIKE :rawLike ESCAPE '\' THEN 0 ELSE 1 END,
                 CASE d.entity_type
                     WHEN 'chapter' THEN 0
                     WHEN 'glossary' THEN 1
                     WHEN 'lab' THEN 2
                     ELSE 3
                 END
        LIMIT :limit
        """
    )
    suspend fun searchLiteral(
        rawLike: String,
        entityType: String?,
        limit: Int = 60
    ): List<SearchHitRow>

    @Query("SELECT COUNT(*) FROM search_doc")
    suspend fun countSearchDocs(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertDocs(items: List<SearchDocEntity>)

    @Query("DELETE FROM search_doc WHERE entity_type IN ('chapter', 'micro_card') AND course_slug = :courseSlug")
    suspend fun deleteCourseDocs(courseSlug: String)

    @Query("DELETE FROM search_doc WHERE entity_type = :entityType")
    suspend fun deleteByType(entityType: String)

    @Query("DELETE FROM search_doc")
    suspend fun clearDocs()

    @Query("INSERT INTO search_doc_fts(search_doc_fts) VALUES('rebuild')")
    suspend fun rebuildFts()
}

@Dao
interface ManifestDao {
    @Query("SELECT * FROM installed_manifest WHERE id = 1 LIMIT 1")
    suspend fun getInstalled(): InstalledManifestEntity?

    @Query("SELECT * FROM installed_manifest WHERE id = 1 LIMIT 1")
    fun observeInstalled(): Flow<InstalledManifestEntity?>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertInstalled(entity: InstalledManifestEntity)
}
