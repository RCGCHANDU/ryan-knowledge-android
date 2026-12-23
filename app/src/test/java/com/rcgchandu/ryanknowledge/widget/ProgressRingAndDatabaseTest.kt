package com.rcgchandu.ryanknowledge.widget

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import com.rcgchandu.ryanknowledge.data.content.ContentDatabase
import com.rcgchandu.ryanknowledge.data.content.ContentSeeder
import com.rcgchandu.ryanknowledge.data.content.Fts4QuerySanitizer
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class ProgressRingAndDatabaseTest {

    @Test
    fun progressRingBitmapRespectsSizeAndMemoryBounds() {
        val bmp = ProgressRingBitmapRenderer.render(0.6f, isDark = false, sizePx = 144, label = "60%")
        assertEquals(144, bmp.width)
        assertEquals(144, bmp.height)
        assertTrue(bmp.byteCount <= 144 * 144 * 4)
        bmp.recycle()
    }

    @Test
    fun contentSeederPopulatesFullLibraryAndFts4SearchWorks() = runTest {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        val db = ContentDatabase.create(ctx)
        try {
            val seeder = ContentSeeder(ctx, db)
            val seeded = seeder.ensureSeeded(force = true)
            assertTrue(seeded)
            assertEquals(335, db.chapterDao().countChapters())
            assertEquals(4962, db.microCardDao().countCards())
            assertEquals(4112, db.recallCardDao().countRecallCards())
            assertEquals(2310, db.glossaryDao().countGlossaryTerms())
            assertEquals(43, db.bridgeDao().countBridges())

            val q = Fts4QuerySanitizer.sanitize("entropy")!!
            val hits = db.searchDao().search(q, null, "%entropy%", 20)
            assertTrue("Expected FTS4 search hits for 'entropy'", hits.isNotEmpty())
        } finally {
            db.close()
        }
    }
}
