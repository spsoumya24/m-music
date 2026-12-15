package com.maitihub.mmusic

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.app.PictureInPictureParams
import android.content.ComponentName
import android.content.ContentUris
import android.content.Intent
import android.content.pm.PackageManager
import android.database.Cursor
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.CountDownTimer
import android.provider.MediaStore
import android.text.Editable
import android.text.TextWatcher
import android.util.Rational
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import androidx.media3.ui.PlayerView
import com.google.common.util.concurrent.ListenableFuture
import java.util.Locale
import java.util.concurrent.Executor

private data class MusicTrack(
    val uri: Uri,
    val title: String,
    val artist: String,
    val album: String,
    val durationMs: Long
)

@UnstableApi
class MainActivity : Activity() {

    private enum class Page { HOME, SEARCH, LIBRARY, PROFILE, EQUALIZER }
    private enum class LibraryFilter { ALL, FAVORITES, PLAYLIST }

    private lateinit var appRoot: LinearLayout
    private lateinit var pageContent: LinearLayout
    private lateinit var scrollView: ScrollView
    private lateinit var miniPlayer: LinearLayout
    private lateinit var bottomNav: LinearLayout
    private lateinit var miniTitle: TextView
    private lateinit var miniSubtitle: TextView
    private lateinit var miniPlayButton: Button

    private var mediaController: MediaController? = null
    private var controllerFuture: ListenableFuture<MediaController>? = null
    private var currentPage = Page.HOME
    private var libraryFilter = LibraryFilter.ALL
    private var tracks: List<MusicTrack> = emptyList()
    private var searchQuery = ""
    private var currentVideo = false
    private var currentTitle = "Nothing playing yet"
    private var currentArtist = "Choose music from your phone"
    private var sleepTimer: CountDownTimer? = null
    private var sleepTimerEndAt = 0L
    private var sleepTimerLabel = "Off"

    private val prefs by lazy { getSharedPreferences("m_music_preferences", MODE_PRIVATE) }
    private val favorites: MutableSet<String>
        get() = prefs.getStringSet("favorites", emptySet())?.toMutableSet() ?: mutableSetOf()
    private val playlist: MutableSet<String>
        get() = prefs.getStringSet("my_playlist", emptySet())?.toMutableSet() ?: mutableSetOf()

    private val mainExecutor = Executor { command -> runOnUiThread(command) }

    companion object {
        private const val REQUEST_AUDIO = 101
        private const val REQUEST_VIDEO = 102
        private const val REQUEST_AUDIO_PERMISSION = 103
        private const val REQUEST_NOTIFICATIONS = 104
        private const val BG = 0xFF090B13.toInt()
        private const val SURFACE = 0xFF171B2B.toInt()
        private const val SURFACE_2 = 0xFF20263A.toInt()
        private const val PURPLE = 0xFF9B83FF.toInt()
        private const val PINK = 0xFFFF78B8.toInt()
        private const val WHITE = 0xFFF8F7FF.toInt()
        private const val MUTED = 0xFFA7AEC2.toInt()
    }

    private val playerListener = object : Player.Listener {
        override fun onIsPlayingChanged(isPlaying: Boolean) {
            runOnUiThread { updateMiniPlayer() }
        }

        override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
            val metadata = mediaItem?.mediaMetadata
            currentTitle = metadata?.title?.toString()?.takeIf { it.isNotBlank() } ?: "Now playing"
            currentArtist = metadata?.artist?.toString()?.takeIf { it.isNotBlank() } ?: "M-Music"
            runOnUiThread {
                updateMiniPlayer()
                if (currentPage == Page.HOME) renderPage()
            }
        }

        override fun onPlaybackStateChanged(playbackState: Int) {
            runOnUiThread { updateMiniPlayer() }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = BG
        window.navigationBarColor = BG
        requestNotificationPermissionIfNeeded()
        buildShell()
        connectToPlaybackService()
        refreshMusicLibrary()
    }

    private fun buildShell() {
        appRoot = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(BG)
        }

        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(20), dp(18), dp(20), dp(12))
        }
        val brandBox = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val brand = TextView(this).apply {
            text = "M-MUSIC  ♪"
            textSize = 24f
            setTextColor(WHITE)
            typeface = android.graphics.Typeface.DEFAULT_BOLD
        }
        val tagline = TextView(this).apply {
            text = "YOUR SOUND. YOUR WORLD."
            textSize = 9f
            letterSpacing = 0.16f
            setTextColor(PURPLE)
        }
        brandBox.addView(brand)
        brandBox.addView(tagline)
        header.addView(brandBox, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        val profileButton = makeButton("●", SURFACE_2).apply {
            minWidth = dp(46)
            setOnClickListener { navigate(Page.PROFILE) }
        }
        header.addView(profileButton)
        appRoot.addView(header)

        scrollView = ScrollView(this).apply {
            clipToPadding = false
            isFillViewport = true
        }
        pageContent = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(18), dp(8), dp(18), dp(22))
        }
        scrollView.addView(pageContent)
        appRoot.addView(scrollView, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))

        miniPlayer = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(14), dp(8), dp(12), dp(8))
            setBackgroundColor(SURFACE_2)
            visibility = View.GONE
        }
        val miniTextBox = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        miniTitle = TextView(this).apply {
            text = currentTitle
            textSize = 13f
            setTextColor(WHITE)
            maxLines = 1
        }
        miniSubtitle = TextView(this).apply {
            text = currentArtist
            textSize = 10f
            setTextColor(MUTED)
            maxLines = 1
        }
        miniTextBox.addView(miniTitle)
        miniTextBox.addView(miniSubtitle)
        miniPlayer.addView(miniTextBox, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        miniPlayButton = makeButton("▶", PURPLE).apply {
            minWidth = dp(48)
            setOnClickListener { togglePlayback() }
        }
        miniPlayer.addView(miniPlayButton)
        val stopTimerButton = makeButton("◷", SURFACE).apply {
            minWidth = dp(48)
            setOnClickListener { showSleepTimerDialog() }
        }
        miniPlayer.addView(stopTimerButton)
        appRoot.addView(miniPlayer)

        bottomNav = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(dp(6), dp(7), dp(6), dp(9))
            setBackgroundColor(0xFF111522.toInt())
        }
        renderBottomNav()
        appRoot.addView(bottomNav)

        setContentView(appRoot)
        if (Build.VERSION.SDK_INT >= 30) {
            window.decorView.setOnApplyWindowInsetsListener { _, insets ->
                val bars = insets.getInsets(WindowInsets.Type.systemBars())
                header.setPadding(dp(20) + bars.left, dp(18) + bars.top, dp(20) + bars.right, dp(12))
                bottomNav.setPadding(dp(6) + bars.left, dp(7), dp(6) + bars.right, dp(9) + bars.bottom)
                insets
            }
        }
        renderPage()
    }

    private fun addNavButton(parent: LinearLayout, icon: String, label: String, page: Page) {
        val button = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(8), dp(4), dp(8), dp(2))
            setOnClickListener { navigate(page) }
        }
        val iconView = TextView(this).apply {
            text = icon
            textSize = 21f
            gravity = Gravity.CENTER
            setTextColor(if (currentPage == page) PURPLE else MUTED)
        }
        val labelView = TextView(this).apply {
            text = label
            textSize = 10f
            gravity = Gravity.CENTER
            setTextColor(if (currentPage == page) WHITE else MUTED)
        }
        button.addView(iconView)
        button.addView(labelView)
        parent.addView(button, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
    }

    private fun navigate(page: Page) {
        currentPage = page
        renderBottomNav()
        renderPage()
    }

    private fun renderBottomNav() {
        bottomNav.removeAllViews()
        addNavButton(bottomNav, "⌂", "Home", Page.HOME)
        addNavButton(bottomNav, "⌕", "Search", Page.SEARCH)
        addNavButton(bottomNav, "♫", "Library", Page.LIBRARY)
        addNavButton(bottomNav, "◉", "Profile", Page.PROFILE)
    }

    private fun renderPage() {
        pageContent.removeAllViews()
        when (currentPage) {
            Page.HOME -> renderHome()
            Page.SEARCH -> renderSearch()
            Page.LIBRARY -> renderLibrary()
            Page.PROFILE -> renderProfile()
            Page.EQUALIZER -> renderEqualizer()
        }
    }

    private fun renderHome() {
        val hero = panel().apply {
            setPadding(dp(18), dp(18), dp(18), dp(18))
            background = rounded(SURFACE_2, 22)
        }
        addLabel(hero, "MADE FOR YOUR MOMENTS", PURPLE, 10f, true)
        addText(hero, "Feel every beat.", WHITE, 29f, true)
        addText(hero, "Your music, your videos, your way.", MUTED, 13f)
        val heroActions = horizontalRow()
        heroActions.addView(makeButton("MY LIBRARY", PURPLE).apply { setOnClickListener { navigate(Page.LIBRARY) } }, weightedParams())
        heroActions.addView(makeButton("SLEEP TIMER", SURFACE).apply { setOnClickListener { showSleepTimerDialog() } }, weightedParams())
        hero.addView(heroActions)
        pageContent.addView(hero, matchWrap().apply { bottomMargin = dp(18) })

        sectionTitle(pageContent, "NOW PLAYING", "Pick up where you left off")
        renderNowPlayingCard(pageContent)

        val stats = horizontalRow()
        stats.addView(statCard("${tracks.size}", "ON DEVICE"), weightedParams())
        stats.addView(statCard("${favorites.size}", "FAVORITES"), weightedParams())
        stats.addView(statCard("${playlist.size}", "PLAYLIST"), weightedParams())
        pageContent.addView(stats, matchWrap().apply { topMargin = dp(14); bottomMargin = dp(18) })

        val heading = horizontalRow().apply { gravity = Gravity.CENTER_VERTICAL }
        val headingText = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        addLabel(headingText, "YOUR COLLECTION", PURPLE, 10f, true)
        addText(headingText, "Recently added", WHITE, 20f, true)
        heading.addView(headingText, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        heading.addView(makeButton("SEE ALL", SURFACE).apply { setOnClickListener { navigate(Page.LIBRARY) } })
        pageContent.addView(heading, matchWrap().apply { bottomMargin = dp(10) })

        if (tracks.isEmpty()) {
            emptyState(pageContent, "No songs found yet", "Allow music access and scan your phone to build your library.")
            pageContent.addView(makeButton("SCAN MY MUSIC", PURPLE).apply { setOnClickListener { requestAudioPermissionOrScan() } }, matchWrap())
            pageContent.addView(makeButton("OPEN AUDIO FILE", SURFACE).apply { setOnClickListener { chooseMedia("audio/*", REQUEST_AUDIO) } }, matchWrap())
        } else {
            addTrackRows(pageContent, tracks.take(6))
        }

        pageContent.addView(makeButton("♫  EQUALIZER", SURFACE).apply { setOnClickListener { navigate(Page.EQUALIZER) } }, matchWrap().apply { topMargin = dp(18) })
        pageContent.addView(makeButton("OPEN WEBSITE", SURFACE).apply { setOnClickListener { startActivity(Intent(this@MainActivity, WebsiteActivity::class.java)) } }, matchWrap().apply { topMargin = dp(8) })
    }

    private fun renderNowPlayingCard(parent: LinearLayout) {
        val card = panel().apply { background = rounded(SURFACE, 18); setPadding(dp(13), dp(13), dp(13), dp(13)) }
        val row = horizontalRow()
        val artwork = TextView(this).apply {
            text = "M"
            textSize = 28f
            gravity = Gravity.CENTER
            setTextColor(WHITE)
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            background = rounded(0xFF493A76.toInt(), 16)
        }
        row.addView(artwork, LinearLayout.LayoutParams(dp(62), dp(62)))
        val info = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(12), 0, dp(8), 0) }
        addText(info, currentTitle, WHITE, 14f, true)
        addText(info, currentArtist, MUTED, 11f)
        row.addView(info, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        row.addView(makeButton(if (mediaController?.isPlaying == true) "Ⅱ" else "▶", PURPLE).apply {
            minWidth = dp(48)
            setOnClickListener { togglePlayback() }
        })
        card.addView(row)

        if (currentVideo) {
            val controller = mediaController
            if (controller != null) {
                val playerView = PlayerView(this).apply {
                    useController = true
                    player = controller
                    setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING)
                    setShutterBackgroundColor(Color.BLACK)
                }
                card.addView(playerView, LinearLayout.LayoutParams.MATCH_PARENT, dp(190))
                card.addView(makeButton("FLOATING VIDEO (PiP)", SURFACE_2).apply {
                    setOnClickListener { enterPipMode() }
                }, matchWrap().apply { topMargin = dp(8) })
            }
        }
        parent.addView(card, matchWrap())
    }

    private fun renderSearch() {
        sectionTitle(pageContent, "DISCOVER", "Find music on your phone")
        val input = EditText(this).apply {
            hint = "Search by song, artist or album"
            setHintTextColor(MUTED)
            setTextColor(WHITE)
            textSize = 14f
            setSingleLine(true)
            inputType = android.text.InputType.TYPE_CLASS_TEXT
            setPadding(dp(14), dp(12), dp(14), dp(12))
            background = rounded(SURFACE, 14)
            setText(searchQuery)
        }
        pageContent.addView(input, matchWrap().apply { bottomMargin = dp(12) })
        val resultBox = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        pageContent.addView(resultBox)
        fun refreshResults() {
            resultBox.removeAllViews()
            val q = searchQuery.trim().lowercase(Locale.getDefault())
            val result = if (q.isBlank()) tracks else tracks.filter {
                it.title.lowercase(Locale.getDefault()).contains(q) ||
                    it.artist.lowercase(Locale.getDefault()).contains(q) ||
                    it.album.lowercase(Locale.getDefault()).contains(q)
            }
            addText(resultBox, "${result.size} tracks found", MUTED, 11f)
            addTrackRows(resultBox, result)
        }
        refreshResults()
        input.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                searchQuery = s?.toString() ?: ""
                refreshResults()
            }
            override fun afterTextChanged(s: Editable?) = Unit
        })

        sectionTitle(pageContent, "STREAM YOUR OWN MEDIA", "Authorized direct audio/video URLs")
        val streamInput = EditText(this).apply {
            hint = "https://example.com/song.mp3"
            setHintTextColor(MUTED)
            setTextColor(WHITE)
            setSingleLine(true)
            inputType = android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_URI
            setPadding(dp(14), dp(12), dp(14), dp(12))
            background = rounded(SURFACE, 14)
        }
        pageContent.addView(streamInput, matchWrap().apply { bottomMargin = dp(8) })
        pageContent.addView(makeButton("PLAY DIRECT STREAM", PURPLE).apply {
            setOnClickListener { playDirectStream(streamInput.text.toString()) }
        }, matchWrap())
        addText(pageContent, "Online music services need an authorized catalog/API. M-Music does not extract audio from YouTube or bypass ads.", MUTED, 11f)
    }

    private fun renderLibrary() {
        sectionTitle(pageContent, "YOUR COLLECTION", "Music stored on this phone")
        val tabs = horizontalRow()
        addFilterButton(tabs, "ALL SONGS", LibraryFilter.ALL)
        addFilterButton(tabs, "FAVORITES", LibraryFilter.FAVORITES)
        addFilterButton(tabs, "MY PLAYLIST", LibraryFilter.PLAYLIST)
        pageContent.addView(tabs, matchWrap().apply { bottomMargin = dp(12) })

        val chosen = when (libraryFilter) {
            LibraryFilter.ALL -> tracks
            LibraryFilter.FAVORITES -> tracks.filter { favorites.contains(it.uri.toString()) }
            LibraryFilter.PLAYLIST -> tracks.filter { playlist.contains(it.uri.toString()) }
        }
        addText(pageContent, "${chosen.size} tracks", MUTED, 11f)
        if (chosen.isEmpty()) {
            val message = when (libraryFilter) {
                LibraryFilter.ALL -> "Your device music will appear here after scanning."
                LibraryFilter.FAVORITES -> "Tap the star beside a song to save it here."
                LibraryFilter.PLAYLIST -> "Add songs to My Playlist using the + button."
            }
            emptyState(pageContent, "Nothing here yet", message)
            if (libraryFilter == LibraryFilter.ALL) {
                pageContent.addView(makeButton("SCAN DEVICE MUSIC", PURPLE).apply { setOnClickListener { requestAudioPermissionOrScan() } }, matchWrap())
            }
        } else {
            addTrackRows(pageContent, chosen)
        }
        pageContent.addView(makeButton("ADD AUDIO FILE", SURFACE).apply { setOnClickListener { chooseMedia("audio/*", REQUEST_AUDIO) } }, matchWrap().apply { topMargin = dp(16) })
    }

    private fun addFilterButton(parent: LinearLayout, label: String, filter: LibraryFilter) {
        parent.addView(makeButton(label, if (libraryFilter == filter) PURPLE else SURFACE_2).apply {
            textSize = 9f
            setOnClickListener { libraryFilter = filter; renderPage() }
        }, weightedParams())
    }

    private fun renderProfile() {
        sectionTitle(pageContent, "YOUR ACCOUNT", "Your M-Music space")
        val card = panel().apply { background = rounded(SURFACE, 20); setPadding(dp(18), dp(18), dp(18), dp(18)) }
        val avatar = TextView(this).apply {
            text = "M"
            textSize = 34f
            gravity = Gravity.CENTER
            setTextColor(WHITE)
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            background = rounded(0xFF493A76.toInt(), 50)
        }
        card.addView(avatar, LinearLayout.LayoutParams(dp(76), dp(76)))
        addText(card, "Welcome to M-Music", WHITE, 20f, true)
        addText(card, "Local playback is ready on this device.", MUTED, 12f)
        pageContent.addView(card, matchWrap().apply { bottomMargin = dp(15) })

        sectionTitle(pageContent, "ACCOUNT SYNC", "Google and email sign-in")
        val note = panel().apply { background = rounded(SURFACE_2, 16); setPadding(dp(15), dp(15), dp(15), dp(15)) }
        addText(note, "Sign-in setup required", WHITE, 15f, true)
        addText(note, "The native Android Firebase app registration and google-services.json are not connected yet. I have not added a fake login screen. Once the Android app is registered in Firebase, Google and email/password sign-in can be enabled safely.", MUTED, 12f)
        pageContent.addView(note, matchWrap())
        addText(pageContent, "App version 1.1.0  •  M-Music", MUTED, 11f)
    }

    private fun renderEqualizer() {
        sectionTitle(pageContent, "SOUND STUDIO", "5-band audio equalizer")
        val eq = PlaybackService.equalizer
        if (eq == null) {
            emptyState(pageContent, "Equalizer unavailable", "This phone or its audio system did not provide an equalizer for the current player session. Start a song and reopen this page, or use your phone's built-in sound effects.")
            pageContent.addView(makeButton("BACK TO HOME", PURPLE).apply { setOnClickListener { navigate(Page.HOME) } }, matchWrap())
            return
        }

        val controls = panel().apply { background = rounded(SURFACE, 18); setPadding(dp(14), dp(14), dp(14), dp(14)) }
        addText(controls, "PRESET", PURPLE, 10f, true)
        val presetNames = (0 until eq.numberOfPresets.toInt()).map { eq.getPresetName(it.toShort()) }
        val spinner = Spinner(this)
        spinner.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, presetNames)
        controls.addView(spinner, matchWrap().apply { bottomMargin = dp(12) })
        val bands = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        controls.addView(bands)
        spinner.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onNothingSelected(parent: AdapterView<*>?) = Unit
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                runCatching { eq.usePreset(position.toShort()) }
                renderEqualizerBands(bands, eq)
            }
        }
        runCatching { eq.enabled = true }
        renderEqualizerBands(bands, eq)
        pageContent.addView(controls, matchWrap())
        addText(pageContent, "Equalizer support depends on the phone's audio hardware and Android audio effects.", MUTED, 11f)
    }

    private fun renderEqualizerBands(parent: LinearLayout, eq: android.media.audiofx.Equalizer) {
        parent.removeAllViews()
        val range = eq.bandLevelRange
        val min = range[0].toInt()
        val maxLevel = range[1].toInt()
        for (i in 0 until eq.numberOfBands.toInt()) {
            val band = i.toShort()
            val centerHz = eq.getCenterFreq(band) / 1000
            val label = if (centerHz >= 1000) "${centerHz / 1000.0} kHz" else "$centerHz Hz"
            val row = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(0, dp(5), 0, dp(5)) }
            val top = horizontalRow()
            val bandName = TextView(this).apply {
                text = label
                textSize = 12f
                setTextColor(WHITE)
                typeface = android.graphics.Typeface.DEFAULT_BOLD
            }
            val dbValue = TextView(this).apply {
                text = "${eq.getBandLevel(band) / 100} dB"
                textSize = 11f
                setTextColor(MUTED)
                gravity = Gravity.END
            }
            top.addView(bandName, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            top.addView(dbValue)
            row.addView(top)
            val seek = SeekBar(this).apply {
                setMax(maxLevel - min)
                progress = (eq.getBandLevel(band).toInt() - min).coerceIn(0, this.max)
                progressTintList = android.content.res.ColorStateList.valueOf(PURPLE)
                thumbTintList = android.content.res.ColorStateList.valueOf(PINK)
            }
            seek.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                    if (fromUser) runCatching { eq.setBandLevel(band, (min + progress).toShort()) }
                    dbValue.text = "${(min + progress) / 100} dB"
                }
                override fun onStartTrackingTouch(seekBar: SeekBar?) = Unit
                override fun onStopTrackingTouch(seekBar: SeekBar?) = Unit
            })
            row.addView(seek)
            parent.addView(row)
        }
    }

    private fun addTrackRows(parent: LinearLayout, items: List<MusicTrack>) {
        items.forEachIndexed { index, track ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(10), dp(9), dp(6), dp(9))
                background = rounded(if (index % 2 == 0) SURFACE else BG, 12)
            }
            val info = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
            addText(info, track.title, WHITE, 13f, true)
            val artistLine = if (track.artist.isBlank() || track.artist == "<unknown>") track.album else track.artist
            addText(info, "$artistLine  •  ${formatDuration(track.durationMs)}", MUTED, 10f)
            row.addView(info, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            row.addView(makeButton("▶", SURFACE_2).apply {
                minWidth = dp(42)
                setOnClickListener { playTrack(track) }
            })
            row.addView(makeButton(if (favorites.contains(track.uri.toString())) "★" else "☆", SURFACE_2).apply {
                minWidth = dp(42)
                setTextColor(if (favorites.contains(track.uri.toString())) PINK else WHITE)
                setOnClickListener { toggleFavorite(track); renderPage() }
            })
            row.addView(makeButton("+", SURFACE_2).apply {
                minWidth = dp(42)
                setOnClickListener { addToPlaylist(track) }
            })
            parent.addView(row, matchWrap().apply { bottomMargin = dp(5) })
        }
    }

    private fun addToPlaylist(track: MusicTrack) {
        val saved = playlist
        saved.add(track.uri.toString())
        prefs.edit().putStringSet("my_playlist", saved).apply()
        Toast.makeText(this, "Added to My Playlist", Toast.LENGTH_SHORT).show()
        if (currentPage == Page.LIBRARY && libraryFilter == LibraryFilter.PLAYLIST) renderPage()
    }

    private fun toggleFavorite(track: MusicTrack) {
        val saved = favorites
        val key = track.uri.toString()
        if (!saved.add(key)) saved.remove(key)
        prefs.edit().putStringSet("favorites", saved).apply()
        Toast.makeText(this, if (saved.contains(key)) "Added to Favorites" else "Removed from Favorites", Toast.LENGTH_SHORT).show()
    }

    private fun playTrack(track: MusicTrack) {
        val list = tracks
        val index = list.indexOfFirst { it.uri == track.uri }.coerceAtLeast(0)
        val items = list.map { toMediaItem(it) }
        val controller = mediaController
        if (controller == null) {
            Toast.makeText(this, "Player is connecting. Try again in a moment.", Toast.LENGTH_SHORT).show()
            return
        }
        currentVideo = false
        currentTitle = track.title
        currentArtist = track.artist
        controller.setMediaItems(items, index, 0L)
        controller.prepare()
        controller.play()
        updateMiniPlayer()
        if (currentPage == Page.HOME) renderPage()
    }

    private fun toMediaItem(track: MusicTrack): MediaItem {
        val metadata = MediaMetadata.Builder()
            .setTitle(track.title)
            .setArtist(track.artist.ifBlank { "Unknown artist" })
            .setAlbumTitle(track.album)
            .build()
        return MediaItem.Builder().setUri(track.uri).setMediaMetadata(metadata).build()
    }

    private fun refreshMusicLibrary() {
        if (!hasAudioPermission()) return
        val found = mutableListOf<MusicTrack>()
        val collection = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
        val projection = arrayOf(
            MediaStore.Audio.Media._ID,
            MediaStore.Audio.Media.TITLE,
            MediaStore.Audio.Media.ARTIST,
            MediaStore.Audio.Media.ALBUM,
            MediaStore.Audio.Media.DURATION
        )
        val selection = "${MediaStore.Audio.Media.IS_MUSIC} != 0"
        val sortOrder = "${MediaStore.Audio.Media.TITLE} COLLATE NOCASE ASC"
        try {
            contentResolver.query(collection, projection, selection, null, sortOrder)?.use { cursor: Cursor ->
                val idCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID)
                val titleCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE)
                val artistCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST)
                val albumCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM)
                val durationCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION)
                while (cursor.moveToNext()) {
                    val id = cursor.getLong(idCol)
                    val uri = ContentUris.withAppendedId(collection, id)
                    val title = cursor.getString(titleCol) ?: "Unknown title"
                    val artist = cursor.getString(artistCol) ?: "Unknown artist"
                    val album = cursor.getString(albumCol) ?: ""
                    val duration = cursor.getLong(durationCol)
                    found.add(MusicTrack(uri, title, artist, album, duration))
                }
            }
        } catch (exception: Exception) {
            Toast.makeText(this, "Could not scan device music: ${exception.localizedMessage ?: "unknown error"}", Toast.LENGTH_LONG).show()
        }
        tracks = found
        if (currentPage == Page.HOME || currentPage == Page.LIBRARY || currentPage == Page.SEARCH) renderPage()
        updateMiniPlayer()
    }

    private fun hasAudioPermission(): Boolean {
        val permission = if (Build.VERSION.SDK_INT >= 33) Manifest.permission.READ_MEDIA_AUDIO else Manifest.permission.READ_EXTERNAL_STORAGE
        return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED
    }

    private fun requestAudioPermissionOrScan() {
        if (hasAudioPermission()) refreshMusicLibrary() else {
            val permission = if (Build.VERSION.SDK_INT >= 33) Manifest.permission.READ_MEDIA_AUDIO else Manifest.permission.READ_EXTERNAL_STORAGE
            requestPermissions(arrayOf(permission), REQUEST_AUDIO_PERMISSION)
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQUEST_AUDIO_PERMISSION) {
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) refreshMusicLibrary()
            else Toast.makeText(this, "Music access was not allowed. You can still open a file manually.", Toast.LENGTH_LONG).show()
        }
    }

    private fun chooseMedia(mimeType: String, requestCode: Int) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = mimeType
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        }
        startActivityForResult(intent, requestCode)
    }

    @Deprecated("The document picker result is handled here for a dependency-light sample.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (resultCode != RESULT_OK || data?.data == null) return
        val uri = data.data!!
        try {
            contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
        } catch (_: SecurityException) {
            // Some document providers do not offer persistable URI permissions.
        }
        val title = queryDisplayName(uri) ?: if (requestCode == REQUEST_AUDIO) "Selected audio" else "Selected video"
        val isVideo = requestCode == REQUEST_VIDEO
        currentVideo = isVideo
        currentTitle = title
        currentArtist = "M-Music"
        val controller = mediaController
        if (controller != null) {
            controller.setMediaItem(MediaItem.Builder().setUri(uri).setMediaMetadata(
                MediaMetadata.Builder().setTitle(title).setArtist("M-Music").build()
            ).build())
            controller.prepare()
            controller.play()
            updateMiniPlayer()
            if (currentPage == Page.HOME) renderPage()
        }
    }

    private fun queryDisplayName(uri: Uri): String? {
        return try {
            contentResolver.query(uri, arrayOf(android.provider.OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) cursor.getString(0) else null
            }
        } catch (_: Exception) { null }
    }

    private fun playDirectStream(raw: String) {
        val uri = runCatching { Uri.parse(raw.trim()) }.getOrNull()
        if (uri == null || (uri.scheme != "https" && uri.scheme != "http") || uri.host.isNullOrBlank()) {
            Toast.makeText(this, "Enter a valid direct HTTP(S) media URL.", Toast.LENGTH_LONG).show()
            return
        }
        val path = (uri.lastPathSegment ?: "").lowercase(Locale.getDefault())
        currentVideo = listOf(".mp4", ".m3u8", ".mov", ".webm", ".mkv").any { path.endsWith(it) }
        currentTitle = uri.lastPathSegment?.takeIf { it.isNotBlank() } ?: "Online stream"
        currentArtist = "M-Music stream"
        mediaController?.let { controller ->
            val item = MediaItem.Builder().setUri(uri).setMediaMetadata(
                MediaMetadata.Builder().setTitle(currentTitle).setArtist(currentArtist).build()
            ).build()
            controller.setMediaItem(item)
            controller.prepare()
            controller.play()
            updateMiniPlayer()
            if (currentPage == Page.HOME) renderPage()
        } ?: Toast.makeText(this, "Player is still connecting.", Toast.LENGTH_SHORT).show()
    }

    private fun connectToPlaybackService() {
        val token = SessionToken(this, ComponentName(this, PlaybackService::class.java))
        val future = MediaController.Builder(this, token).buildAsync()
        controllerFuture = future
        future.addListener({
            try {
                mediaController = future.get()
                mediaController?.addListener(playerListener)
                updateMiniPlayer()
                if (currentPage == Page.HOME) renderPage()
            } catch (_: Exception) {
                Toast.makeText(this, "Could not connect to the playback service.", Toast.LENGTH_LONG).show()
            }
        }, mainExecutor)
    }

    private fun togglePlayback() {
        val controller = mediaController ?: return
        if (controller.isPlaying) controller.pause() else controller.play()
        updateMiniPlayer()
        if (currentPage == Page.HOME) renderPage()
    }

    private fun updateMiniPlayer() {
        val controller = mediaController
        val hasMedia = controller?.currentMediaItem != null
        miniPlayer.visibility = if (hasMedia) View.VISIBLE else View.GONE
        if (hasMedia) {
            val metadata = controller?.mediaMetadata
            miniTitle.text = metadata?.title?.toString()?.takeIf { it.isNotBlank() } ?: currentTitle
            miniSubtitle.text = metadata?.artist?.toString()?.takeIf { it.isNotBlank() } ?: currentArtist
            miniPlayButton.text = if (controller?.isPlaying == true) "Ⅱ" else "▶"
        }
    }

    private fun showSleepTimerDialog() {
        val options = arrayOf("15 minutes", "30 minutes", "45 minutes", "60 minutes", "90 minutes", "Cancel timer")
        AlertDialog.Builder(this)
            .setTitle("Sleep timer")
            .setItems(options) { _, which ->
                if (which == options.lastIndex) {
                    sleepTimer?.cancel()
                    sleepTimer = null
                    sleepTimerEndAt = 0L
                    sleepTimerLabel = "Off"
                    Toast.makeText(this, "Sleep timer cancelled", Toast.LENGTH_SHORT).show()
                } else {
                    val minutes = listOf(15L, 30L, 45L, 60L, 90L)[which]
                    startSleepTimer(minutes)
                }
            }
            .setNegativeButton("Close", null)
            .show()
    }

    private fun startSleepTimer(minutes: Long) {
        sleepTimer?.cancel()
        sleepTimerEndAt = System.currentTimeMillis() + minutes * 60_000L
        sleepTimerLabel = "$minutes min"
        sleepTimer = object : CountDownTimer(minutes * 60_000L, 1_000L) {
            override fun onTick(millisUntilFinished: Long) {
                sleepTimerLabel = "${millisUntilFinished / 60_000}:${String.format(Locale.getDefault(), "%02d", (millisUntilFinished / 1_000) % 60)}"
            }
            override fun onFinish() {
                mediaController?.pause()
                sleepTimerLabel = "Off"
                sleepTimerEndAt = 0L
                sleepTimer = null
                updateMiniPlayer()
                Toast.makeText(this@MainActivity, "Sleep timer finished. Playback paused.", Toast.LENGTH_LONG).show()
            }
        }.start()
        Toast.makeText(this, "Playback will pause in $minutes minutes", Toast.LENGTH_SHORT).show()
    }

    private fun enterPipMode() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            Toast.makeText(this, "Picture-in-Picture needs Android 8.0 or later.", Toast.LENGTH_SHORT).show()
            return
        }
        if (mediaController?.isPlaying != true || !currentVideo) {
            Toast.makeText(this, "Start a video first.", Toast.LENGTH_SHORT).show()
            return
        }
        try {
            enterPictureInPictureMode(PictureInPictureParams.Builder().setAspectRatio(Rational(16, 9)).build())
        } catch (_: IllegalArgumentException) {
            Toast.makeText(this, "Picture-in-Picture is unavailable right now.", Toast.LENGTH_SHORT).show()
        }
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQUEST_NOTIFICATIONS)
        }
    }

    private fun sectionTitle(parent: LinearLayout, eyebrow: String, title: String) {
        addLabel(parent, eyebrow, PURPLE, 10f, true)
        addText(parent, title, WHITE, 22f, true)
    }

    private fun emptyState(parent: LinearLayout, title: String, message: String) {
        val card = panel().apply { background = rounded(SURFACE, 16); setPadding(dp(16), dp(16), dp(16), dp(16)) }
        addText(card, title, WHITE, 16f, true)
        addText(card, message, MUTED, 12f)
        parent.addView(card, matchWrap().apply { topMargin = dp(10); bottomMargin = dp(10) })
    }

    private fun statCard(value: String, caption: String): LinearLayout {
        val card = panel().apply { background = rounded(SURFACE, 15); setPadding(dp(10), dp(12), dp(10), dp(12)) }
        addText(card, value, WHITE, 20f, true)
        addLabel(card, caption, MUTED, 9f, true)
        return card
    }

    private fun panel(): LinearLayout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
    private fun horizontalRow(): LinearLayout = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }

    private fun addText(parent: LinearLayout, text: String, color: Int, size: Float, bold: Boolean = false) {
        val view = TextView(this).apply {
            this.text = text
            textSize = size
            setTextColor(color)
            if (bold) typeface = android.graphics.Typeface.DEFAULT_BOLD
            setPadding(0, dp(2), 0, dp(3))
        }
        parent.addView(view, matchWrap())
    }

    private fun addLabel(parent: LinearLayout, text: String, color: Int, size: Float, bold: Boolean = false) {
        val view = TextView(this).apply {
            this.text = text
            textSize = size
            letterSpacing = 0.1f
            setTextColor(color)
            if (bold) typeface = android.graphics.Typeface.DEFAULT_BOLD
            setPadding(0, dp(2), 0, dp(4))
        }
        parent.addView(view, matchWrap())
    }

    private fun makeButton(label: String, color: Int): Button = Button(this).apply {
        text = label
        textSize = 10f
        isAllCaps = false
        setTextColor(WHITE)
        backgroundTintList = android.content.res.ColorStateList.valueOf(color)
        setPadding(dp(8), dp(5), dp(8), dp(5))
        minHeight = dp(42)
        stateListAnimator = null
    }

    private fun rounded(color: Int, radius: Int) = android.graphics.drawable.GradientDrawable().apply {
        setColor(color)
        cornerRadius = dp(radius).toFloat()
    }

    private fun matchWrap() = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
    private fun weightedParams() = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(5) }
    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun formatDuration(durationMs: Long): String {
        val total = (durationMs / 1000L).coerceAtLeast(0L)
        return String.format(Locale.getDefault(), "%d:%02d", total / 60L, total % 60L)
    }

    override fun onDestroy() {
        sleepTimer?.cancel()
        mediaController?.removeListener(playerListener)
        controllerFuture?.let { MediaController.releaseFuture(it) }
        controllerFuture = null
        mediaController = null
        super.onDestroy()
    }
}
