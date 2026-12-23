package com.rcgchandu.ryanknowledge.domain.habit

import com.rcgchandu.ryanknowledge.data.progress.DailyActivityEntity
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.format.TextStyle
import java.time.temporal.TemporalAdjusters
import java.util.Locale

object ConsistencyCalculator {
    fun computeSnapshot(
        activities: List<DailyActivityEntity>,
        today: LocalDate,
        weeklyTarget: Int,
        cardsMastered: Int = 0,
        dailyFloorActions: Int = 3
    ): ConsistencySnapshot {
        val target = weeklyTarget.coerceIn(3, 7)
        val graceBudget = 7 - target
        val byDate = activities.associateBy { runCatching { LocalDate.parse(it.localDate) }.getOrNull() }
            .filterKeys { it != null }
            .mapKeys { it.key!! }

        val monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
        val todayAct = byDate[today]
        val floorMetToday = todayAct?.floorMet == true
        val actionsToday = (todayAct?.microCardsDone ?: 0) +
            (todayAct?.reviewsDone ?: 0) +
            (todayAct?.chaptersDone ?: 0) +
            (todayAct?.labsExplored ?: 0)
        val todayRatio = if (floorMetToday) {
            1.0f
        } else {
            (actionsToday.toFloat() / dailyFloorActions.coerceAtLeast(1).toFloat()).coerceIn(0f, 0.99f)
        }

        var weeklyActive = 0
        var pastMissed = 0
        val cells = (0..6).map { offset ->
            val d = monday.plusDays(offset.toLong())
            val done = byDate[d]?.floorMet == true
            val status = when {
                done -> {
                    weeklyActive++
                    DayStatus.DONE
                }
                d.isBefore(today) -> {
                    pastMissed++
                    if (pastMissed <= graceBudget) DayStatus.GRACE else DayStatus.PENDING
                }
                d.isEqual(today) -> DayStatus.PENDING
                else -> DayStatus.FUTURE
            }
            WeekDayCell(
                date = d,
                dayLabel = d.dayOfWeek.getDisplayName(TextStyle.SHORT, Locale.US).take(1),
                status = status
            )
        }

        val graceUsed = pastMissed.coerceAtMost(graceBudget)
        val graceRemaining = (graceBudget - graceUsed).coerceAtLeast(0)
        val weeklyGoalMet = weeklyActive >= target
        val totalActiveDays = byDate.values.count { it.floorMet }

        // Weeks on rhythm: count consecutive ISO weeks (ending at current week if met, else prior week)
        // with 1 flex recovery (target - 1 counts as steady, doesn't snap streak abruptly).
        var weeksOnRhythm = if (weeklyGoalMet) 1 else 0
        var cursorMonday = monday.minusWeeks(1)
        var flexUsed = false
        while (true) {
            val activeInWeek = (0..6).count { off -> byDate[cursorMonday.plusDays(off.toLong())]?.floorMet == true }
            if (activeInWeek >= target) {
                weeksOnRhythm++
                cursorMonday = cursorMonday.minusWeeks(1)
            } else if (!flexUsed && activeInWeek >= (target - 1).coerceAtLeast(1)) {
                flexUsed = true
                cursorMonday = cursorMonday.minusWeeks(1)
            } else {
                break
            }
        }

        val statusMessage = when {
            weeklyGoalMet && floorMetToday -> "Weekly rhythm met ($weeklyActive/$target) — nice work!"
            floorMetToday -> "Today's goal done · $weeklyActive/$target this week"
            graceUsed > 0 && weeklyActive + graceRemaining >= target ->
                "Grace day used · $weeklyActive/$target this week"
            else -> "$weeklyActive/$target active days this week · $graceRemaining grace left"
        }

        return ConsistencySnapshot(
            today = today,
            floorMetToday = floorMetToday,
            todayProgressRatio = todayRatio,
            weeklyActiveDays = weeklyActive,
            weeklyTarget = target,
            graceDaysUsed = graceUsed,
            graceDaysRemaining = graceRemaining,
            weeklyGoalMet = weeklyGoalMet,
            weeksOnRhythm = weeksOnRhythm,
            totalActiveDays = totalActiveDays,
            cardsMastered = cardsMastered,
            weekCells = cells,
            statusMessage = statusMessage
        )
    }

    fun isFloorMet(
        microCardsDone: Int,
        reviewsDone: Int,
        chaptersDone: Int,
        labsExplored: Int,
        dailyReviewCap: Int,
        dailyFloorActions: Int,
        dueReviewsAtStart: Int = dailyReviewCap
    ): Boolean {
        val requiredReviews = minOf(dueReviewsAtStart.coerceAtLeast(0), dailyReviewCap.coerceAtLeast(0))
        val sessionFloor = microCardsDone >= 1 && reviewsDone >= requiredReviews
        val equivalentFloor = (microCardsDone + reviewsDone + chaptersDone + labsExplored) >= dailyFloorActions.coerceAtLeast(1)
        return sessionFloor || equivalentFloor
    }
}
