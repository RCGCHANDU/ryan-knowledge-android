package com.rcgchandu.ryanknowledge.audio

import androidx.annotation.OptIn
import androidx.media3.common.util.UnstableApi
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import com.rcgchandu.ryanknowledge.RyanKnowledgeApp

@OptIn(UnstableApi::class)
class ListenPlaybackService : MediaSessionService() {
    var player: TtsPlayer? = null
        private set
    private var mediaSession: MediaSession? = null

    override fun onCreate() {
        super.onCreate()
        val app = application as? RyanKnowledgeApp
        val container = app?.container
        val ttsPlayer = TtsPlayer(
            context = this,
            looper = mainLooper,
            ttsAdapter = AndroidTtsEngineAdapter(this),
            queueRepository = container?.listenQueueRepository,
            prefsRepo = container?.preferencesRepository
        )
        player = ttsPlayer
        mediaSession = MediaSession.Builder(this, ttsPlayer).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = mediaSession

    override fun onDestroy() {
        mediaSession?.run {
            player.release()
            release()
        }
        mediaSession = null
        player = null
        super.onDestroy()
    }
}
