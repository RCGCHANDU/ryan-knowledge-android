package com.rcgchandu.ryanknowledge.domain.session

import com.rcgchandu.ryanknowledge.data.content.BridgeDao
import com.rcgchandu.ryanknowledge.data.content.ChapterDao
import com.rcgchandu.ryanknowledge.data.content.ConceptBridgeEntity
import com.rcgchandu.ryanknowledge.data.content.MicroCardDao
import com.rcgchandu.ryanknowledge.data.prefs.UserPreferencesRepository
import com.rcgchandu.ryanknowledge.data.progress.ActiveTrackDao
import com.rcgchandu.ryanknowledge.data.progress.ActiveTrackEntity
import com.rcgchandu.ryanknowledge.data.progress.BookmarkDao
import com.rcgchandu.ryanknowledge.data.progress.BookmarkEntity
import com.rcgchandu.ryanknowledge.data.progress.BridgeExplorationDao
import com.rcgchandu.ryanknowledge.data.progress.BridgeExplorationEntity
import com.rcgchandu.ryanknowledge.data.progress.ChapterProgressEntity
import com.rcgchandu.ryanknowledge.data.progress.DailyActivityDao
import com.rcgchandu.ryanknowledge.data.progress.DailyActivityEntity
import com.rcgchandu.ryanknowledge.data.progress.FsrsCardStateEntity
import com.rcgchandu.ryanknowledge.data.progress.FsrsDao
import com.rcgchandu.ryanknowledge.data.progress.LabProgressDao
import com.rcgchandu.ryanknowledge.data.progress.LabProgressEntity
import com.rcgchandu.ryanknowledge.data.progress.MicroCardProgressEntity
import com.rcgchandu.ryanknowledge.data.progress.NoteDao
import com.rcgchandu.ryanknowledge.data.progress.ProgressDao
import com.rcgchandu.ryanknowledge.data.progress.ReviewLogEntity
import com.rcgchandu.ryanknowledge.data.progress.UserNoteEntity
import com.rcgchandu.ryanknowledge.domain.fsrs.Fsrs5Scheduler
import com.rcgchandu.ryanknowledge.domain.fsrs.FsrsCardState
import com.rcgchandu.ryanknowledge.domain.fsrs.FsrsReviewOutcome
import com.rcgchandu.ryanknowledge.domain.fsrs.FsrsState
import com.rcgchandu.ryanknowledge.domain.fsrs.ProgressiveUnlockEngine
import com.rcgchandu.ryanknowledge.domain.fsrs.RecallRating
import com.rcgchandu.ryanknowledge.domain.habit.ConsistencyCalculator
import java.time.LocalDate

class LearningRepository(
    private val microCardDao: MicroCardDao,
    private val chapterDao: ChapterDao,
    private val bridgeDao: BridgeDao,
    private val fsrsDao: FsrsDao,
    private val progressDao: ProgressDao,
    private val labProgressDao: LabProgressDao,
    private val activeTrackDao: ActiveTrackDao,
    private val bookmarkDao: BookmarkDao,
    private val noteDao: NoteDao,
    private val dailyActivityDao: DailyActivityDao,
    private val bridgeExplorationDao: BridgeExplorationDao,
    private val unlockEngine: ProgressiveUnlockEngine,
    private val prefsRepo: UserPreferencesRepository,
    private val onFloorMet: () -> Unit = {},
    private val onProgressChanged: () -> Unit = {}
) {
    suspend fun completeMicroCard(
        microCardId: String,
        nowUtcMs: Long = System.currentTimeMillis(),
        localDate: LocalDate = LocalDate.now()
    ) {
        val card = microCardDao.getById(microCardId) ?: return
        completeMicroCard(microCardId, card.courseSlug, card.chapterSlug, nowUtcMs, localDate)
    }

    suspend fun completeMicroCard(
        microCardId: String,
        courseSlug: String,
        chapterSlug: String,
        nowUtcMs: Long = System.currentTimeMillis(),
        localDate: LocalDate = LocalDate.now()
    ) {
        progressDao.upsertMicroCardProgress(
            MicroCardProgressEntity(
                microCardId = microCardId,
                courseSlug = courseSlug,
                chapterSlug = chapterSlug,
                completedAtUtcMs = nowUtcMs
            )
        )
        unlockEngine.onMicroCardCompleted(microCardId, nowUtcMs, localDate)

        // Auto-complete chapter if all non-outro micro-cards are completed
        val chapterCards = microCardDao.getCardsForChapter(courseSlug, chapterSlug)
            .filter { it.cardKind != "outro" && it.cardKind != "solutions" }
        val completedIds = progressDao.getCompletedMicroCardIdsForChapter(courseSlug, chapterSlug).toHashSet()
        var chapterNewlyCompleted = false
        if (chapterCards.isNotEmpty() && chapterCards.all { it.id in completedIds }) {
            val chKey = "$courseSlug/$chapterSlug"
            val prev = progressDao.getChapterProgress(chKey)
            if (prev?.completedAtUtcMs == null) {
                chapterNewlyCompleted = true
                progressDao.upsertChapterProgress(
                    ChapterProgressEntity(
                        chapterKey = chKey,
                        courseSlug = courseSlug,
                        chapterSlug = chapterSlug,
                        completedAtUtcMs = nowUtcMs,
                        lastScrollPct = 1.0f,
                        updatedAtUtcMs = nowUtcMs
                    )
                )
                unlockEngine.onChapterCompleted(courseSlug, chapterSlug, nowUtcMs, localDate)
            }
        }

        incrementDailyActivity(
            localDate = localDate,
            nowUtcMs = nowUtcMs,
            addMicroCards = 1,
            addChapters = if (chapterNewlyCompleted) 1 else 0
        )
        onProgressChanged()
    }

    suspend fun completeChapter(
        courseSlug: String,
        chapterSlug: String,
        nowUtcMs: Long = System.currentTimeMillis(),
        localDate: LocalDate = LocalDate.now()
    ) {
        val chKey = "$courseSlug/$chapterSlug"
        val prev = progressDao.getChapterProgress(chKey)
        progressDao.upsertChapterProgress(
            ChapterProgressEntity(
                chapterKey = chKey,
                courseSlug = courseSlug,
                chapterSlug = chapterSlug,
                completedAtUtcMs = prev?.completedAtUtcMs ?: nowUtcMs,
                lastScrollPct = 1.0f,
                updatedAtUtcMs = nowUtcMs
            )
        )
        val cards = microCardDao.getCardsForChapter(courseSlug, chapterSlug)
        cards.forEach { card ->
            progressDao.upsertMicroCardProgress(
                MicroCardProgressEntity(
                    microCardId = card.id,
                    courseSlug = courseSlug,
                    chapterSlug = chapterSlug,
                    completedAtUtcMs = nowUtcMs
                )
            )
            unlockEngine.onMicroCardCompleted(card.id, nowUtcMs, localDate)
        }
        unlockEngine.onChapterCompleted(courseSlug, chapterSlug, nowUtcMs, localDate)
        incrementDailyActivity(
            localDate = localDate,
            nowUtcMs = nowUtcMs,
            addChapters = if (prev?.completedAtUtcMs == null) 1 else 0
        )
        onProgressChanged()
    }

    suspend fun recordRecallReview(
        cardId: String,
        rating: RecallRating,
        nowUtcMs: Long = System.currentTimeMillis(),
        localDate: LocalDate = LocalDate.now()
    ): FsrsReviewOutcome {
        val prefs = prefsRepo.current()
        val existing = fsrsDao.getById(cardId)
        val domainState = if (existing != null) {
            FsrsCardState(
                cardId = existing.cardId,
                state = FsrsState.fromNameOrCode(existing.state),
                stability = existing.stability,
                difficulty = existing.difficulty,
                dueUtcMs = existing.dueUtcMs,
                lastReviewUtcMs = existing.lastReviewUtcMs,
                elapsedDays = existing.elapsedDays,
                scheduledDays = existing.scheduledDays,
                reps = existing.reps,
                lapses = existing.lapses,
                unlockedAtUtcMs = existing.unlockedAtUtcMs,
                unlockSource = existing.unlockSource
            )
        } else {
            FsrsCardState(cardId = cardId, state = FsrsState.NEW, unlockedAtUtcMs = nowUtcMs, unlockSource = "manual")
        }

        val outcome = Fsrs5Scheduler.review(
            card = domainState,
            rating = rating,
            nowUtcMs = nowUtcMs,
            enableFuzz = true,
            requestRetention = prefs.fsrsDesiredRetention.toDouble()
        )
        val u = outcome.updatedCard
        fsrsDao.upsert(
            FsrsCardStateEntity(
                cardId = cardId,
                state = u.state.name,
                stability = u.stability,
                difficulty = u.difficulty,
                dueUtcMs = u.dueUtcMs,
                lastReviewUtcMs = u.lastReviewUtcMs,
                elapsedDays = u.elapsedDays,
                scheduledDays = u.scheduledDays,
                reps = u.reps,
                lapses = u.lapses,
                unlockedAtUtcMs = u.unlockedAtUtcMs,
                unlockSource = u.unlockSource
            )
        )
        fsrsDao.insertReviewLog(
            ReviewLogEntity(
                cardId = cardId,
                rating = rating.grade,
                prevState = outcome.prevState.name,
                newState = u.state.name,
                stability = u.stability,
                difficulty = u.difficulty,
                elapsedDays = outcome.elapsedDays,
                scheduledDays = outcome.scheduledDays,
                reviewedAtUtcMs = nowUtcMs,
                localDate = localDate.toString()
            )
        )
        incrementDailyActivity(localDate = localDate, nowUtcMs = nowUtcMs, addReviews = 1)
        onProgressChanged()
        return outcome
    }

    suspend fun recordLabVisit(
        courseSlug: String,
        activeSec: Int,
        nowUtcMs: Long = System.currentTimeMillis(),
        localDate: LocalDate = LocalDate.now()
    ) {
        val prev = labProgressDao.getByCourse(courseSlug)
        val safeSec = activeSec.coerceAtLeast(0)
        val newTotalSec = (prev?.totalActiveSec ?: 0) + safeSec
        val wasExplored = (prev?.exploredAtUtcMs ?: 0L) > 0L
        val nowExplored = wasExplored || safeSec >= 10 || newTotalSec >= 10
        val exploredAt = when {
            wasExplored -> prev!!.exploredAtUtcMs
            nowExplored -> nowUtcMs
            else -> 0L
        }
        labProgressDao.upsert(
            LabProgressEntity(
                courseSlug = courseSlug,
                exploredAtUtcMs = exploredAt,
                visitCount = (prev?.visitCount ?: 0) + 1,
                totalActiveSec = newTotalSec
            )
        )
        if (!wasExplored && nowExplored) {
            incrementDailyActivity(
                localDate = localDate,
                nowUtcMs = nowUtcMs,
                addLabs = 1
            )
        }
        onProgressChanged()
    }

    suspend fun recordBridgeExplored(
        bridgeId: String,
        nowUtcMs: Long = System.currentTimeMillis(),
        localDate: LocalDate = LocalDate.now()
    ) {
        bridgeExplorationDao.upsert(BridgeExplorationEntity(bridgeId = bridgeId, exploredAtUtcMs = nowUtcMs))
        incrementDailyActivity(localDate = localDate, nowUtcMs = nowUtcMs, addBridges = 1)
        onProgressChanged()
    }

    suspend fun getBridgesByPillar(pillarId: String): List<ConceptBridgeEntity> =
        bridgeDao.getByPillar(pillarId)

    suspend fun pinActiveTrack(trackId: String, trackType: String = "course", nowUtcMs: Long = System.currentTimeMillis()) {
        val existing = activeTrackDao.getAll()
        if (existing.any { it.trackId == trackId }) return
        if (existing.size >= 2) {
            val oldest = existing.minByOrNull { it.addedAtUtcMs } ?: existing.first()
            activeTrackDao.deleteById(oldest.trackId)
        }
        activeTrackDao.upsert(
            ActiveTrackEntity(
                trackId = trackId,
                trackType = trackType,
                priorityOrder = existing.size,
                addedAtUtcMs = nowUtcMs
            )
        )
        onProgressChanged()
    }

    suspend fun unpinActiveTrack(trackId: String) {
        activeTrackDao.deleteById(trackId)
        onProgressChanged()
    }

    suspend fun setOnlyActiveTrack(trackId: String, trackType: String = "course", nowUtcMs: Long = System.currentTimeMillis()) {
        activeTrackDao.deleteAll()
        activeTrackDao.upsert(
            ActiveTrackEntity(
                trackId = trackId,
                trackType = trackType,
                priorityOrder = 0,
                addedAtUtcMs = nowUtcMs
            )
        )
        onProgressChanged()
    }

    suspend fun toggleBookmark(
        targetKey: String,
        targetType: String,
        targetId: String,
        courseSlug: String,
        chapterSlug: String? = null,
        titleSnapshot: String,
        nowUtcMs: Long = System.currentTimeMillis()
    ): Boolean {
        val existing = bookmarkDao.getByKey(targetKey)
        return if (existing != null) {
            bookmarkDao.deleteByKey(targetKey)
            false
        } else {
            bookmarkDao.upsert(
                BookmarkEntity(
                    targetKey = targetKey,
                    targetType = targetType,
                    targetId = targetId,
                    courseSlug = courseSlug,
                    chapterSlug = chapterSlug,
                    titleSnapshot = titleSnapshot,
                    createdAtUtcMs = nowUtcMs
                )
            )
            true
        }
    }

    suspend fun saveNote(
        targetKey: String,
        targetType: String,
        targetId: String,
        courseSlug: String,
        chapterSlug: String? = null,
        titleSnapshot: String,
        body: String,
        updatedAtUtcMs: Long = System.currentTimeMillis()
    ) {
        if (body.isBlank()) {
            noteDao.deleteByKey(targetKey)
        } else {
            noteDao.upsert(
                UserNoteEntity(
                    targetKey = targetKey,
                    targetType = targetType,
                    targetId = targetId,
                    courseSlug = courseSlug,
                    chapterSlug = chapterSlug,
                    titleSnapshot = titleSnapshot,
                    body = body,
                    updatedAtUtcMs = updatedAtUtcMs
                )
            )
        }
    }

    private suspend fun incrementDailyActivity(
        localDate: LocalDate,
        nowUtcMs: Long,
        addMicroCards: Int = 0,
        addReviews: Int = 0,
        addChapters: Int = 0,
        addLabs: Int = 0,
        addBridges: Int = 0
    ) {
        val dateStr = localDate.toString()
        val prev = dailyActivityDao.getByDate(dateStr) ?: DailyActivityEntity(localDate = dateStr)
        val prefs = prefsRepo.current()
        val nextMicro = prev.microCardsDone + addMicroCards
        val nextReviews = prev.reviewsDone + addReviews
        val nextChapters = prev.chaptersDone + addChapters
        val nextLabs = prev.labsExplored + addLabs
        val nextBridges = prev.bridgesDone + addBridges
        val floorActions = minOf(3, prefs.dailyNewMicroCards + 1)
        val dueUnlocked = (fsrsDao.getDueLearning(nowUtcMs).size +
            fsrsDao.getDueReviews(nowUtcMs).size +
            fsrsDao.getUnlockedNewDue(nowUtcMs).size)
        val totalDueToday = dueUnlocked + nextReviews
        val requiredDue = minOf(totalDueToday, prefs.dailyReviewCap)
        val nowFloorMet = prev.floorMet || ConsistencyCalculator.isFloorMet(
            microCardsDone = nextMicro,
            reviewsDone = nextReviews,
            chaptersDone = nextChapters,
            labsExplored = nextLabs,
            dailyReviewCap = prefs.dailyReviewCap,
            dailyFloorActions = floorActions,
            dueReviewsAtStart = requiredDue
        )
        dailyActivityDao.upsert(
            prev.copy(
                microCardsDone = nextMicro,
                reviewsDone = nextReviews,
                chaptersDone = nextChapters,
                labsExplored = nextLabs,
                bridgesDone = nextBridges,
                floorMet = nowFloorMet,
                floorMetAtUtcMs = if (nowFloorMet && prev.floorMetAtUtcMs == null) nowUtcMs else prev.floorMetAtUtcMs
            )
        )
        if (!prev.floorMet && nowFloorMet) {
            onFloorMet()
        }
    }
}
