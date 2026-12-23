package com.rcgchandu.ryanknowledge

import android.content.Context
import androidx.webkit.WebViewAssetLoader
import com.rcgchandu.ryanknowledge.audio.ListenController
import com.rcgchandu.ryanknowledge.audio.ListenQueueRepository
import com.rcgchandu.ryanknowledge.data.content.ContentDatabase
import com.rcgchandu.ryanknowledge.data.content.ContentSeeder
import com.rcgchandu.ryanknowledge.data.prefs.UserPreferencesRepository
import com.rcgchandu.ryanknowledge.data.progress.UserProgressDatabase
import com.rcgchandu.ryanknowledge.data.sync.DeltaSyncManager
import com.rcgchandu.ryanknowledge.domain.fsrs.ProgressiveUnlockEngine
import com.rcgchandu.ryanknowledge.domain.session.DailySessionBuilder
import com.rcgchandu.ryanknowledge.domain.session.LearningRepository
import com.rcgchandu.ryanknowledge.notifications.DailyNudgeScheduler
import com.rcgchandu.ryanknowledge.webview.ReaderAssetLoader
import com.rcgchandu.ryanknowledge.widget.WidgetRefresher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class AppContainer(context: Context) {
    val appContext: Context = context.applicationContext
    private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    val preferencesRepository: UserPreferencesRepository by lazy {
        UserPreferencesRepository(appContext)
    }

    val contentDb: ContentDatabase by lazy {
        ContentDatabase.create(appContext)
    }

    val progressDb: UserProgressDatabase by lazy {
        UserProgressDatabase.create(appContext)
    }

    val contentSeeder: ContentSeeder by lazy {
        ContentSeeder(appContext, contentDb)
    }

    val widgetRefresher: WidgetRefresher by lazy {
        WidgetRefresher(appContext)
    }

    val dailyNudgeScheduler: DailyNudgeScheduler by lazy {
        DailyNudgeScheduler(appContext, preferencesRepository)
    }

    val readerAssetLoader: WebViewAssetLoader by lazy {
        ReaderAssetLoader.create(appContext)
    }

    val progressiveUnlockEngine: ProgressiveUnlockEngine by lazy {
        ProgressiveUnlockEngine(
            recallCardDao = contentDb.recallCardDao(),
            fsrsDao = progressDb.fsrsDao(),
            progressDao = progressDb.progressDao()
        )
    }

    val sessionBuilder: DailySessionBuilder by lazy {
        DailySessionBuilder(
            catalogDao = contentDb.catalogDao(),
            chapterDao = contentDb.chapterDao(),
            microCardDao = contentDb.microCardDao(),
            bridgeDao = contentDb.bridgeDao(),
            activeTrackDao = progressDb.activeTrackDao(),
            progressDao = progressDb.progressDao(),
            labProgressDao = progressDb.labProgressDao(),
            bridgeExplorationDao = progressDb.bridgeExplorationDao(),
            dailyActivityDao = progressDb.dailyActivityDao(),
            unlockEngine = progressiveUnlockEngine,
            prefsRepo = preferencesRepository
        )
    }

    val learningRepository: LearningRepository by lazy {
        LearningRepository(
            microCardDao = contentDb.microCardDao(),
            chapterDao = contentDb.chapterDao(),
            bridgeDao = contentDb.bridgeDao(),
            fsrsDao = progressDb.fsrsDao(),
            progressDao = progressDb.progressDao(),
            labProgressDao = progressDb.labProgressDao(),
            activeTrackDao = progressDb.activeTrackDao(),
            bookmarkDao = progressDb.bookmarkDao(),
            noteDao = progressDb.noteDao(),
            dailyActivityDao = progressDb.dailyActivityDao(),
            bridgeExplorationDao = progressDb.bridgeExplorationDao(),
            unlockEngine = progressiveUnlockEngine,
            prefsRepo = preferencesRepository,
            onFloorMet = { dailyNudgeScheduler.dismissNotification() },
            onProgressChanged = { appScope.launch { widgetRefresher.refreshAll() } }
        )
    }

    val listenQueueRepository: ListenQueueRepository by lazy {
        ListenQueueRepository(
            sessionBuilder = sessionBuilder,
            microCardDao = contentDb.microCardDao(),
            chapterDao = contentDb.chapterDao()
        )
    }

    val listenController: ListenController by lazy {
        ListenController(
            context = appContext,
            queueRepository = listenQueueRepository,
            prefsRepo = preferencesRepository
        )
    }

    val deltaSyncManager: DeltaSyncManager by lazy {
        DeltaSyncManager(
            context = appContext,
            contentDb = contentDb,
            contentSeeder = contentSeeder,
            prefsRepo = preferencesRepository,
            widgetRefresher = widgetRefresher
        )
    }
}
