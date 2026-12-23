package com.rcgchandu.ryanknowledge.domain.fsrs

enum class RecallRating(val grade: Int) {
    FORGOT(1),
    FUZZY(2),
    GOT_IT(3)
}

enum class FsrsState(val code: Int) {
    NEW(0),
    LEARNING(1),
    REVIEW(2),
    RELEARNING(3);

    companion object {
        fun fromNameOrCode(raw: String): FsrsState =
            entries.firstOrNull { it.name.equals(raw, ignoreCase = true) || it.code.toString() == raw }
                ?: NEW
    }
}

data class FsrsCardState(
    val cardId: String = "",
    val state: FsrsState = FsrsState.NEW,
    val stability: Double = 0.0,
    val difficulty: Double = 0.0,
    val dueUtcMs: Long = 0L,
    val lastReviewUtcMs: Long? = null,
    val elapsedDays: Int = 0,
    val scheduledDays: Int = 0,
    val reps: Int = 0,
    val lapses: Int = 0,
    val unlockedAtUtcMs: Long = 0L,
    val unlockSource: String = ""
)

data class FsrsReviewOutcome(
    val updatedCard: FsrsCardState,
    val rating: RecallRating,
    val prevState: FsrsState,
    val elapsedDays: Int,
    val scheduledDays: Int,
    val dueUtcMs: Long,
    val requeueInSession: Boolean
)
