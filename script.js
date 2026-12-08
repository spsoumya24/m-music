// বাংলা নির্দেশনা: এই ফাইলের JavaScript দিয়ে মেনু, গান, পছন্দের তালিকা এবং Firebase Login চালানো হয়।
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// বাংলা নির্দেশনা: এটি তোমার M-Music Firebase Web App-এর Config।
const firebaseConfig = {
  apiKey: "AIzaSyCx3Srg0PO3awRCDCLXwiZX1UvtKPIRHTs",
  authDomain: "m-music-2cab3.firebaseapp.com",
  projectId: "m-music-2cab3",
  storageBucket: "m-music-2cab3.firebasestorage.app",
  messagingSenderId: "86058042226",
  appId: "1:86058042226:web:7c8bcb78a0c428a3bf93eb",
  measurementId: "G-QD1CMR297G"
};

// বাংলা নির্দেশনা: Firebase App এবং Authentication চালু করা হচ্ছে।
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// বাংলা নির্দেশনা: এখানে নিজের তৈরি অথবা ব্যবহারের অনুমতি আছে এমন গানের তথ্য যোগ করো।
const tracks = [
  {id:1,title:"Midnight Drive",artist:"M-Music Demo",src:"",symbol:"🌙"},
  {id:2,title:"Golden Hour",artist:"M-Music Demo",src:"",symbol:"☀️"},
  {id:3,title:"Ocean Lights",artist:"M-Music Demo",src:"",symbol:"🌊"},
  {id:4,title:"Electric Dreams",artist:"M-Music Demo",src:"",symbol:"⚡"}
];

// বাংলা নির্দেশনা: GitHub Actions audio ফোল্ডারের MP3 থেকে tracks.json বানাবে;
// ওয়েবসাইট সেই তালিকা নিজে লোড করবে। নতুন গান যোগ করতে script.js বদলাতে হবে না।
async function loadUploadedTracks() {
  try {
    const response = await fetch("audio/tracks.json", {cache: "no-store"});
    if (!response.ok) return;
    const uploadedTracks = await response.json();
    if (!Array.isArray(uploadedTracks)) return;
    const validTracks = uploadedTracks
      .filter(track => track && track.title && track.src)
      .map((track, index) => ({
        id: `uploaded-${track.id || index}`,
        title: track.title,
        artist: track.artist || "M-Music Library",
        src: track.src,
        symbol: track.symbol || "🎧"
      }));
    tracks.push(...validTracks);
    renderTracks("track-list", tracks);
    if (location.hash === "#search") renderTracks("search-results", filterTracks());
    if (location.hash === "#library") renderTracks("library-list", tracks.filter(track => liked.includes(track.id)));
  } catch (error) {
    // বাংলা নির্দেশনা: Manifest তৈরি না থাকলেও Demo tracks স্বাভাবিকভাবে দেখাবে।
  }
}

let currentIndex = -1;
let liked = JSON.parse(localStorage.getItem("mmusic-liked") || "[]");
const $ = id => document.getElementById(id);
const audio = $("audio");
audio.preload = "metadata";

// বাংলা নির্দেশনা: Web Audio API দিয়ে বাস্তব 5-band Equalizer তৈরি করা হচ্ছে।
let eqContext = null;
let eqSource = null;
let eqFilters = [];
const eqFrequencies = [60, 230, 910, 3600, 14000];
const eqPresets = {
  normal: [0, 0, 0, 0, 0],
  bass: [7, 5, 0, 0, 2],
  pop: [-1, 2, 4, 2, -1],
  rock: [5, 3, -1, 3, 5],
  classical: [4, 2, -1, 2, 4],
  jazz: [4, 2, -2, 2, 4]
};

function setupEqualizer() {
  if (eqContext) {
    if (eqContext.state === "suspended") eqContext.resume().catch(() => {});
    return true;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    $("eq-note").textContent = "Audio equalizer is not supported by this browser.";
    return false;
  }
  try {
    eqContext = new AudioContextClass();
    eqSource = eqContext.createMediaElementSource(audio);
    eqFilters = eqFrequencies.map((frequency, index) => {
      const filter = eqContext.createBiquadFilter();
      filter.type = index === 0 ? "lowshelf" : index === 4 ? "highshelf" : "peaking";
      filter.frequency.value = frequency;
      filter.Q.value = 1;
      filter.gain.value = 0;
      return filter;
    });
    eqSource.connect(eqFilters[0]);
    for (let i = 0; i < eqFilters.length - 1; i++) eqFilters[i].connect(eqFilters[i + 1]);
    eqFilters[eqFilters.length - 1].connect(eqContext.destination);
    $("eq-note").textContent = "Equalizer ready. Adjust the bands while music plays.";
    return true;
  } catch (error) {
    $("eq-note").textContent = "Equalizer could not start in this browser.";
    return false;
  }
}

function setEqualizer(values, activePreset = null) {
  values.forEach((value, index) => {
    const slider = document.querySelector(`[data-eq-band="${index}"]`);
    if (slider) {
      slider.value = value;
      slider.nextElementSibling.textContent = `${value} dB`;
    }
    if (eqFilters[index]) eqFilters[index].gain.setTargetAtTime(Number(value), eqContext.currentTime, 0.03);
  });
  document.querySelectorAll("[data-eq-preset]").forEach(button => {
    button.classList.toggle("active", button.dataset.eqPreset === activePreset);
  });
}

function initEqualizerControls() {
  $("equalizer-toggle").addEventListener("click", () => {
    const panel = $("equalizer-panel");
    const opening = panel.classList.contains("hidden");
    panel.classList.toggle("hidden", !opening);
    $("equalizer-toggle").setAttribute("aria-expanded", String(opening));
    if (opening) setupEqualizer();
  });
  $("eq-close").addEventListener("click", () => {
    $("equalizer-panel").classList.add("hidden");
    $("equalizer-toggle").setAttribute("aria-expanded", "false");
  });
  document.querySelectorAll("[data-eq-preset]").forEach(button => {
    button.addEventListener("click", () => {
      const preset = button.dataset.eqPreset;
      if (setupEqualizer()) setEqualizer(eqPresets[preset], preset);
    });
  });
  document.querySelectorAll("[data-eq-band]").forEach(slider => {
    slider.addEventListener("input", () => {
      if (!setupEqualizer()) return;
      const values = [...document.querySelectorAll("[data-eq-band]")].map(input => Number(input.value));
      setEqualizer(values, null);
    });
  });
}
initEqualizerControls();

// বাংলা নির্দেশনা: সমর্থিত ব্রাউজারে Lock Screen/Notification-এর Media Controls চালু করে।
function updateMediaSession(track) {
  if (!("mediaSession" in navigator) || !track) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: "M-Music"
    });
  } catch (error) {
    // বাংলা নির্দেশনা: কোনো ব্রাউজারে MediaMetadata না থাকলে মূল Player চলতে থাকবে।
  }
}

function updateMediaPosition() {
  if (!("mediaSession" in navigator) || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
  try {
    navigator.mediaSession.setPositionState({
      duration: audio.duration,
      playbackRate: audio.playbackRate || 1,
      position: Math.min(audio.currentTime, audio.duration)
    });
  } catch (error) {
    // বাংলা নির্দেশনা: Position State সমর্থিত না হলেও গান চালানো বন্ধ হবে না।
  }
}

// বাংলা নির্দেশনা: ফোনের Lock Screen/Notification থেকে Play, Pause, Next, Previous ও Seek করা যাবে।
function setupMediaSession() {
  if (!("mediaSession" in navigator)) return;
  const actions = {
    play: () => audio.play().catch(() => {}),
    pause: () => audio.pause(),
    previoustrack: () => $("prev-btn").click(),
    nexttrack: () => $("next-btn").click(),
    seekbackward: details => {
      audio.currentTime = Math.max(0, audio.currentTime - (details.seekOffset || 10));
      updateMediaPosition();
    },
    seekforward: details => {
      if (Number.isFinite(audio.duration)) {
        audio.currentTime = Math.min(audio.duration, audio.currentTime + (details.seekOffset || 10));
        updateMediaPosition();
      }
    },
    seekto: details => {
      if (Number.isFinite(audio.duration) && Number.isFinite(details.seekTime)) {
        audio.currentTime = Math.max(0, Math.min(audio.duration, details.seekTime));
        updateMediaPosition();
      }
    }
  };
  Object.entries(actions).forEach(([action, handler]) => {
    try { navigator.mediaSession.setActionHandler(action, handler); } catch (error) {}
  });
}

setupMediaSession();

// বাংলা নির্দেশনা: Firebase-এর Error Code অনুযায়ী সহজ ভাষায় বার্তা দেখায়।
function authErrorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "An account already exists with this email. Please sign in.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Password must be at least 6 characters long.",
    "auth/user-not-found": "No account was found with this email address.",
    "auth/wrong-password": "The password is incorrect.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/popup-closed-by-user": "The sign-in window was closed before Google sign-in finished. Please try again.",
    "auth/popup-blocked": "Your browser blocked the sign-in popup. Allow popups and try again.",
    "auth/unauthorized-domain": "Add spsoumya24.github.io to Firebase Authorized domains.",
    "auth/network-request-failed": "Check your internet connection and try again.",
    "auth/too-many-requests": "Too many attempts. Please try again later."
  };
  return messages[error.code] || `Something went wrong: ${error.message || "Unknown error"}`;
}

// বাংলা নির্দেশনা: নির্দিষ্ট HTML অংশে গানের তালিকা তৈরি করে।
function renderTracks(target, items) {
  const element = $(target);
  if (!element) return;
  element.innerHTML = "";
  if (!items.length) {
    element.innerHTML = '<p class="auth-note">No tracks are available yet.</p>';
    return;
  }
  items.forEach(track => {
    const row = document.createElement("div");
    row.className = "track-row";
    row.innerHTML = `<div class="cover">${track.symbol}</div><div class="track-info"><strong></strong><span></span></div><button class="track-action ${liked.includes(track.id) ? "liked" : ""}" aria-label="Like track">${liked.includes(track.id) ? "♥" : "♡"}</button><button class="play-track" aria-label="Play track">▶</button>`;
    row.querySelector("strong").textContent = track.title;
    row.querySelector(".track-info span").textContent = track.artist;
    row.querySelector(".play-track").addEventListener("click", () => playTrack(track.id));
    row.querySelector(".track-action").addEventListener("click", () => toggleLike(track.id));
    element.appendChild(row);
  });
}

// বাংলা নির্দেশনা: গান নির্বাচন করে Player-এ দেখায়। src ফাঁকা থাকলে Demo Track-এর বার্তা দেখায়।
function playTrack(id) {
  const index = tracks.findIndex(track => track.id === id);
  if (index < 0) return;
  currentIndex = index;
  const track = tracks[index];
  $("current-title").textContent = track.title;
  $("current-artist").textContent = track.artist;
  $("current-cover").textContent = track.symbol;
  if (!track.src) {
    alert("This is a demo track. Add the path to an audio file you are authorized to use in script.js.");
    return;
  }
  audio.src = track.src;
  audio.play().catch(() => {});
}

// বাংলা নির্দেশনা: পছন্দের গান Local Storage-এ সেভ করে তালিকা আপডেট করে।
function toggleLike(id) {
  liked = liked.includes(id) ? liked.filter(item => item !== id) : [...liked, id];
  localStorage.setItem("mmusic-liked", JSON.stringify(liked));
  renderTracks("track-list", tracks);
  renderTracks("search-results", filterTracks());
  renderTracks("library-list", tracks.filter(track => liked.includes(track.id)));
}

// বাংলা নির্দেশনা: Search বক্সের লেখা অনুযায়ী গান ফিল্টার করে।
function filterTracks() {
  const query = ($("search-input").value || "").toLowerCase();
  return tracks.filter(track => `${track.title} ${track.artist}`.toLowerCase().includes(query));
}

// বাংলা নির্দেশনা: পেজ বদলায়। Home পেজে Back বাটন লুকানো থাকে।
function showView(view, addHistory = true) {
  document.querySelectorAll(".view").forEach(section => section.classList.add("hidden"));
  $(`${view}-view`)?.classList.remove("hidden");
  $("back-btn").classList.toggle("hidden", view === "home");
  document.querySelectorAll("[data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  if (view === "search") renderTracks("search-results", filterTracks());
  if (view === "library") renderTracks("library-list", tracks.filter(track => liked.includes(track.id)));
  if (addHistory) history.pushState({view}, "", `#${view}`);
}

// বাংলা নির্দেশনা: Sidebar, Profile Greeting এবং Bottom Navigation থেকে পেজ খোলা যায়।
document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));
$("explore-btn").addEventListener("click", () => showView("search"));
$("search-input").addEventListener("input", () => renderTracks("search-results", filterTracks()));

// বাংলা নির্দেশনা: YouTube Search নতুন ট্যাবে অফিসিয়াল YouTube ফলাফল খোলে।
$("youtube-search-btn").addEventListener("click", () => {
  const query = $("youtube-search-input").value.trim();
  if (!query) {
    $("youtube-search-input").focus();
    return;
  }
  window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, "_blank", "noopener,noreferrer");
});
$("youtube-search-input").addEventListener("keydown", event => {
  if (event.key === "Enter") $("youtube-search-btn").click();
});

// বাংলা নির্দেশনা: YouTube ভিডিও ও Shorts URL থেকে Video ID বের করে অফিসিয়াল Embed Player চালায়।
function parseYouTubeUrl(value) {
  try {
    const url = new URL(value.trim());
    const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
    let videoId = "";
    let isShort = false;
    if (host === "youtu.be") videoId = url.pathname.split("/").filter(Boolean)[0] || "";
    else if (host.endsWith("youtube.com")) {
      const parts = url.pathname.split("/").filter(Boolean);
      if (url.pathname === "/watch") videoId = url.searchParams.get("v") || "";
      else if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") {
        videoId = parts[1] || "";
        isShort = parts[0] === "shorts";
      }
    }
    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
    return {videoId, isShort};
  } catch (error) {
    return null;
  }
}

function loadYouTubeVideo() {
  const parsed = parseYouTubeUrl($("youtube-url-input").value);
  const note = $("youtube-player-note");
  if (!parsed) {
    note.textContent = "Please paste a valid YouTube video or Shorts link.";
    $("youtube-url-input").focus();
    return;
  }
  const shell = $("youtube-player-shell");
  const frame = $("youtube-frame");
  const wrap = $("youtube-frame-wrap");
  shell.classList.remove("hidden");
  wrap.classList.toggle("is-short", parsed.isShort);
  $("youtube-player-label").textContent = parsed.isShort ? "YouTube Shorts" : "YouTube Video / Song";
  $("youtube-fullscreen-btn").textContent = parsed.isShort ? "⛶ Full-Screen Shorts" : "⛶ Full Screen";
  note.textContent = parsed.isShort
    ? "Shorts layout enabled. Use the YouTube player controls or Full Screen button."
    : "Playback is provided by the official YouTube player.";
  frame.src = `https://www.youtube-nocookie.com/embed/${parsed.videoId}?playsinline=1&rel=0`;
  shell.scrollIntoView({behavior: "smooth", block: "start"});
}
$("youtube-load-btn").addEventListener("click", loadYouTubeVideo);
$("youtube-url-input").addEventListener("keydown", event => {
  if (event.key === "Enter") loadYouTubeVideo();
});
$("youtube-fullscreen-btn").addEventListener("click", async () => {
  const frame = $("youtube-frame");
  try {
    if (frame.requestFullscreen) await frame.requestFullscreen();
    else if (frame.webkitEnterFullscreen) frame.webkitEnterFullscreen();
    else $("youtube-player-note").textContent = "Use the Full Screen control inside the YouTube player on this device.";
  } catch (error) {
    $("youtube-player-note").textContent = "Tap the Full Screen icon inside the YouTube player.";
  }
});

// বাংলা নির্দেশনা: Back বাটন আগের পেজে ফেরায়; Home-এ Back বাটন দেখানো হয় না।
$("back-btn").addEventListener("click", () => {
  if (history.state?.view && history.state.view !== "home") history.back();
  else showView("home");
});
window.addEventListener("popstate", () => {
  const view = location.hash.replace("#", "") || "home";
  showView(view, false);
});

// বাংলা নির্দেশনা: Music Player-এর Play/Pause, Next, Previous, Volume ও Progress নিয়ন্ত্রণ।
$("play-btn").addEventListener("click", () => {
  if (currentIndex < 0) return playTrack(tracks[0].id);
  if (audio.src) audio.paused ? audio.play() : audio.pause();
});
$("next-btn").addEventListener("click", () => playTrack(tracks[(currentIndex + 1 + tracks.length) % tracks.length].id));
$("prev-btn").addEventListener("click", () => playTrack(tracks[(currentIndex - 1 + tracks.length) % tracks.length].id));
$("volume").addEventListener("input", event => audio.volume = Number(event.target.value));
audio.addEventListener("play", () => $("play-btn").textContent = "Ⅱ");
audio.addEventListener("pause", () => $("play-btn").textContent = "▶");
audio.addEventListener("timeupdate", () => {
  $("progress").value = audio.duration ? audio.currentTime / audio.duration * 100 : 0;
  $("current-time").textContent = formatTime(audio.currentTime);
  $("duration").textContent = formatTime(audio.duration || 0);
});
$("progress").addEventListener("input", event => {
  if (audio.duration) audio.currentTime = audio.duration * Number(event.target.value) / 100;
});
audio.addEventListener("loadedmetadata", updateMediaPosition);
audio.addEventListener("durationchange", updateMediaPosition);
audio.addEventListener("ended", () => {
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "none";
  $("next-btn").click();
});
function formatTime(seconds) {
  return Number.isFinite(seconds) ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}` : "0:00";
}

// বাংলা নির্দেশনা: Google Account দিয়ে Login করার ব্যবস্থা।
$("google-login").addEventListener("click", async () => {
  $("auth-note").textContent = "Signing in with Google...";
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({prompt: "select_account"});
    await signInWithPopup(auth, provider);
  } catch (error) {
    $("auth-note").textContent = authErrorMessage(error);
  }
});

// বাংলা নির্দেশনা: Email এবং Password দিয়ে নতুন Account তৈরি করে।
$("email-register").addEventListener("click", async () => {
  const name = $("auth-name").value.trim();
  const email = $("auth-email").value.trim();
  const password = $("auth-password").value;
  if (!name) {
    $("auth-note").textContent = "Enter your name to create a new account.";
    $("auth-name").focus();
    return;
  }
  if (!email || !password) {
    $("auth-note").textContent = "Please enter your email and password.";
    return;
  }
  $("auth-note").textContent = "Creating your account...";
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, {displayName: name});
    // বাংলা নির্দেশনা: নতুন নামটি Header ও Profile-এ সঙ্গে সঙ্গে দেখানো হচ্ছে।
    $("user-name").textContent = name;
    $("header-greeting").textContent = `Hi, ${name} 👋`;
    $("avatar").textContent = name.slice(0, 1).toUpperCase();
    $("auth-note").textContent = "Your M-Music account has been created successfully!";
  } catch (error) {
    $("auth-note").textContent = authErrorMessage(error);
  }
});

// বাংলা নির্দেশনা: আগে থেকে Account থাকলে Email ও Password দিয়ে Login করে।
$("email-auth-form").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("auth-email").value.trim();
  const password = $("auth-password").value;
  $("auth-note").textContent = "Signing in with email...";
  try {
    await signInWithEmailAndPassword(auth, email, password);
    $("auth-note").textContent = "You are signed in successfully. Welcome to M-Music!";
  } catch (error) {
    $("auth-note").textContent = authErrorMessage(error);
  }
});

// বাংলা নির্দেশনা: Password ভুলে গেলে Email-এ Reset Link পাঠায়।
$("forgot-password").addEventListener("click", async () => {
  const email = $("auth-email").value.trim();
  if (!email) {
    $("auth-note").textContent = "Enter your email address to receive a password reset link.";
    $("auth-email").focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    $("auth-note").textContent = "A password reset link has been sent to your email. Check your inbox or spam folder.";
  } catch (error) {
    $("auth-note").textContent = authErrorMessage(error);
  }
});

// বাংলা নির্দেশনা: Logout বাটনে চাপ দিলে Firebase Account থেকে Sign out হয়।
$("signout").addEventListener("click", async () => {
  try {
    await signOut(auth);
    $("auth-note").textContent = "You have signed out of M-Music.";
  } catch (error) {
    $("auth-note").textContent = authErrorMessage(error);
  }
});

// বাংলা নির্দেশনা: Login থাকলে নাম, Email ও Profile ছবি দেখায়; Logout থাকলে Guest তথ্য দেখায়।
onAuthStateChanged(auth, user => {
  if (user) {
    const displayName = user.displayName || (user.email ? user.email.split("@")[0] : "User");
    $("user-name").textContent = displayName;
    $("header-greeting").textContent = `Hi, ${displayName} 👋`;
    $("user-email").textContent = user.email || "";
    $("avatar").innerHTML = "";
    if (user.photoURL) {
      const image = document.createElement("img");
      image.src = user.photoURL;
      image.alt = "Profile";
      $("avatar").appendChild(image);
    } else {
      $("avatar").textContent = displayName.slice(0, 1).toUpperCase();
    }
    $("google-login").classList.add("hidden");
    $("email-auth-form").classList.add("hidden");
    document.querySelector(".auth-divider").classList.add("hidden");
    $("signout").classList.remove("hidden");
    $("auth-note").textContent = "You are currently signed in to M-Music.";
  } else {
    $("user-name").textContent = "Welcome to M-Music";
    $("header-greeting").textContent = "Hi, User 👋";
    $("user-email").textContent = "Sign in to personalise your music experience.";
    $("avatar").textContent = "M";
    $("google-login").classList.remove("hidden");
    $("email-auth-form").classList.remove("hidden");
    document.querySelector(".auth-divider").classList.remove("hidden");
    $("signout").classList.add("hidden");
  }
});

// বাংলা নির্দেশনা: ওয়েবসাইট প্রথমবার খুললে Home পেজ এবং Popular Tracks দেখায়।
renderTracks("track-list", tracks);
loadUploadedTracks();
showView("home", false);
