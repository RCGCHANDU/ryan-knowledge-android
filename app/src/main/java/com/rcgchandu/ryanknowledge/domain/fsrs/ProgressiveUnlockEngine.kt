package com.rcgchandu.ryanknowledge.domain.fsrs

import com.rcgchandu.ryanknowledge.data.content.RecallCardDao
import com.rcgchandu.ryanknowledge.data.content.RecallCardEntity
import com.rcgchandu.ryanknowledge.data.progress.FsrsCardStateEntity
import com.rcgchandu.ryanknowledge.data.progress.FsrsDao
import com.rcgchandu.ryanknowledge.data.progress.ProgressDao
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.max

data class DueRecallCandidate(
    val card: RecallCardEntity,
    val state: FsrsCardStateEntity
)

class ProgressiveUnlockEngine(
    private val recallCardDao: RecallCardDao,
    private val fsrsDao: FsrsDao,
    private val progressDao: ProgressDao
) {
    /**
     * Trigger A: Micro-card completed -> unlocks takeaway cards linked to this microCardId.
     * Scheduled for start of next local day so spacing works instead of immediately quizzing
     * material read seconds ago.
     */
    suspend fun onMicroCardCompleted(
        microCardId: String,
        nowUtcMs: Long,
        localDate: LocalDate = LocalDate.now()
    ): Int {
        val takeaways = recallCardDao.getForMicroCard(microCardId)
        if (takeaways.isEmpty()) return 0
        val nextDayMs = localDate.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli()
        val toInsert = takeaways.map { card ->
            FsrsCardStateEntity(
                cardId = card.id,
                state = FsrsState.NEW.name,
                stability = 0.0,
                difficulty = 0.0,
                dueUtcMs = nextDayMs,
                lastReviewUtcMs = null,
                elapsedDays = 0,
                scheduledDays = 0,
                reps = 0,
                lapses = 0,
                unlockedAtUtcMs = nowUtcMs,
                unlockSource = "micro_card:$microCardId"
            )
        }
        fsrsDao.insertIfAbsent(toInsert)
        return toInsert.size
    }

    /**
     * Trigger B & C: Chapter completed -> unlocks chapter-scoped glossary/quiz/selfcheck cards;
     * if >= 2 chapters in courseSlug are completed, unlocks course_started cards too.
     */
    suspend fun onChapterCompleted(
        courseSlug: String,
        chapterSlug: String,
        nowUtcMs: Long,
        localDate: LocalDate = LocalDate.now()
    ): Int {
        val chapterKey = "$courseSlug/$chapterSlug"
        val chapterCards = recallCardDao.getForChapter(chapterKey)
        val completedInCourse = progressDao.countCompletedChaptersInCourse(courseSlug)
        val courseCards = if (completedInCourse >= 2) {
            recallCardDao.getCourseStartedCards(courseSlug)
        } else {
            emptyList()
        }
        val combined = (chapterCards + courseCards).distinctBy { it.id }
        if (combined.isEmpty()) return 0

        val existingIds = fsrsDao.getAllCardIds().toHashSet()
        val nextDayMs = localDate.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli()
        val toInsert = combined.filter { it.id !in existingIds }.map { card ->
            FsrsCardStateEntity(
                cardId = card.id,
                state = FsrsState.NEW.name,
                stability = 0.0,
                difficulty = 0.0,
                dueUtcMs = nextDayMs,
                lastReviewUtcMs = null,
                elapsedDays = 0,
                scheduledDays = 0,
                reps = 0,
                lapses = 0,
                unlockedAtUtcMs = nowUtcMs,
                unlockSource = "chapter:$chapterKey"
            )
        }
        if (toInsert.isNotEmpty()) {
            fsrsDao.insertIfAbsent(toInsert)
        }
        return toInsert.size
    }

    /**
     * Selects up to [dailyReviewCap] recall cards due at [nowUtcMs], counting distinct cardIds
     * already reviewed on [localDate]. Priority order:
     *   1. Due LEARNING / RELEARNING cards
     *   2. Due REVIEW cards sorted by ascending retrievability R(t, S) (reserving 1 slot for NEW when remainingCap >= 3)
     *   3. Newly unlocked NEW cards (most recently unlocked first; takeaway -> quiz/selfcheck -> glossary)
     *   4. Optional Cold-start Discovery cards (up to 2/day from [activeCourseSlugs]) if enabled
     */
    suspend fun selectDueQueue(
        nowUtcMs: Long,
        localDate: LocalDate,
        dailyReviewCap: Int,
        coldStartDiscovery: Boolean,
        activeCourseSlugs: List<String>
    ): List<DueRecallCandidate> {
        if (dailyReviewCap <= 0) return emptyList()
        val reviewedToday = fsrsDao.getReviewedCardIdsOnDate(localDate.toString()).toHashSet()
        val remainingCap = (dailyReviewCap - reviewedToday.size).coerceAtLeast(0)
        if (remainingCap == 0) return emptyList()

        val selectedStates = ArrayList<FsrsCardStateEntity>(remainingCap)
        val pickedIds = HashSet<String>(reviewedToday)

        // 1. Due LEARNING / RELEARNING
        val learning = fsrsDao.getDueLearning(nowUtcMs).filter { it.cardId !in pickedIds }
        for (st in learning) {
            if (selectedStates.size >= remainingCap) break
            selectedStates.add(st)
            pickedIds.add(st.cardId)
        }

        // 2. Due REVIEW sorted by lowest retrievability first
        val dueReviews = fsrsDao.getDueReviews(nowUtcMs)
            .filter { it.cardId !in pickedIds }
            .sortedBy { st ->
                val elapsedDays = if (st.lastReviewUtcMs == null) 0.0
                else max(0.0, (nowUtcMs - st.lastReviewUtcMs).toDouble() / Fsrs5Scheduler.DAY_MS)
                Fsrs5Scheduler.retrievability(elapsedDays, max(st.stability, Fsrs5Scheduler.S_MIN))
            }

        val unlockedNew = fsrsDao.getUnlockedNewDue(nowUtcMs).filter { it.cardId !in pickedIds }
        val reserveNewSlot = if (remainingCap >= 3 && unlockedNew.isNotEmpty()) 1 else 0
        val reviewLimit = (remainingCap - selectedStates.size - reserveNewSlot).coerceAtLeast(0)

        for (st in dueReviews.take(reviewLimit)) {
            selectedStates.add(st)
            pickedIds.add(st.cardId)
        }

        // 3. Unlocked NEW cards
        if (selectedStates.size < remainingCap && unlockedNew.isNotEmpty()) {
            val newMeta = recallCardDao.getByIds(unlockedNew.map { it.cardId }).associateBy { it.id }
            val prioritizedNew = unlockedNew.sortedWith(
                compareByDescending<FsrsCardStateEntity> { it.unlockedAtUtcMs }
                    .thenBy { st ->
                        when (newMeta[st.cardId]?.kind) {
                            "takeaway" -> 0
                            "quiz", "selfcheck" -> 1
                            else -> 2
                        }
                    }
            )
            for (st in prioritizedNew) {
                if (selectedStates.size >= remainingCap) break
                if (pickedIds.add(st.cardId)) {
                    selectedStates.add(st)
                }
            }
        }

        // Fill any remaining capacity with leftover due reviews
        if (selectedStates.size < remainingCap) {
            for (st in dueReviews) {
                if (selectedStates.size >= remainingCap) break
                if (pickedIds.add(st.cardId)) {
                    selectedStates.add(st)
                }
            }
        }

        val stateMetaMap = if (selectedStates.isEmpty()) emptyMap()
        else recallCardDao.getByIds(selectedStates.map { it.cardId }).associateBy { it.id }
        val result = selectedStates.mapNotNull { st ->
            stateMetaMap[st.cardId]?.let { DueRecallCandidate(it, st) }
        }.toMutableList()

        // 4. Optional Cold-start Discovery (max 2/day from active tracks)
        if (coldStartDiscovery && result.size < remainingCap && activeCourseSlugs.isNotEmpty()) {
            val newAlreadyToday = fsrsDao.countNewReviewsOnDate(localDate.toString())
            val coldBudget = minOf(2 - newAlreadyToday, remainingCap - result.size).coerceAtLeast(0)
            if (coldBudget > 0) {
                val allExistingIds = fsrsDao.getAllCardIds().toHashSet()
                val candidates = recallCardDao.getForCourses(activeCourseSlugs)
                    .filter { it.id !in allExistingIds && it.id !in pickedIds }
                    .sortedBy {
                        when (it.kind) {
                            "takeaway" -> 0
                            "quiz", "selfcheck" -> 1
                            else -> 2
                        }
                    }
                    .take(coldBudget)
                val inserted = candidates.map { c ->
                    FsrsCardStateEntity(
                        cardId = c.id,
                        state = FsrsState.NEW.name,
                        stability = 0.0,
                        difficulty = 0.0,
                        dueUtcMs = nowUtcMs,
                        lastReviewUtcMs = null,
                        elapsedDays = 0,
                        scheduledDays = 0,
                        reps = 0,
                        lapses = 0,
                        unlockedAtUtcMs = nowUtcMs,
                        unlockSource = "cold_start"
                    )
                }
                if (inserted.isNotEmpty()) {
                    fsrsDao.insertIfAbsent(inserted)
                    candidates.zip(inserted).forEach { (card, st) ->
                        result.add(DueRecallCandidate(card, st))
                    }
                }
            }
        }

        return result
    }
}
