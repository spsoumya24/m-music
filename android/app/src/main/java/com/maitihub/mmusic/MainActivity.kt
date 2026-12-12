package com.maitihub.mmusic

import android.Manifest
import android.app.Activity
import android.app.PictureInPictureParams
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Rational
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.util.UnstableApi
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import androidx.media3.ui.PlayerView
import com.google.common.util.concurrent.ListenableFuture
import java.util.concurrent.Executor

@UnstableApi
class MainActivity : Activity() {

    private lateinit var playerView: PlayerView
    private lateinit var statusText: TextView
    private lateinit var openAudioButton: Button
    private lateinit var openVideoButton: Button
    private lateinit var streamInput: EditText
    private lateinit var playStreamButton: Button
    private var mediaController: MediaController? = null
    private var controllerFuture: ListenableFuture<MediaController>? = null
    private var pendingMediaUri: Uri? = null
    private var pendingTitle: String? = null
    private var pendingIsVideo: Boolean = false
    private var currentItemIsVideo: Boolean = false

    private val mainExecutor = Executor { command -> runOnUiThread(command) }

    companion object {
        private const val REQUEST_AUDIO = 101
        private const val REQUEST_VIDEO = 102
        private const val REQUEST_NOTIFICATIONS = 103
        private const val BG = 0xFF101322.toInt()
        private const val SURFACE = 0xFF1A2035.toInt()
        private const val PURPLE = 0xFF8B72FF.toInt()
        private const val WHITE = 0xFFF7F7FF.toInt()
        private const val MUTED = 0xFFAEB4C8.toInt()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = BG
        window.navigationBarColor = BG
        requestNotificationPermissionIfNeeded()
        buildScreen()
        connectToPlaybackService()
    }

    private fun buildScreen() {
        val scroll = ScrollView(this).apply {
            setBackgroundColor(BG)
            clipToPadding = false
        }

        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(22), dp(18), dp(28))
        }
        scroll.addView(content)
        setContentView(scroll)

        val brand = TextView(this).apply {
            text = "M-MUSIC  ♪"
            textSize = 25f
            setTextColor(WHITE)
            typeface = android.graphics.Typeface.DEFAULT_BOLD
        }
        content.addView(brand)

        val subtitle = TextView(this).apply {
            text = "Your music. Your videos. Your way."
            textSize = 13f
            setTextColor(MUTED)
            setPadding(0, dp(5), 0, dp(18))
        }
        content.addView(subtitle)

        val sectionTitle = TextView(this).apply {
            text = "NOW PLAYING"
            textSize = 11f
            letterSpacing = 0.12f
            setTextColor(PURPLE)
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            setPadding(0, 0, 0, dp(9))
        }
        content.addView(sectionTitle)

        playerView = PlayerView(this).apply {
            useController = true
            setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING)
            setShutterBackgroundColor(Color.BLACK)
            setBackgroundColor(Color.BLACK)
        }
        content.addView(
            playerView,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(225)
            ).apply { bottomMargin = dp(14) }
        )

        statusText = TextView(this).apply {
            text = "Choose a song or video from your phone, or paste a direct MP4 / HLS stream link."
            textSize = 13f
            setTextColor(MUTED)
            setPadding(dp(12), dp(11), dp(12), dp(11))
            setBackgroundColor(SURFACE)
        }
        content.addView(statusText)

        val pickerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }
        openAudioButton = makeButton("OPEN AUDIO", PURPLE)
        openVideoButton = makeButton("OPEN VIDEO", 0xFF343C58.toInt())
        pickerRow.addView(openAudioButton, weightedParams())
        pickerRow.addView(openVideoButton, weightedParams())
        content.addView(pickerRow, LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)

        val streamLabel = TextView(this).apply {
            text = "PLAY A DIRECT STREAM"
            textSize = 11f
            letterSpacing = 0.12f
            setTextColor(PURPLE)
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            setPadding(0, dp(18), 0, dp(8))
        }
        content.addView(streamLabel)

        streamInput = EditText(this).apply {
            hint = "https://example.com/video.m3u8"
            setHintTextColor(0xFF77809B.toInt())
            setTextColor(WHITE)
            textSize = 14f
            setSingleLine(true)
            setPadding(dp(13), dp(11), dp(13), dp(11))
            setBackgroundColor(SURFACE)
            inputType = android.text.InputType.TYPE_CLASS_TEXT or
                android.text.InputType.TYPE_TEXT_VARIATION_URI
        }
        content.addView(
            streamInput,
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        )

        playStreamButton = makeButton("PLAY STREAM", PURPLE).apply {
            setOnClickListener { playDirectStream() }
        }
        content.addView(playStreamButton, LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)

        val pipButton = makeButton("OPEN FLOATING VIDEO (PiP)", 0xFF343C58.toInt()).apply {
            setOnClickListener { enterPipMode() }
        }
        content.addView(pipButton, LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)

        val footer = TextView(this).apply {
            text = "Background audio works for local media and supported direct streams. Only play content you own or are allowed to use."
            textSize = 11f
            setTextColor(0xFF828AA2.toInt())
            setPadding(0, dp(16), 0, 0)
        }
        content.addView(footer)

        openAudioButton.setOnClickListener { chooseMedia("audio/*", REQUEST_AUDIO) }
        openVideoButton.setOnClickListener { chooseMedia("video/*", REQUEST_VIDEO) }

        // Android 15+ enforces edge-to-edge for apps targeting API 35+.
        if (Build.VERSION.SDK_INT >= 30) {
            window.decorView.setOnApplyWindowInsetsListener { _, insets ->
                val bars = insets.getInsets(WindowInsets.Type.systemBars())
                content.setPadding(dp(18) + bars.left, dp(22) + bars.top, dp(18) + bars.right, dp(28) + bars.bottom)
                insets
            }
        }
    }

    private fun connectToPlaybackService() {
        val token = SessionToken(this, ComponentName(this, PlaybackService::class.java))
        val future = MediaController.Builder(this, token).buildAsync()
        controllerFuture = future
        future.addListener({
            try {
                mediaController = future.get()
                playerView.player = mediaController
                openAudioButton.isEnabled = true
                openVideoButton.isEnabled = true
                playStreamButton.isEnabled = true
                pendingMediaUri?.let { uri ->
                    val title = pendingTitle ?: "Selected media"
                    startPlayback(uri, title, pendingIsVideo)
                    pendingMediaUri = null
                    pendingTitle = null
                    pendingIsVideo = false
                }
            } catch (exception: Exception) {
                statusText.text = "Could not connect to the playback service. Please reopen the app."
            }
        }, mainExecutor)
    }

    private fun chooseMedia(mimeType: String, requestCode: Int) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = mimeType
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        }
        startActivityForResult(intent, requestCode)
    }

    @Deprecated("Using Activity Result APIs is recommended for new projects; this keeps the sample dependency-light.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (resultCode != RESULT_OK || data?.data == null) return

        val uri = data.data!!
        try {
            contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
        } catch (_: SecurityException) {
            // Some document providers do not offer persistable permissions.
        }

        val fallback = if (requestCode == REQUEST_AUDIO) "Selected audio" else "Selected video"
        val title = queryDisplayName(uri) ?: fallback
        if (requestCode == REQUEST_AUDIO || requestCode == REQUEST_VIDEO) {
            startPlayback(uri, title, requestCode == REQUEST_VIDEO)
        }
    }

    private fun queryDisplayName(uri: Uri): String? {
        return try {
            contentResolver.query(uri, arrayOf(android.provider.OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) cursor.getString(0) else null
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun playDirectStream() {
        val value = streamInput.text.toString().trim()
        val uri = runCatching { Uri.parse(value) }.getOrNull()
        if (uri == null || (uri.scheme != "https" && uri.scheme != "http") || uri.host.isNullOrBlank()) {
            statusText.text = "Enter a valid direct HTTPS/HTTP MP4 or HLS (.m3u8) media URL."
            return
        }
        val title = uri.lastPathSegment?.takeIf { it.isNotBlank() } ?: "Online stream"
        val path = (uri.lastPathSegment ?: "").lowercase()
        val isVideo = path.endsWith(".mp4") || path.endsWith(".m3u8") || path.endsWith(".mov") || path.endsWith(".webm") || path.endsWith(".mkv")
        startPlayback(uri, title, isVideo)
    }

    private fun startPlayback(uri: Uri, title: String, isVideo: Boolean) {
        val controller = mediaController
        if (controller == null) {
            pendingMediaUri = uri
            pendingTitle = title
            pendingIsVideo = isVideo
            statusText.text = "Connecting player… your media will start shortly."
            return
        }

        currentItemIsVideo = isVideo
        val metadata = MediaMetadata.Builder()
            .setTitle(title)
            .setArtist("M-Music")
            .build()
        val item = MediaItem.Builder()
            .setUri(uri)
            .setMediaMetadata(metadata)
            .build()
        controller.setMediaItem(item)
        controller.prepare()
        controller.play()
        statusText.text = "Playing: $title  •  Audio can continue when the screen is off."
    }

    private fun enterPipMode() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            statusText.text = "Floating video requires Android 8.0 or later."
            return
        }
        val controller = mediaController
        if (controller?.isPlaying != true || !currentItemIsVideo) {
            statusText.text = "Start a video first, then open floating video mode."
            return
        }
        try {
            val params = PictureInPictureParams.Builder()
                .setAspectRatio(Rational(16, 9))
                .build()
            enterPictureInPictureMode(params)
        } catch (_: IllegalArgumentException) {
            statusText.text = "Picture-in-Picture is not available for this window right now."
        }
    }

    private fun makeButton(label: String, color: Int): Button {
        return Button(this).apply {
            text = label
            textSize = 12f
            isAllCaps = false
            setTextColor(WHITE)
            backgroundTintList = android.content.res.ColorStateList.valueOf(color)
            setPadding(dp(8), dp(6), dp(8), dp(6))
            minHeight = dp(48)
            stateListAnimator = null
        }
    }

    private fun weightedParams(): LinearLayout.LayoutParams {
        return LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply {
            if (weight > 0f) marginEnd = dp(8)
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQUEST_NOTIFICATIONS)
        }
    }

    override fun onDestroy() {
        playerView.player = null
        controllerFuture?.let { MediaController.releaseFuture(it) }
        controllerFuture = null
        mediaController = null
        super.onDestroy()
    }
}
