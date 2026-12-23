package com.rcgchandu.ryanknowledge.domain.session

import com.rcgchandu.ryanknowledge.data.content.ConceptBridgeEntity
import com.rcgchandu.ryanknowledge.data.content.CourseEntity
import com.rcgchandu.ryanknowledge.data.content.MicroCardEntity
import com.rcgchandu.ryanknowledge.data.content.RecallCardEntity
import com.rcgchandu.ryanknowledge.data.progress.FsrsCardStateEntity
import com.rcgchandu.ryanknowledge.domain.fsrs.FsrsCardState
import com.rcgchandu.ryanknowledge.domain.fsrs.FsrsState

sealed interface SessionItem {
    val itemId: String
    val kind: String
    val courseSlug: String
    val title: String

    data class MicroCardItem(
        val microCard: MicroCardEntity,
        val chapterTitle: String,
        val courseTitle: String,
        val pillarId: String
    ) : SessionItem {
        override val itemId: String get() = microCard.id
        val microCardId: String get() = microCard.id
        override val kind: String get() = "micro_card"
        override val courseSlug: String get() = microCard.courseSlug
        val chapterSlug: String get() = microCard.chapterSlug
        override val title: String get() = microCard.title
    }

    data class RecallItem(
        val recallCard: RecallCardEntity,
        val stateEntity: FsrsCardStateEntity
    ) : SessionItem {
        override val itemId: String get() = recallCard.id
        val cardId: String get() = recallCard.id
        val recallCardId: String get() = recallCard.id
        override val kind: String get() = "recall"
        override val courseSlug: String
            get() = extractFirstCourseSlug(recallCard.coursesJson)
        override val title: String get() = recallCard.front
        fun toFsrsState(): FsrsCardState = FsrsCardState(
            cardId = stateEntity.cardId,
            state = FsrsState.fromNameOrCode(stateEntity.state),
            stability = stateEntity.stability,
            difficulty = stateEntity.difficulty,
            dueUtcMs = stateEntity.dueUtcMs,
            lastReviewUtcMs = stateEntity.lastReviewUtcMs,
            elapsedDays = stateEntity.elapsedDays,
            scheduledDays = stateEntity.scheduledDays,
            reps = stateEntity.reps,
            lapses = stateEntity.lapses,
            unlockedAtUtcMs = stateEntity.unlockedAtUtcMs,
            unlockSource = stateEntity.unlockSource
        )
    }

    data class BridgeItem(
        val bridge: ConceptBridgeEntity
    ) : SessionItem {
        override val itemId: String get() = "bridge:${bridge.id}"
        val bridgeId: String get() = bridge.id
        override val kind: String get() = "bridge"
        override val courseSlug: String get() = extractFirstCourseSlug(bridge.coursesJson)
        override val title: String get() = bridge.title
    }

    data class LabBonusItem(
        val course: CourseEntity,
        val chapterSlug: String
    ) : SessionItem {
        override val itemId: String get() = "lab:${course.slug}"
        override val kind: String get() = "lab_bonus"
        override val courseSlug: String get() = course.slug
        override val title: String get() = course.labTitle.ifBlank { "${course.shortTitle} Lab" }
    }
}

data class SessionDeck(
    val items: List<SessionItem>,
    val estimatedMinutes: Int,
    val floorTargetCount: Int,
    val floorAlreadyMet: Boolean,
    val dueRecallsCount: Int,
    val nextTeaserTitle: String
) {
    val microCards: List<SessionItem.MicroCardItem>
        get() = items.filterIsInstance<SessionItem.MicroCardItem>()
    val recalls: List<SessionItem.RecallItem>
        get() = items.filterIsInstance<SessionItem.RecallItem>()
    val bridges: List<SessionItem.BridgeItem>
        get() = items.filterIsInstance<SessionItem.BridgeItem>()
    val labBonuses: List<SessionItem.LabBonusItem>
        get() = items.filterIsInstance<SessionItem.LabBonusItem>()
}

private fun extractFirstCourseSlug(coursesJson: String): String {
    val trimmed = coursesJson.trim().removePrefix("[").removeSuffix("]").trim()
    if (trimmed.isEmpty()) return ""
    return trimmed.substringBefore(",").trim().trim('"')
}
