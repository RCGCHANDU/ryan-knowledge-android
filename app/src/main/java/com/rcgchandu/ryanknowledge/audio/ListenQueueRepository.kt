package com.rcgchandu.ryanknowledge.audio

import android.os.Bundle
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import com.rcgchandu.ryanknowledge.data.content.ChapterDao
import com.rcgchandu.ryanknowledge.data.content.MicroCardDao
import com.rcgchandu.ryanknowledge.domain.session.DailySessionBuilder
import com.rcgchandu.ryanknowledge.domain.session.SessionItem
import com.rcgchandu.ryanknowledge.domain.speech.SpeechTextNormalizer

data class ListenItem(
    val id: String,
    val title: String,
    val subtitle: String,
    val isRecall: Boolean,
    val spokenText: String,
    val questionTts: String = "",
    val answerTts: String = "",
    val courseSlug: String = "",
    val chapterSlug: String = ""
) {
    fun toMediaItem(): MediaItem {
        val extras = Bundle().apply {
            putBoolean("isRecall", isRecall)
            putString("spokenText", spokenText)
            putString("questionTts", questionTts)
            putString("answerTts", answerTts)
            putString("courseSlug", courseSlug)
            putString("chapterSlug", chapterSlug)
        }
        return MediaItem.Builder()
            .setMediaId(id)
            .setUri("ryanknowledge://listen/$id")
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle(title)
                    .setSubtitle(subtitle)
                    .setDescription(if (isRecall) answerTts else spokenText.take(180))
                    .setExtras(extras)
                    .build()
            )
            .build()
    }
}

class ListenQueueRepository(
    private val sessionBuilder: DailySessionBuilder,
    private val microCardDao: MicroCardDao,
    private val chapterDao: ChapterDao
) {
    private val inlineCache = LinkedHashMap<String, ListenItem>()

    suspend fun buildTodayQueue(): List<ListenItem> {
        val deck = sessionBuilder.buildTodayDeck()
        val items = deck.items.mapNotNull { item ->
            when (item) {
                is SessionItem.MicroCardItem -> {
                    val disableInline = item.courseSlug == "economics" || item.courseSlug == "academic-research-english"
                    val prose = item.microCard.ttsText.ifBlank {
                        SpeechTextNormalizer.normalize(item.microCard.plainText, disableInline)
                    }
                    ListenItem(
                        id = "mc:${item.microCardId}",
                        title = item.title,
                        subtitle = item.courseTitle,
                        isRecall = false,
                        spokenText = "${item.title}. $prose",
                        courseSlug = item.courseSlug,
                        chapterSlug = item.chapterSlug
                    )
                }
                is SessionItem.RecallItem -> {
                    val q = item.recallCard.frontTts.ifBlank { SpeechTextNormalizer.normalize(item.recallCard.front) }
                    val a = item.recallCard.backTts.ifBlank { SpeechTextNormalizer.normalize(item.recallCard.back) }
                    ListenItem(
                        id = "rc:${item.cardId}",
                        title = item.recallCard.front.take(80),
                        subtitle = "Recall · ${item.recallCard.hint}",
                        isRecall = true,
                        spokenText = "",
                        questionTts = q,
                        answerTts = a,
                        courseSlug = item.courseSlug
                    )
                }
                is SessionItem.BridgeItem -> ListenItem(
                    id = "br:${item.bridgeId}",
                    title = item.title,
                    subtitle = "Concept Bridge",
                    isRecall = false,
                    spokenText = "Concept Bridge: ${item.bridge.title}. ${item.bridge.summary}"
                )
                is SessionItem.LabBonusItem -> null
            }
        }
        cache(items)
        return items
    }

    suspend fun buildChapterQueue(courseSlug: String, chapterSlug: String): List<ListenItem> {
        val chapter = chapterDao.getChapter(courseSlug, chapterSlug) ?: return emptyList()
        val disableInline = courseSlug == "economics" || courseSlug == "academic-research-english"
        val cards = microCardDao.getCardsForChapter(courseSlug, chapterSlug)
        val items = cards.map { c ->
            val prose = c.ttsText.ifBlank { SpeechTextNormalizer.normalize(c.plainText, disableInline) }
            ListenItem(
                id = "mc:${c.id}",
                title = c.title,
                subtitle = chapter.title,
                isRecall = false,
                spokenText = "${c.title}. $prose",
                courseSlug = courseSlug,
                chapterSlug = chapterSlug
            )
        }
        cache(items)
        return items
    }

    fun resolve(mediaId: String): ListenItem? = inlineCache[mediaId]

    private fun cache(items: List<ListenItem>) {
        inlineCache.clear()
        items.forEach { inlineCache[it.id] = it }
    }
}
