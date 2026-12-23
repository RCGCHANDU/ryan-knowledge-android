package com.rcgchandu.ryanknowledge.domain.habit

import java.time.LocalDate

enum class DayStatus {
    DONE,
    GRACE,
    PENDING,
    FUTURE
}

data class WeekDayCell(
    val date: LocalDate,
    val dayLabel: String,
    val status: DayStatus
)

data class ConsistencySnapshot(
    val today: LocalDate,
    val floorMetToday: Boolean,
    val todayProgressRatio: Float,
    val weeklyActiveDays: Int,
    val weeklyTarget: Int,
    val graceDaysUsed: Int,
    val graceDaysRemaining: Int,
    val weeklyGoalMet: Boolean,
    val weeksOnRhythm: Int,
    val totalActiveDays: Int,
    val cardsMastered: Int,
    val weekCells: List<WeekDayCell>,
    val statusMessage: String
)
