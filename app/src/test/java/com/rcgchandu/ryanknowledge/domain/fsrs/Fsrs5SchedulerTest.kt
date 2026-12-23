package com.rcgchandu.ryanknowledge.domain.fsrs

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class Fsrs5SchedulerTest {
    private val baseMs = 1736942400000L

    @Test
    fun retrievabilityMatchesGoldenVectors() {
        assertEquals(1.0, Fsrs5Scheduler.retrievability(0.0, 3.173), 1e-6)
        assertEquals(0.9, Fsrs5Scheduler.retrievability(3.173, 3.173), 1e-6)
        assertEquals(0.9, Fsrs5Scheduler.retrievability(10.0, 10.0), 1e-6)
        assertEquals(0.766131, Fsrs5Scheduler.retrievability(30.0, 10.0), 1e-4)
        assertEquals(1.0, Fsrs5Scheduler.retrievability(-5.0, 10.0), 1e-6)
    }

    @Test
    fun newCardTransitionsMatchTsFsrsV471() {
        val newCard = FsrsCardState(cardId = "c1", state = FsrsState.NEW)

        val forgot = Fsrs5Scheduler.review(newCard, RecallRating.FORGOT, baseMs, enableFuzz = false)
        assertEquals(FsrsState.LEARNING, forgot.updatedCard.state)
        assertEquals(0.40255, forgot.updatedCard.stability, 0.005)
        assertEquals(7.1949, forgot.updatedCard.difficulty, 0.05)
        assertEquals(0, forgot.scheduledDays)
        assertTrue(forgot.requeueInSession)

        val fuzzy = Fsrs5Scheduler.review(newCard, RecallRating.FUZZY, baseMs, enableFuzz = false)
        assertEquals(FsrsState.REVIEW, fuzzy.updatedCard.state)
        assertEquals(1.18385, fuzzy.updatedCard.stability, 0.005)
        assertEquals(6.488305, fuzzy.updatedCard.difficulty, 0.05)
        assertEquals(1, fuzzy.scheduledDays)
        assertFalse(fuzzy.requeueInSession)

        val gotIt = Fsrs5Scheduler.review(newCard, RecallRating.GOT_IT, baseMs, enableFuzz = false)
        assertEquals(FsrsState.REVIEW, gotIt.updatedCard.state)
        assertEquals(3.173, gotIt.updatedCard.stability, 0.005)
        assertEquals(5.282434, gotIt.updatedCard.difficulty, 0.05)
        assertEquals(3, gotIt.scheduledDays)
        assertFalse(gotIt.requeueInSession)
    }

    @Test
    fun reviewTransitionsAndPostLapseCapMatchGoldenVectors() {
        val newCard = FsrsCardState(cardId = "c2", state = FsrsState.NEW)
        val afterGotIt = Fsrs5Scheduler.review(newCard, RecallRating.GOT_IT, baseMs, enableFuzz = false).updatedCard
        val day3Ms = baseMs + 3L * Fsrs5Scheduler.DAY_MS

        val revFuzzy = Fsrs5Scheduler.review(afterGotIt, RecallRating.FUZZY, day3Ms, enableFuzz = false)
        assertEquals(4.924512, revFuzzy.updatedCard.stability, 0.08)
        assertEquals(6.03495, revFuzzy.updatedCard.difficulty, 0.08)
        assertEquals(5, revFuzzy.scheduledDays)

        val revGotIt = Fsrs5Scheduler.review(afterGotIt, RecallRating.GOT_IT, day3Ms, enableFuzz = false)
        assertEquals(10.738926, revGotIt.updatedCard.stability, 0.08)
        assertEquals(5.272968, revGotIt.updatedCard.difficulty, 0.08)
        assertEquals(11, revGotIt.scheduledDays)

        val revForgot = Fsrs5Scheduler.review(afterGotIt, RecallRating.FORGOT, day3Ms, enableFuzz = false)
        assertEquals(FsrsState.RELEARNING, revForgot.updatedCard.state)
        assertEquals(1.055561, revForgot.updatedCard.stability, 0.08)
        assertEquals(6.796933, revForgot.updatedCard.difficulty, 0.08)
        assertEquals(1, revForgot.updatedCard.lapses)
        assertTrue(revForgot.requeueInSession)

        // Post-lapse short-term cap on long-overdue lapse
        val afterFuzzy = Fsrs5Scheduler.review(newCard, RecallRating.FUZZY, baseMs, enableFuzz = false).updatedCard
        val overdueForgot = Fsrs5Scheduler.review(
            afterFuzzy,
            RecallRating.FORGOT,
            baseMs + 30L * Fsrs5Scheduler.DAY_MS,
            enableFuzz = false
        )
        assertTrue(overdueForgot.updatedCard.stability <= 1.18385)
        assertEquals(0.840939, overdueForgot.updatedCard.stability, 0.08)
    }

    @Test
    fun sameDayShortTermStabilityAndFiveStepTrajectory() {
        val learning = Fsrs5Scheduler.review(FsrsCardState(cardId = "c3"), RecallRating.FORGOT, baseMs, false).updatedCard
        assertEquals(0.201689, Fsrs5Scheduler.review(learning, RecallRating.FORGOT, baseMs, false).updatedCard.stability, 0.03)
        assertEquals(0.338078, Fsrs5Scheduler.review(learning, RecallRating.FUZZY, baseMs, false).updatedCard.stability, 0.03)
        assertEquals(0.566698, Fsrs5Scheduler.review(learning, RecallRating.GOT_IT, baseMs, false).updatedCard.stability, 0.03)

        var card = FsrsCardState(cardId = "traj")
        var now = baseMs
        val expectedDays = listOf(3, 11, 35, 101, 269)
        for (exp in expectedDays) {
            val out = Fsrs5Scheduler.review(card, RecallRating.GOT_IT, now, enableFuzz = false)
            assertEquals(exp, out.scheduledDays)
            card = out.updatedCard
            now = out.dueUtcMs
        }
    }
}
