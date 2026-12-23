package com.rcgchandu.ryanknowledge.widget

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import kotlin.math.roundToInt

/**
 * Renders an anti-aliased circular progress ring onto a compact 144x144 ARGB_8888 Bitmap (~83 KB)
 * safe for Jetpack Glance RemoteViews memory budgets.
 */
object ProgressRingBitmapRenderer {
    const val DEFAULT_SIZE_PX = 144

    fun render(
        progress: Float,
        isDark: Boolean = false,
        sizePx: Int = DEFAULT_SIZE_PX,
        label: String? = null
    ): Bitmap {
        val clampedSize = sizePx.coerceIn(48, 144)
        val clampedProgress = if (progress.isNaN()) 0f else progress.coerceIn(0f, 1f)
        val bitmap = Bitmap.createBitmap(clampedSize, clampedSize, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)

        val strokeWidth = clampedSize * 0.11f
        val pad = strokeWidth * 0.65f
        val rect = RectF(pad, pad, clampedSize - pad, clampedSize - pad)

        val trackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            this.strokeWidth = strokeWidth
            strokeCap = Paint.Cap.ROUND
            color = if (isDark) 0xFF242936.toInt() else 0xFFE4DFD5.toInt()
        }
        val activeColor = when {
            clampedProgress >= 1f -> if (isDark) 0xFF4ADE80.toInt() else 0xFF15803D.toInt()
            isDark -> 0xFF60A5FA.toInt()
            else -> 0xFF2563EB.toInt()
        }
        val indicatorPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            this.strokeWidth = strokeWidth
            strokeCap = Paint.Cap.ROUND
            color = activeColor
        }

        canvas.drawArc(rect, 0f, 360f, false, trackPaint)
        if (clampedProgress > 0f) {
            canvas.drawArc(rect, -90f, clampedProgress * 360f, false, indicatorPaint)
        }

        val text = label ?: "${(clampedProgress * 100f).roundToInt()}%"
        val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = if (isDark) 0xFFECEEF2.toInt() else 0xFF1C1917.toInt()
            textAlign = Paint.Align.CENTER
            textSize = clampedSize * 0.23f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val y = (clampedSize / 2f) - ((textPaint.descent() + textPaint.ascent()) / 2f)
        canvas.drawText(text, clampedSize / 2f, y, textPaint)

        return bitmap
    }
}
