package com.rcgchandu.ryanknowledge.domain.speech

/**
 * Splits normalized spoken prose at sentence boundaries so every chunk stays safely below
 * Android TextToSpeech.getMaxSpeechInputLength() (typically 4000 chars).
 */
object UtteranceChunker {
    private val SENTENCE_SPLIT_RE = Regex("(?<=[.!?])\\s+|\\n+")

    fun chunk(text: String, maxChars: Int = 3500): List<String> {
        val clean = text.trim()
        if (clean.isEmpty()) return emptyList()
        val limit = maxChars.coerceAtLeast(1)
        if (clean.length <= limit) return listOf(clean)

        val segments = SENTENCE_SPLIT_RE.split(clean).map { it.trim() }.filter { it.isNotEmpty() }
        val result = ArrayList<String>()
        val current = StringBuilder()

        fun flushCurrent() {
            if (current.isNotEmpty()) {
                result.add(current.toString().trim())
                current.setLength(0)
            }
        }

        for (seg in segments) {
            if (seg.length > limit) {
                flushCurrent()
                result.addAll(splitOversizedSegment(seg, limit))
            } else if (current.isEmpty()) {
                current.append(seg)
            } else if (current.length + 1 + seg.length <= limit) {
                current.append(' ').append(seg)
            } else {
                flushCurrent()
                current.append(seg)
            }
        }
        flushCurrent()
        return result
    }

    private fun splitOversizedSegment(segment: String, limit: Int): List<String> {
        val out = ArrayList<String>()
        var idx = 0
        while (idx < segment.length) {
            val end = (idx + limit).coerceAtMost(segment.length)
            if (end == segment.length) {
                out.add(segment.substring(idx, end).trim())
                break
            }
            val spaceIdx = segment.lastIndexOf(' ', end)
            val cut = if (spaceIdx > idx) spaceIdx else end
            val piece = segment.substring(idx, cut).trim()
            if (piece.isNotEmpty()) out.add(piece)
            idx = if (spaceIdx > idx) cut + 1 else cut
        }
        return out
    }
}
