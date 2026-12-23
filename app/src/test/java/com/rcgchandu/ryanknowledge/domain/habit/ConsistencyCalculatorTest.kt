package com.rcgchandu.ryanknowledge.domain.habit

import com.rcgchandu.ryanknowledge.data.progress.DailyActivityEntity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class ConsistencyCalculatorTest {

    @Test
    fun computesGraceDaysAndWeeklyRhythmWithoutHarshReset() {
        // Wednesday of ISO week 2025-01-13..2025-01-19
        val today = LocalDate.of(2025, 1, 15)
        val activities = listOf(
            DailyActivityEntity(localDate = "2025-01-13", microCardsDone = 2, floorMet = true),
            DailyActivityEntity(localDate = "2025-01-15", microCardsDone = 1, floorMet = true)
        )
        val snap = ConsistencyCalculator.computeSnapshot(activities, today, weeklyTarget = 5, cardsMastered = 12)
        assertTrue(snap.floorMetToday)
        assertEquals(2, snap.weeklyActiveDays)
        assertEquals(5, snap.weeklyTarget)
        assertEquals(1, snap.graceDaysUsed) // Tuesday missed -> absorbed as Grace Day
        assertEquals(1, snap.graceDaysRemaining)
        assertEquals(2, snap.totalActiveDays)
        assertEquals(12, snap.cardsMastered)
        assertFalse(snap.weeklyGoalMet)
        assertEquals(DayStatus.GRACE, snap.weekCells[1].status)
    }

    @Test
    fun floorMetSupportsSessionOrEquivalentStudy() {
        assertTrue(ConsistencyCalculator.isFloorMet(1, 5, 0, 0, dailyReviewCap = 5, dailyFloorActions = 3))
        assertTrue(ConsistencyCalculator.isFloorMet(0, 0, 1, 2, dailyReviewCap = 5, dailyFloorActions = 3))
        assertFalse(ConsistencyCalculator.isFloorMet(1, 0, 0, 0, dailyReviewCap = 5, dailyFloorActions = 3))
    }
}
