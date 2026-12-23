package com.rcgchandu.ryanknowledge.data.progress

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "fsrs_card_state",
    indices = [Index(value = ["state", "due_utc_ms"])]
)
data class FsrsCardStateEntity(
    @PrimaryKey @ColumnInfo(name = "card_id") val cardId: String,
    val state: String,
    val stability: Double,
    val difficulty: Double,
    @ColumnInfo(name = "due_utc_ms") val dueUtcMs: Long,
    @ColumnInfo(name = "last_review_utc_ms") val lastReviewUtcMs: Long?,
    @ColumnInfo(name = "elapsed_days") val elapsedDays: Int,
    @ColumnInfo(name = "scheduled_days") val scheduledDays: Int,
    val reps: Int,
    val lapses: Int,
    @ColumnInfo(name = "unlocked_at_utc_ms") val unlockedAtUtcMs: Long,
    @ColumnInfo(name = "unlock_source") val unlockSource: String
)

@Entity(
    tableName = "review_log",
    indices = [Index(value = ["local_date", "card_id"])]
)
data class ReviewLogEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    @ColumnInfo(name = "card_id") val cardId: String,
    val rating: Int,
    @ColumnInfo(name = "prev_state") val prevState: String,
    @ColumnInfo(name = "new_state") val newState: String,
    val stability: Double,
    val difficulty: Double,
    @ColumnInfo(name = "elapsed_days") val elapsedDays: Int,
    @ColumnInfo(name = "scheduled_days") val scheduledDays: Int,
    @ColumnInfo(name = "reviewed_at_utc_ms") val reviewedAtUtcMs: Long,
    @ColumnInfo(name = "local_date") val localDate: String
)

@Entity(
    tableName = "micro_card_progress",
    indices = [Index(value = ["course_slug", "chapter_slug"])]
)
data class MicroCardProgressEntity(
    @PrimaryKey @ColumnInfo(name = "micro_card_id") val microCardId: String,
    @ColumnInfo(name = "course_slug") val courseSlug: String,
    @ColumnInfo(name = "chapter_slug") val chapterSlug: String,
    @ColumnInfo(name = "completed_at_utc_ms") val completedAtUtcMs: Long,
    @ColumnInfo(name = "listen_completed") val listenCompleted: Boolean = false
)

@Entity(
    tableName = "chapter_progress",
    indices = [Index(value = ["course_slug"])]
)
data class ChapterProgressEntity(
    @PrimaryKey @ColumnInfo(name = "chapter_key") val chapterKey: String,
    @ColumnInfo(name = "course_slug") val courseSlug: String,
    @ColumnInfo(name = "chapter_slug") val chapterSlug: String,
    @ColumnInfo(name = "completed_at_utc_ms") val completedAtUtcMs: Long?,
    @ColumnInfo(name = "last_scroll_pct") val lastScrollPct: Float = 0f,
    @ColumnInfo(name = "updated_at_utc_ms") val updatedAtUtcMs: Long
)

@Entity(tableName = "lab_progress")
data class LabProgressEntity(
    @PrimaryKey @ColumnInfo(name = "course_slug") val courseSlug: String,
    @ColumnInfo(name = "explored_at_utc_ms") val exploredAtUtcMs: Long,
    @ColumnInfo(name = "visit_count") val visitCount: Int,
    @ColumnInfo(name = "total_active_sec") val totalActiveSec: Int
)

@Entity(tableName = "active_track")
data class ActiveTrackEntity(
    @PrimaryKey @ColumnInfo(name = "track_id") val trackId: String,
    @ColumnInfo(name = "track_type") val trackType: String,
    @ColumnInfo(name = "priority_order") val priorityOrder: Int,
    @ColumnInfo(name = "added_at_utc_ms") val addedAtUtcMs: Long
)

@Entity(tableName = "bookmark")
data class BookmarkEntity(
    @PrimaryKey @ColumnInfo(name = "target_key") val targetKey: String,
    @ColumnInfo(name = "target_type") val targetType: String,
    @ColumnInfo(name = "target_id") val targetId: String,
    @ColumnInfo(name = "course_slug") val courseSlug: String,
    @ColumnInfo(name = "chapter_slug") val chapterSlug: String?,
    @ColumnInfo(name = "title_snapshot") val titleSnapshot: String,
    @ColumnInfo(name = "created_at_utc_ms") val createdAtUtcMs: Long
)

@Entity(tableName = "user_note")
data class UserNoteEntity(
    @PrimaryKey @ColumnInfo(name = "target_key") val targetKey: String,
    @ColumnInfo(name = "target_type") val targetType: String,
    @ColumnInfo(name = "target_id") val targetId: String,
    @ColumnInfo(name = "course_slug") val courseSlug: String,
    @ColumnInfo(name = "chapter_slug") val chapterSlug: String?,
    @ColumnInfo(name = "title_snapshot") val titleSnapshot: String,
    val body: String,
    @ColumnInfo(name = "updated_at_utc_ms") val updatedAtUtcMs: Long
)

@Entity(tableName = "daily_activity")
data class DailyActivityEntity(
    @PrimaryKey @ColumnInfo(name = "local_date") val localDate: String,
    @ColumnInfo(name = "micro_cards_done") val microCardsDone: Int = 0,
    @ColumnInfo(name = "reviews_done") val reviewsDone: Int = 0,
    @ColumnInfo(name = "chapters_done") val chaptersDone: Int = 0,
    @ColumnInfo(name = "labs_explored") val labsExplored: Int = 0,
    @ColumnInfo(name = "bridges_done") val bridgesDone: Int = 0,
    @ColumnInfo(name = "floor_met") val floorMet: Boolean = false,
    @ColumnInfo(name = "floor_met_at_utc_ms") val floorMetAtUtcMs: Long? = null
)

@Entity(tableName = "bridge_exploration")
data class BridgeExplorationEntity(
    @PrimaryKey @ColumnInfo(name = "bridge_id") val bridgeId: String,
    @ColumnInfo(name = "explored_at_utc_ms") val exploredAtUtcMs: Long
)
