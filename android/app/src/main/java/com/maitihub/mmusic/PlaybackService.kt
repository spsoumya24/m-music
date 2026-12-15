package com.maitihub.mmusic

import android.content.Intent
import android.media.AudioManager
import android.media.audiofx.Equalizer
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService

/** Keeps the media player and its audio effects alive while the app is in the background. */
@UnstableApi
class PlaybackService : MediaSessionService() {

    private var player: ExoPlayer? = null
    private var mediaSession: MediaSession? = null

    companion object {
        @Volatile var audioSessionId: Int = 0
            private set

        @Volatile var equalizer: Equalizer? = null
            private set
    }

    override fun onCreate() {
        super.onCreate()

        val audioManager = getSystemService(AUDIO_SERVICE) as AudioManager
        val sessionId = runCatching { audioManager.generateAudioSessionId() }.getOrDefault(0)
        val exoPlayer = ExoPlayer.Builder(this).build()
        if (sessionId > 0) {
            runCatching { exoPlayer.setAudioSessionId(sessionId) }
            audioSessionId = sessionId
            equalizer = runCatching { Equalizer(0, sessionId).apply { enabled = false } }.getOrNull()
        }
        player = exoPlayer
        mediaSession = MediaSession.Builder(this, exoPlayer).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = mediaSession

    override fun onTaskRemoved(rootIntent: Intent?) {
        if (player?.isPlaying != true) stopSelf()
    }

    override fun onDestroy() {
        runCatching { equalizer?.release() }
        equalizer = null
        audioSessionId = 0
        mediaSession?.release()
        mediaSession = null
        player?.release()
        player = null
        super.onDestroy()
    }
}
