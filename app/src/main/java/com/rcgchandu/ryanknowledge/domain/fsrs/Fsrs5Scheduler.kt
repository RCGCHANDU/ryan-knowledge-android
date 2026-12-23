package com.rcgchandu.ryanknowledge.domain.fsrs

import kotlin.math.exp
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.roundToInt
import kotlin.random.Random

/**
 * Pure-Kotlin FSRS-5.0 scheduler (19 weights verified from open-spaced-repetition/ts-fsrs@v4.7.1)
 * with 3-button low-friction UX (Forgot=1, Fuzzy=2, Got it=3) and single-pass graduation on New.
 */
object Fsrs5Scheduler {
    const val DECAY: Double = -0.5
    const val FACTOR: Double = 19.0 / 81.0
    const val S_MIN: Double = 0.01
    const val DEFAULT_REQUEST_RETENTION: Double = 0.90
    const val DEFAULT_MAXIMUM_INTERVAL: Int = 36500
    const val DAY_MS: Long = 86_400_000L
    const val MINUTE_MS: Long = 60_000L

    val DEFAULT_W: DoubleArray = doubleArrayOf(
        0.40255,   // w[0]  init stability: Again (1)
        1.18385,   // w[1]  init stability: Hard  (2)
        3.173,     // w[2]  init stability: Good  (3)
        15.69105,  // w[3]  init stability: Easy  (4) — retained for D0(4) mean reversion
        7.1949,    // w[4]  init difficulty baseline
        0.5345,    // w[5]  init difficulty exponential factor
        1.4604,    // w[6]  difficulty update delta factor
        0.0046,    // w[7]  difficulty mean-reversion weight
        1.54575,   // w[8]  recall stability exponent
        0.1192,    // w[9]  recall stability negative power on S
        1.01925,   // w[10] recall stability retrievability exponent
        1.9395,    // w[11] forget stability multiplier
        0.11,      // w[12] forget stability negative power on D
        0.29605,   // w[13] forget stability power on (S + 1)
        2.2698,    // w[14] forget stability retrievability exponent
        0.2315,    // w[15] Hard stability penalty multiplier
        2.9898,    // w[16] Easy stability bonus multiplier
        0.51655,   // w[17] short-term stability exponent
        0.6621     // w[18] short-term stability grade offset
    )

    fun retrievability(elapsedDays: Double, stability: Double): Double {
        if (stability <= 0.0) return 0.0
        val t = max(0.0, elapsedDays)
        return (1.0 + FACTOR * t / stability).pow(DECAY)
    }

    fun review(
        card: FsrsCardState,
        rating: RecallRating,
        nowUtcMs: Long,
        enableFuzz: Boolean = true
    ): FsrsReviewOutcome = review(
        card = card,
        rating = rating,
        nowUtcMs = nowUtcMs,
        enableFuzz = enableFuzz,
        requestRetention = DEFAULT_REQUEST_RETENTION,
        maxInterval = DEFAULT_MAXIMUM_INTERVAL,
        w = DEFAULT_W
    )

    fun review(
        card: FsrsCardState,
        rating: RecallRating,
        nowUtcMs: Long,
        enableFuzz: Boolean,
        requestRetention: Double,
        maxInterval: Int = DEFAULT_MAXIMUM_INTERVAL,
        w: DoubleArray = DEFAULT_W
    ): FsrsReviewOutcome {
        val elapsedDays = if (card.lastReviewUtcMs == null) {
            0
        } else {
            val deltaMs = nowUtcMs - card.lastReviewUtcMs
            if (deltaMs <= 0L) 0 else (deltaMs / DAY_MS).toInt()
        }

        val prevState = card.state
        val g = rating.grade
        val seed = (card.cardId.hashCode().toLong() * 31L) xor (card.reps.toLong() * 17L) xor (nowUtcMs / DAY_MS)

        return when (prevState) {
            FsrsState.NEW -> reviewNew(card, rating, g, elapsedDays, nowUtcMs, enableFuzz, requestRetention, maxInterval, w, seed)
            FsrsState.LEARNING, FsrsState.RELEARNING -> reviewLearning(card, rating, g, elapsedDays, nowUtcMs, enableFuzz, requestRetention, maxInterval, w, seed)
            FsrsState.REVIEW -> reviewReview(card, rating, g, elapsedDays, nowUtcMs, enableFuzz, requestRetention, maxInterval, w, seed)
        }
    }

    fun previewIntervals(card: FsrsCardState, nowUtcMs: Long, requestRetention: Double = DEFAULT_REQUEST_RETENTION): Map<RecallRating, String> =
        RecallRating.entries.associateWith { rating ->
            val outcome = review(card, rating, nowUtcMs, enableFuzz = false, requestRetention = requestRetention)
            when {
                outcome.requeueInSession -> "soon"
                outcome.scheduledDays <= 1 -> "1d"
                outcome.scheduledDays < 30 -> "${outcome.scheduledDays}d"
                outcome.scheduledDays < 365 -> "${(outcome.scheduledDays / 30.0).roundToInt().coerceAtLeast(1)}mo"
                else -> String.format(java.util.Locale.US, "%.1fy", outcome.scheduledDays / 365.0)
            }
        }

    private fun reviewNew(
        card: FsrsCardState,
        rating: RecallRating,
        g: Int,
        elapsedDays: Int,
        nowUtcMs: Long,
        enableFuzz: Boolean,
        requestRetention: Double,
        maxInterval: Int,
        w: DoubleArray,
        seed: Long
    ): FsrsReviewOutcome {
        val sHard = initStability(2, w)
        val sGood = initStability(3, w)
        val hardIvl = max(1, nextInterval(sHard, 0, requestRetention, maxInterval, enableFuzz, seed))
        val goodIvl = max(hardIvl + 1, nextInterval(sGood, 0, requestRetention, maxInterval, enableFuzz, seed))

        val (newState, sPrime, dPrime, scheduledDays, dueUtcMs, requeue) = when (rating) {
            RecallRating.FORGOT -> Tuple6(
                FsrsState.LEARNING,
                initStability(1, w),
                initDifficulty(1, w),
                0,
                nowUtcMs + MINUTE_MS,
                true
            )
            RecallRating.FUZZY -> Tuple6(
                FsrsState.REVIEW,
                sHard,
                initDifficulty(2, w),
                hardIvl,
                nowUtcMs + hardIvl * DAY_MS,
                false
            )
            RecallRating.GOT_IT -> Tuple6(
                FsrsState.REVIEW,
                sGood,
                initDifficulty(3, w),
                goodIvl,
                nowUtcMs + goodIvl * DAY_MS,
                false
            )
        }

        val updated = card.copy(
            state = newState,
            stability = sPrime,
            difficulty = dPrime,
            dueUtcMs = dueUtcMs,
            lastReviewUtcMs = nowUtcMs,
            elapsedDays = elapsedDays,
            scheduledDays = scheduledDays,
            reps = card.reps + 1
        )
        return FsrsReviewOutcome(updated, rating, FsrsState.NEW, elapsedDays, scheduledDays, dueUtcMs, requeue)
    }

    private fun reviewLearning(
        card: FsrsCardState,
        rating: RecallRating,
        g: Int,
        elapsedDays: Int,
        nowUtcMs: Long,
        enableFuzz: Boolean,
        requestRetention: Double,
        maxInterval: Int,
        w: DoubleArray,
        seed: Long
    ): FsrsReviewOutcome {
        val curS = max(card.stability, S_MIN)
        val curD = card.difficulty.coerceIn(1.0, 10.0)
        val dPrime = nextDifficulty(curD, g, w)

        val sPrime = if (elapsedDays == 0) {
            shortTermStability(curS, g, w, maxInterval)
        } else {
            val r = retrievability(elapsedDays.toDouble(), curS)
            if (rating == RecallRating.FORGOT) {
                postLapseStability(curD, curS, r, w, maxInterval)
            } else {
                nextRecallStability(curD, curS, r, g, w, maxInterval)
            }
        }

        val (newState, scheduledDays, dueUtcMs, requeue) = if (rating == RecallRating.FORGOT) {
            Tuple4(card.state, 0, nowUtcMs + 5L * MINUTE_MS, true)
        } else {
            val ivl = max(1, nextInterval(sPrime, elapsedDays, requestRetention, maxInterval, enableFuzz, seed))
            Tuple4(FsrsState.REVIEW, ivl, nowUtcMs + ivl * DAY_MS, false)
        }

        val updated = card.copy(
            state = newState,
            stability = sPrime,
            difficulty = dPrime,
            dueUtcMs = dueUtcMs,
            lastReviewUtcMs = nowUtcMs,
            elapsedDays = elapsedDays,
            scheduledDays = scheduledDays,
            reps = card.reps + 1
        )
        return FsrsReviewOutcome(updated, rating, card.state, elapsedDays, scheduledDays, dueUtcMs, requeue)
    }

    private fun reviewReview(
        card: FsrsCardState,
        rating: RecallRating,
        g: Int,
        elapsedDays: Int,
        nowUtcMs: Long,
        enableFuzz: Boolean,
        requestRetention: Double,
        maxInterval: Int,
        w: DoubleArray,
        seed: Long
    ): FsrsReviewOutcome {
        val curS = max(card.stability, S_MIN)
        val curD = card.difficulty.coerceIn(1.0, 10.0)
        val r = retrievability(elapsedDays.toDouble(), curS)
        val dPrime = nextDifficulty(curD, g, w)

        if (rating == RecallRating.FORGOT) {
            val sPrime = postLapseStability(curD, curS, r, w, maxInterval)
            val due = nowUtcMs + 5L * MINUTE_MS
            val updated = card.copy(
                state = FsrsState.RELEARNING,
                stability = sPrime,
                difficulty = dPrime,
                dueUtcMs = due,
                lastReviewUtcMs = nowUtcMs,
                elapsedDays = elapsedDays,
                scheduledDays = 0,
                reps = card.reps + 1,
                lapses = card.lapses + 1
            )
            return FsrsReviewOutcome(updated, rating, FsrsState.REVIEW, elapsedDays, 0, due, true)
        }

        val sHard = if (elapsedDays == 0) {
            shortTermStability(curS, 2, w, maxInterval)
        } else {
            nextRecallStability(curD, curS, r, 2, w, maxInterval)
        }
        val sGood = if (elapsedDays == 0) {
            shortTermStability(curS, 3, w, maxInterval)
        } else {
            nextRecallStability(curD, curS, r, 3, w, maxInterval)
        }

        val rawHardIvl = nextInterval(sHard, elapsedDays, requestRetention, maxInterval, enableFuzz, seed)
        val rawGoodIvl = nextInterval(sGood, elapsedDays, requestRetention, maxInterval, enableFuzz, seed)
        val hardIvl = min(rawHardIvl, rawGoodIvl).coerceAtLeast(1)
        val goodIvl = max(rawGoodIvl, hardIvl + 1).coerceAtMost(maxInterval)

        val (sPrime, ivl) = if (rating == RecallRating.FUZZY) {
            sHard to hardIvl
        } else {
            sGood to goodIvl
        }
        val due = nowUtcMs + ivl * DAY_MS
        val updated = card.copy(
            state = FsrsState.REVIEW,
            stability = sPrime,
            difficulty = dPrime,
            dueUtcMs = due,
            lastReviewUtcMs = nowUtcMs,
            elapsedDays = elapsedDays,
            scheduledDays = ivl,
            reps = card.reps + 1
        )
        return FsrsReviewOutcome(updated, rating, FsrsState.REVIEW, elapsedDays, ivl, due, false)
    }

    private fun initStability(g: Int, w: DoubleArray): Double = max(w[g - 1], 0.1)

    private fun initDifficulty(g: Int, w: DoubleArray): Double =
        (w[4] - exp((g - 1) * w[5]) + 1.0).coerceIn(1.0, 10.0)

    private fun nextDifficulty(d: Double, g: Int, w: DoubleArray): Double {
        val deltaD = -w[6] * (g - 3)
        val dNext = d + (deltaD * (10.0 - d)) / 9.0
        val meanTarget = initDifficulty(4, w)
        return (w[7] * meanTarget + (1.0 - w[7]) * dNext).coerceIn(1.0, 10.0)
    }

    private fun nextRecallStability(
        d: Double,
        s: Double,
        r: Double,
        g: Int,
        w: DoubleArray,
        maxInterval: Int
    ): Double {
        val hardPenalty = if (g == 2) w[15] else 1.0
        val growth = 1.0 + exp(w[8]) *
            (11.0 - d) *
            s.pow(-w[9]) *
            (exp(w[10] * (1.0 - r)) - 1.0) *
            hardPenalty
        return (s * growth).coerceIn(S_MIN, maxInterval.toDouble())
    }

    private fun nextForgetStability(
        d: Double,
        s: Double,
        r: Double,
        w: DoubleArray,
        maxInterval: Int
    ): Double {
        val sf = w[11] *
            d.pow(-w[12]) *
            ((s + 1.0).pow(w[13]) - 1.0) *
            exp(w[14] * (1.0 - r))
        return sf.coerceIn(S_MIN, maxInterval.toDouble())
    }

    private fun postLapseStability(
        d: Double,
        s: Double,
        r: Double,
        w: DoubleArray,
        maxInterval: Int
    ): Double {
        val sf = nextForgetStability(d, s, r, w, maxInterval)
        val shortTermCap = s / exp(w[17] * w[18])
        return min(shortTermCap, sf).coerceIn(S_MIN, maxInterval.toDouble())
    }

    private fun shortTermStability(s: Double, g: Int, w: DoubleArray, maxInterval: Int): Double {
        return (s * exp(w[17] * (g - 3 + w[18]))).coerceIn(S_MIN, maxInterval.toDouble())
    }

    private fun intervalModifier(requestRetention: Double): Double {
        val r = requestRetention.coerceIn(0.5, 0.99)
        return (r.pow(1.0 / DECAY) - 1.0) / FACTOR
    }

    private fun nextInterval(
        stability: Double,
        elapsedDays: Int,
        requestRetention: Double,
        maxInterval: Int,
        enableFuzz: Boolean,
        seed: Long
    ): Int {
        val raw = (stability * intervalModifier(requestRetention)).roundToInt().coerceIn(1, maxInterval)
        if (!enableFuzz || raw < 2.5) return raw
        val i = raw.toDouble()
        val delta = 1.0 +
            0.15 * max(min(i, 7.0) - 2.5, 0.0) +
            0.10 * max(min(i, 20.0) - 7.0, 0.0) +
            0.05 * max(i - 20.0, 0.0)
        var minIvl = max(2, (i - delta).roundToInt())
        val maxIvl = min((i + delta).roundToInt(), maxInterval)
        if (raw > elapsedDays) {
            minIvl = max(minIvl, elapsedDays + 1)
        }
        minIvl = min(minIvl, maxIvl)
        if (minIvl >= maxIvl) return minIvl
        val rng = Random(seed)
        return minIvl + rng.nextInt(maxIvl - minIvl + 1)
    }

    private data class Tuple4<A, B, C, D>(val a: A, val b: B, val c: C, val d: D)
    private data class Tuple6<A, B, C, D, E, F>(val a: A, val b: B, val c: C, val d: D, val e: E, val f: F)
}
