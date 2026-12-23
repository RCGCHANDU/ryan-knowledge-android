package com.rcgchandu.ryanknowledge.audio

import androidx.annotation.OptIn
import androidx.media3.common.MediaItem
import androidx.media3.common.util.UnstableApi
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import com.rcgchandu.ryanknowledge.RyanKnowledgeApp

@OptIn(UnstableApi::class)
class ListenPlaybackService : MediaSessionService() {
    var player: TtsPlayer? = null
        private set
    private var mediaSession: MediaSession? = null

    private val sessionCallback = object : MediaSession.Callback {
        override fun onAddMediaItems(
            mediaSession: MediaSession,
            controller: MediaSession.ControllerInfo,
            mediaItems: MutableList<MediaItem>
        ): ListenableFuture<MutableList<MediaItem>> =
            Futures.immediateFuture(mediaItems.toMutableList())

        override fun onSetMediaItems(
            mediaSession: MediaSession,
            controller: MediaSession.ControllerInfo,
            mediaItems: MutableList<MediaItem>,
            startIndex: Int,
            startPositionMs: Long
        ): ListenableFuture<MediaSession.MediaItemsWithStartPosition> =
            Futures.immediateFuture(
                MediaSession.MediaItemsWithStartPosition(
                    mediaItems.toMutableList(),
                    startIndex,
                    startPositionMs
                )
            )

        override fun onPlaybackResumption(
            mediaSession: MediaSession,
            controller: MediaSession.ControllerInfo
        ): ListenableFuture<MediaSession.MediaItemsWithStartPosition> =
            Futures.immediateFuture(
                MediaSession.MediaItemsWithStartPosition(emptyList(), 0, 0L)
            )
    }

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
        mediaSession = MediaSession.Builder(this, ttsPlayer)
            .setCallback(sessionCallback)
            .build()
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
