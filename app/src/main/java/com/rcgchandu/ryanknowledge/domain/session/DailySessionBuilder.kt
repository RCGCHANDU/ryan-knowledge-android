package com.rcgchandu.ryanknowledge.domain.session

import com.rcgchandu.ryanknowledge.data.content.BridgeDao
import com.rcgchandu.ryanknowledge.data.content.CatalogDao
import com.rcgchandu.ryanknowledge.data.content.ChapterDao
import com.rcgchandu.ryanknowledge.data.content.LearningPathMilestoneDto
import com.rcgchandu.ryanknowledge.data.content.MicroCardDao
import com.rcgchandu.ryanknowledge.data.prefs.UserPreferencesRepository
import com.rcgchandu.ryanknowledge.data.progress.ActiveTrackDao
import com.rcgchandu.ryanknowledge.data.progress.ActiveTrackEntity
import com.rcgchandu.ryanknowledge.data.progress.BridgeExplorationDao
import com.rcgchandu.ryanknowledge.data.progress.DailyActivityDao
import com.rcgchandu.ryanknowledge.data.progress.LabProgressDao
import com.rcgchandu.ryanknowledge.data.progress.ProgressDao
import com.rcgchandu.ryanknowledge.domain.fsrs.Fsrs5Scheduler
import com.rcgchandu.ryanknowledge.domain.fsrs.ProgressiveUnlockEngine
import kotlinx.serialization.json.Json
import java.time.LocalDate
import kotlin.math.ceil

class DailySessionBuilder(
    private val catalogDao: CatalogDao,
    private val chapterDao: ChapterDao,
    private val microCardDao: MicroCardDao,
    private val bridgeDao: BridgeDao,
    private val activeTrackDao: ActiveTrackDao,
    private val progressDao: ProgressDao,
    private val labProgressDao: LabProgressDao,
    private val bridgeExplorationDao: BridgeExplorationDao,
    private val dailyActivityDao: DailyActivityDao,
    private val unlockEngine: ProgressiveUnlockEngine,
    private val prefsRepo: UserPreferencesRepository,
    private val json: Json = Json { ignoreUnknownKeys = true }
) {
    suspend fun buildTodayDeck(
        nowUtcMs: Long = System.currentTimeMillis(),
        localDate: LocalDate = LocalDate.now()
    ): SessionDeck {
        val prefs = prefsRepo.current()
        val tracks = ensureActiveTracks(nowUtcMs)
        val completedMicroIds = progressDao.getCompletedMicroCardIds().toHashSet()
        val todayActivity = dailyActivityDao.getByDate(localDate.toString())

        val (microItems, activeCourseSlugs, lastCompletedChapter) = pickSequentialMicroCards(
            tracks = tracks,
            completedMicroIds = completedMicroIds,
            limit = prefs.dailyNewMicroCards.coerceIn(1, 5)
        )

        val dueCandidates = unlockEngine.selectDueQueue(
            nowUtcMs = nowUtcMs,
            localDate = localDate,
            dailyReviewCap = prefs.dailyReviewCap,
            coldStartDiscovery = prefs.coldStartDiscovery,
            activeCourseSlugs = activeCourseSlugs
        )
        val recallItems = dueCandidates.map { SessionItem.RecallItem(it.card, it.state) }

        val bridgeItems = if (prefs.includeDailyBridge && (todayActivity?.bridgesDone ?: 0) == 0) {
            pickRelevantBridge(activeCourseSlugs)
        } else {
            emptyList()
        }

        val labBonusItems = pickLabBonusIfEligible(lastCompletedChapter, nowUtcMs)

        val allItems = ArrayList<SessionItem>()
        allItems.addAll(microItems)
        allItems.addAll(recallItems)
        allItems.addAll(bridgeItems)
        allItems.addAll(labBonusItems)

        val totalSeconds = microItems.sumOf { it.microCard.estSeconds } +
            recallItems.size * 20 +
            bridgeItems.size * 30
        val estimatedMinutes = maxOf(1, ceil(totalSeconds / 60.0).toInt())
        val floorTarget = maxOf(1, prefs.dailyNewMicroCards.coerceAtMost(2) + recallItems.size.coerceAtMost(prefs.dailyReviewCap))
        val teaser = allItems.firstOrNull()?.title ?: "Explore your next concept"

        return SessionDeck(
            items = allItems,
            estimatedMinutes = estimatedMinutes,
            floorTargetCount = floorTarget,
            floorAlreadyMet = todayActivity?.floorMet == true,
            dueRecallsCount = recallItems.size,
            nextTeaserTitle = teaser
        )
    }

    suspend fun buildKeepGoingBatch(
        count: Int = 3,
        excludeCardIds: Set<String> = emptySet(),
        nowUtcMs: Long = System.currentTimeMillis()
    ): List<SessionItem> {
        val safeCount = count.coerceIn(1, 10)
        val tracks = ensureActiveTracks(nowUtcMs)
        val completedMicroIds = progressDao.getCompletedMicroCardIds().toHashSet() + excludeCardIds
        val (items, _, _) = pickSequentialMicroCards(tracks, completedMicroIds, safeCount)
        return items
    }

    private suspend fun ensureActiveTracks(nowUtcMs: Long): List<ActiveTrackEntity> {
        val existing = activeTrackDao.getAll()
        if (existing.isNotEmpty()) return existing.take(2)

        val defaultPath = catalogDao.getLearningPathById(DEFAULT_PATH_ID)
            ?: catalogDao.getAllLearningPaths().firstOrNull()
        if (defaultPath != null) {
            val entity = ActiveTrackEntity(
                trackId = defaultPath.id,
                trackType = "path",
                priorityOrder = 0,
                addedAtUtcMs = nowUtcMs
            )
            activeTrackDao.upsert(entity)
            return listOf(entity)
        }
        val fallbackCourse = catalogDao.getAllCourses().firstOrNull() ?: return emptyList()
        val entity = ActiveTrackEntity(
            trackId = fallbackCourse.slug,
            trackType = "course",
            priorityOrder = 0,
            addedAtUtcMs = nowUtcMs
        )
        activeTrackDao.upsert(entity)
        return listOf(entity)
    }

    private suspend fun pickSequentialMicroCards(
        tracks: List<ActiveTrackEntity>,
        completedMicroIds: Set<String>,
        limit: Int
    ): Triple<List<SessionItem.MicroCardItem>, List<String>, Pair<String, String>?> {
        val coursesMap = catalogDao.getAllCourses().associateBy { it.slug }
        val activeCourseSlugs = LinkedHashSet<String>()
        val chapterQueues = ArrayList<List<Pair<String, String>>>()

        for (track in tracks.take(2)) {
            if (track.trackType == "path") {
                val path = catalogDao.getLearningPathById(track.trackId) ?: continue
                val milestones = runCatching {
                    json.decodeFromString<List<LearningPathMilestoneDto>>(path.milestonesJson)
                }.getOrDefault(emptyList())
                val pairs = milestones.map { it.course to it.chapter }
                milestones.forEach { activeCourseSlugs.add(it.course) }
                if (pairs.isNotEmpty()) chapterQueues.add(pairs)
            } else {
                activeCourseSlugs.add(track.trackId)
                val chapters = chapterDao.getChaptersForCourse(track.trackId)
                val lessonFirst = chapters.sortedBy {
                    when (it.chapterKind) {
                        "lesson" -> 0
                        "roadmap" -> 1
                        "workbook" -> 2
                        else -> 3
                    }
                }
                val pairs = lessonFirst.map { it.courseSlug to it.chapterSlug }
                if (pairs.isNotEmpty()) chapterQueues.add(pairs)
            }
        }

        // Round-robin across 1-2 active tracks
        val picked = ArrayList<SessionItem.MicroCardItem>(limit)
        val pickedIds = HashSet<String>()
        val candidateStreams = chapterQueues.map { queue ->
            val stream = ArrayList<SessionItem.MicroCardItem>()
            for ((courseSlug, chapterSlug) in queue) {
                val course = coursesMap[courseSlug] ?: continue
                val chapter = chapterDao.getChapter(courseSlug, chapterSlug) ?: continue
                if (chapter.chapterKind != "lesson") continue
                val cards = microCardDao.getCardsForChapter(courseSlug, chapterSlug)
                    .filter { it.cardKind != "outro" && it.cardKind != "solutions" }
                for (card in cards) {
                    if (card.id !in completedMicroIds) {
                        stream.add(
                            SessionItem.MicroCardItem(
                                microCard = card,
                                chapterTitle = chapter.title,
                                courseTitle = course.shortTitle.ifBlank { course.title },
                                pillarId = course.pillarId
                            )
                        )
                    }
                }
                if (stream.size >= limit + 2) break
            }
            stream
        }

        val indices = IntArray(candidateStreams.size)
        var progressed = true
        while (picked.size < limit && progressed) {
            progressed = false
            for (t in candidateStreams.indices) {
                if (picked.size >= limit) break
                val stream = candidateStreams[t]
                while (indices[t] < stream.size) {
                    val item = stream[indices[t]++]
                    if (pickedIds.add(item.microCardId)) {
                        picked.add(item)
                        progressed = true
                        break
                    }
                }
            }
        }

        // Detect if a chapter was recently completed (for optional lab bonus)
        val completedChapterKeys = progressDao.getCompletedChapterKeys()
        val lastChapter = completedChapterKeys.lastOrNull()?.let { key ->
            val idx = key.indexOf('/')
            if (idx > 0) key.substring(0, idx) to key.substring(idx + 1) else null
        }

        return Triple(picked, activeCourseSlugs.toList(), lastChapter)
    }

    private suspend fun pickRelevantBridge(activeCourseSlugs: List<String>): List<SessionItem.BridgeItem> {
        val allBridges = bridgeDao.getAll()
        if (allBridges.isEmpty()) return emptyList()
        val exploredIds = bridgeExplorationDao.getAll().map { it.bridgeId }.toHashSet()
        val unexplored = allBridges.filter { it.id !in exploredIds }.ifEmpty { allBridges }
        val relevant = unexplored.firstOrNull { br ->
            activeCourseSlugs.any { slug -> br.coursesJson.contains("\"$slug\"") }
        } ?: unexplored.first()
        return listOf(SessionItem.BridgeItem(relevant))
    }

    private suspend fun pickLabBonusIfEligible(
        lastCompletedChapter: Pair<String, String>?,
        nowUtcMs: Long
    ): List<SessionItem.LabBonusItem> {
        val (courseSlug, chapterSlug) = lastCompletedChapter ?: return emptyList()
        val course = catalogDao.getCourseBySlug(courseSlug) ?: return emptyList()
        val labProg = labProgressDao.getByCourse(courseSlug)
        val exploredRecently = labProg != null && (nowUtcMs - labProg.exploredAtUtcMs) < 7L * Fsrs5Scheduler.DAY_MS
        if (exploredRecently) return emptyList()
        return listOf(SessionItem.LabBonusItem(course, chapterSlug))
    }

    companion object {
        const val DEFAULT_PATH_ID = "polymath-sequence"
    }
}
