package com.rcgchandu.ryanknowledge.data.sync

import android.content.Context
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import com.rcgchandu.ryanknowledge.data.content.ContentDatabase
import com.rcgchandu.ryanknowledge.data.content.ContentSeeder
import com.rcgchandu.ryanknowledge.data.prefs.UserPreferencesRepository
import com.rcgchandu.ryanknowledge.notifications.DailyNudgeScheduler
import kotlinx.coroutines.test.runTest
import okhttp3.OkHttpClient
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File
import java.time.LocalDateTime

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
class DeltaSyncAndNudgeTest {
    private lateinit var server: MockWebServer
    private lateinit var contentDb: ContentDatabase
    private lateinit var overlayDir: File

    @Before
    fun setUp() {
        server = MockWebServer()
        server.start()
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        contentDb = Room.inMemoryDatabaseBuilder(ctx, ContentDatabase::class.java)
            .allowMainThreadQueries()
            .build()
        overlayDir = File(ctx.noBackupFilesDir, "sync_test_overlay").apply {
            deleteRecursively()
            mkdirs()
        }
    }

    @After
    fun tearDown() {
        server.shutdown()
        contentDb.close()
        overlayDir.deleteRecursively()
    }

    @Test
    fun syncHandles304SchemaGuardAndSha256MismatchRollback() = runTest {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        val prefs = UserPreferencesRepository(ctx)
        val seeder = ContentSeeder(ctx, contentDb, overlayDir)
        val manager = DeltaSyncManager(
            context = ctx,
            contentDb = contentDb,
            contentSeeder = seeder,
            prefsRepo = prefs,
            okHttpClient = OkHttpClient(),
            baseUrl = server.url("/").toString().trimEnd('/'),
            overlayDir = overlayDir
        )

        // 1. HTTP 304 Not Modified
        server.enqueue(MockResponse().setResponseCode(304))
        assertTrue(manager.syncNow() is SyncResult.UpToDate)

        // 2. schemaVersion > 1 rejected cleanly
        server.enqueue(
            MockResponse().setResponseCode(200)
                .setBody("""{"schemaVersion":2,"repoVersion":"3.0","contentHash":"abc","stats":{},"files":{}}""")
        )
        val schemaRes = manager.syncNow()
        assertTrue(schemaRes is SyncResult.AppUpdateRequired)

        // 3. SHA-256 mismatch aborts without mutating live overlay
        val badBody = """{"bridges":[]}"""
        server.enqueue(
            MockResponse().setResponseCode(200)
                .setBody(
                    """{"schemaVersion":1,"repoVersion":"2.3.1","contentHash":"newhash","stats":{},"files":{"bridges.json":{"sha256":"0000000000000000000000000000000000000000000000000000000000000000","bytes":${badBody.toByteArray().size},"kind":"bridges"}}}"""
                )
        )
        server.enqueue(MockResponse().setResponseCode(200).setBody(badBody))
        val failRes = manager.syncNow()
        assertTrue(failRes is SyncResult.Failed)
        assertTrue(!File(overlayDir, "bridges.json").exists())

        // 4. Valid delta succeeds and persists bridges.json
        val validSha = DeltaSyncManager.sha256Hex(badBody.toByteArray())
        server.enqueue(
            MockResponse().setResponseCode(200)
                .setBody(
                    """{"schemaVersion":1,"repoVersion":"2.3.1","contentHash":"validhash","stats":{},"files":{"bridges.json":{"sha256":"$validSha","bytes":${badBody.toByteArray().size},"kind":"bridges"}}}"""
                )
        )
        server.enqueue(MockResponse().setResponseCode(200).setBody(badBody))
        val okRes = manager.syncNow()
        assertTrue(okRes is SyncResult.Updated)
        assertTrue(File(overlayDir, "bridges.json").isFile)
    }

    @Test
    fun dailyNudgeDelayTargetsTodayOrTomorrow() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        val prefs = UserPreferencesRepository(ctx)
        val scheduler = DailyNudgeScheduler(ctx, prefs)

        // 18:00 -> 20:00 = 2 hours
        val msSameDay = scheduler.computeDelayMs(1200, LocalDateTime.of(2025, 1, 15, 18, 0))
        assertEquals(2L * 3600L * 1000L, msSameDay)

        // 21:00 -> tomorrow 20:00 = 23 hours
        val msNextDay = scheduler.computeDelayMs(1200, LocalDateTime.of(2025, 1, 15, 21, 0))
        assertEquals(23L * 3600L * 1000L, msNextDay)
    }
}
