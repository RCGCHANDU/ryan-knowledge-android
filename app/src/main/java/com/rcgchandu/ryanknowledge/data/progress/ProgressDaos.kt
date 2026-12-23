package com.rcgchandu.ryanknowledge.data.progress

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface FsrsDao {
    @Query("SELECT * FROM fsrs_card_state WHERE card_id = :cardId LIMIT 1")
    suspend fun getById(cardId: String): FsrsCardStateEntity?

    @Query("SELECT * FROM fsrs_card_state")
    suspend fun getAll(): List<FsrsCardStateEntity>

    @Query("SELECT * FROM fsrs_card_state")
    fun observeAll(): Flow<List<FsrsCardStateEntity>>

    @Query("SELECT card_id FROM fsrs_card_state")
    suspend fun getAllCardIds(): List<String>

    @Query("SELECT * FROM fsrs_card_state WHERE due_utc_ms <= :nowUtcMs AND state IN ('LEARNING', 'RELEARNING') ORDER BY due_utc_ms ASC")
    suspend fun getDueLearning(nowUtcMs: Long): List<FsrsCardStateEntity>

    @Query("SELECT * FROM fsrs_card_state WHERE due_utc_ms <= :nowUtcMs AND state = 'REVIEW' ORDER BY due_utc_ms ASC")
    suspend fun getDueReviews(nowUtcMs: Long): List<FsrsCardStateEntity>

    @Query("SELECT * FROM fsrs_card_state WHERE state = 'NEW' AND due_utc_ms <= :nowUtcMs ORDER BY unlocked_at_utc_ms DESC")
    suspend fun getUnlockedNewDue(nowUtcMs: Long): List<FsrsCardStateEntity>

    @Query("SELECT * FROM fsrs_card_state WHERE state = 'REVIEW' AND stability >= :minStability")
    suspend fun getMasteredCards(minStability: Double = 21.0): List<FsrsCardStateEntity>

    @Query("SELECT COUNT(*) FROM fsrs_card_state WHERE state = 'REVIEW' AND stability >= :minStability")
    suspend fun countMastered(minStability: Double = 21.0): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: FsrsCardStateEntity)

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertIfAbsent(entities: List<FsrsCardStateEntity>)

    @Insert
    suspend fun insertReviewLog(log: ReviewLogEntity)

    @Query("SELECT DISTINCT card_id FROM review_log WHERE local_date = :localDate")
    suspend fun getReviewedCardIdsOnDate(localDate: String): List<String>

    @Query("SELECT * FROM review_log WHERE local_date = :localDate ORDER BY reviewed_at_utc_ms ASC")
    suspend fun getLogsForDate(localDate: String): List<ReviewLogEntity>

    @Query("SELECT COUNT(*) FROM review_log WHERE local_date = :localDate AND prev_state = 'NEW'")
    suspend fun countNewReviewsOnDate(localDate: String): Int
}

@Dao
interface ProgressDao {
    @Query("SELECT * FROM micro_card_progress")
    suspend fun getAllMicroCardProgress(): List<MicroCardProgressEntity>

    @Query("SELECT * FROM micro_card_progress")
    fun observeAllMicroCardProgress(): Flow<List<MicroCardProgressEntity>>

    @Query("SELECT micro_card_id FROM micro_card_progress")
    suspend fun getCompletedMicroCardIds(): List<String>

    @Query("SELECT micro_card_id FROM micro_card_progress WHERE course_slug = :courseSlug AND chapter_slug = :chapterSlug")
    suspend fun getCompletedMicroCardIdsForChapter(courseSlug: String, chapterSlug: String): List<String>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMicroCardProgress(entity: MicroCardProgressEntity)

    @Query("SELECT * FROM chapter_progress")
    suspend fun getAllChapterProgress(): List<ChapterProgressEntity>

    @Query("SELECT * FROM chapter_progress")
    fun observeAllChapterProgress(): Flow<List<ChapterProgressEntity>>

    @Query("SELECT * FROM chapter_progress WHERE chapter_key = :chapterKey LIMIT 1")
    suspend fun getChapterProgress(chapterKey: String): ChapterProgressEntity?

    @Query("SELECT chapter_key FROM chapter_progress WHERE completed_at_utc_ms IS NOT NULL")
    suspend fun getCompletedChapterKeys(): List<String>

    @Query("SELECT COUNT(*) FROM chapter_progress WHERE course_slug = :courseSlug AND completed_at_utc_ms IS NOT NULL")
    suspend fun countCompletedChaptersInCourse(courseSlug: String): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertChapterProgress(entity: ChapterProgressEntity)
}

@Dao
interface LabProgressDao {
    @Query("SELECT * FROM lab_progress")
    suspend fun getAll(): List<LabProgressEntity>

    @Query("SELECT * FROM lab_progress")
    fun observeAll(): Flow<List<LabProgressEntity>>

    @Query("SELECT * FROM lab_progress WHERE course_slug = :courseSlug LIMIT 1")
    suspend fun getByCourse(courseSlug: String): LabProgressEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: LabProgressEntity)
}

@Dao
interface ActiveTrackDao {
    @Query("SELECT * FROM active_track ORDER BY priority_order ASC, added_at_utc_ms ASC")
    suspend fun getAll(): List<ActiveTrackEntity>

    @Query("SELECT * FROM active_track ORDER BY priority_order ASC, added_at_utc_ms ASC")
    fun observeAll(): Flow<List<ActiveTrackEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: ActiveTrackEntity)

    @Query("DELETE FROM active_track WHERE track_id = :trackId")
    suspend fun deleteById(trackId: String)

    @Query("DELETE FROM active_track")
    suspend fun deleteAll()
}

@Dao
interface BookmarkDao {
    @Query("SELECT * FROM bookmark ORDER BY created_at_utc_ms DESC")
    suspend fun getAll(): List<BookmarkEntity>

    @Query("SELECT * FROM bookmark ORDER BY created_at_utc_ms DESC")
    fun observeAll(): Flow<List<BookmarkEntity>>

    @Query("SELECT * FROM bookmark WHERE target_key = :targetKey LIMIT 1")
    suspend fun getByKey(targetKey: String): BookmarkEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: BookmarkEntity)

    @Query("DELETE FROM bookmark WHERE target_key = :targetKey")
    suspend fun deleteByKey(targetKey: String)
}

@Dao
interface NoteDao {
    @Query("SELECT * FROM user_note ORDER BY updated_at_utc_ms DESC")
    suspend fun getAll(): List<UserNoteEntity>

    @Query("SELECT * FROM user_note ORDER BY updated_at_utc_ms DESC")
    fun observeAll(): Flow<List<UserNoteEntity>>

    @Query("SELECT * FROM user_note WHERE target_key = :targetKey LIMIT 1")
    suspend fun getByKey(targetKey: String): UserNoteEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: UserNoteEntity)

    @Query("DELETE FROM user_note WHERE target_key = :targetKey")
    suspend fun deleteByKey(targetKey: String)
}

@Dao
interface DailyActivityDao {
    @Query("SELECT * FROM daily_activity WHERE local_date = :localDate LIMIT 1")
    suspend fun getByDate(localDate: String): DailyActivityEntity?

    @Query("SELECT * FROM daily_activity WHERE local_date = :localDate LIMIT 1")
    fun observeByDate(localDate: String): Flow<DailyActivityEntity?>

    @Query("SELECT * FROM daily_activity ORDER BY local_date ASC")
    suspend fun getAll(): List<DailyActivityEntity>

    @Query("SELECT * FROM daily_activity ORDER BY local_date ASC")
    fun observeAll(): Flow<List<DailyActivityEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: DailyActivityEntity)
}

@Dao
interface BridgeExplorationDao {
    @Query("SELECT * FROM bridge_exploration ORDER BY explored_at_utc_ms DESC")
    suspend fun getAll(): List<BridgeExplorationEntity>

    @Query("SELECT * FROM bridge_exploration ORDER BY explored_at_utc_ms DESC")
    fun observeAll(): Flow<List<BridgeExplorationEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: BridgeExplorationEntity)
}
