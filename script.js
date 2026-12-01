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

let currentIndex = -1;
let liked = JSON.parse(localStorage.getItem("mmusic-liked") || "[]");
const $ = id => document.getElementById(id);
const audio = $("audio");

// বাংলা নির্দেশনা: Firebase-এর Error Code অনুযায়ী সহজ ভাষায় বার্তা দেখায়।
function authErrorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "এই Email দিয়ে আগে Account খোলা হয়েছে। Sign in করুন।",
    "auth/invalid-email": "সঠিক Email Address লিখুন।",
    "auth/weak-password": "Password কমপক্ষে ৬ অক্ষরের হতে হবে।",
    "auth/user-not-found": "এই Email দিয়ে কোনো Account পাওয়া যায়নি।",
    "auth/wrong-password": "Password সঠিক নয়।",
    "auth/invalid-credential": "Email অথবা Password সঠিক নয়।",
    "auth/popup-closed-by-user": "Google Login সম্পূর্ণ হওয়ার আগে Popup বন্ধ হয়েছে। আবার চেষ্টা করুন।",
    "auth/popup-blocked": "Browser Popup Block করেছে। Popup Allow করে আবার চেষ্টা করুন।",
    "auth/unauthorized-domain": "Firebase-এর Authorized domains-এ spsoumya24.github.io যোগ করতে হবে।",
    "auth/network-request-failed": "ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
    "auth/too-many-requests": "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।"
  };
  return messages[error.code] || `কাজটি সম্পন্ন হয়নি: ${error.message || "Unknown error"}`;
}

// বাংলা নির্দেশনা: নির্দিষ্ট HTML অংশে গানের তালিকা তৈরি করে।
function renderTracks(target, items) {
  const element = $(target);
  if (!element) return;
  element.innerHTML = "";
  if (!items.length) {
    element.innerHTML = '<p class="auth-note">এখনও কোনো গান নেই।</p>';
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
    alert("এটি একটি Demo Track। script.js ফাইলে নিজের অনুমতিপ্রাপ্ত অডিও ফাইলের ঠিকানা যোগ করুন।");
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
audio.addEventListener("ended", () => $("next-btn").click());
function formatTime(seconds) {
  return Number.isFinite(seconds) ? `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}` : "0:00";
}

// বাংলা নির্দেশনা: Google Account দিয়ে Login করার ব্যবস্থা।
$("google-login").addEventListener("click", async () => {
  $("auth-note").textContent = "Google Login করা হচ্ছে...";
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
    $("auth-note").textContent = "নতুন Account খুলতে Your name লিখুন।";
    $("auth-name").focus();
    return;
  }
  if (!email || !password) {
    $("auth-note").textContent = "Email এবং Password লিখুন।";
    return;
  }
  $("auth-note").textContent = "নতুন Account তৈরি হচ্ছে...";
  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, {displayName: name});
    // বাংলা নির্দেশনা: নতুন নামটি Header ও Profile-এ সঙ্গে সঙ্গে দেখানো হচ্ছে।
    $("user-name").textContent = name;
    $("header-greeting").textContent = `Hi, ${name} 👋`;
    $("avatar").textContent = name.slice(0, 1).toUpperCase();
    $("auth-note").textContent = "তোমার M-Music Account তৈরি হয়েছে!";
  } catch (error) {
    $("auth-note").textContent = authErrorMessage(error);
  }
});

// বাংলা নির্দেশনা: আগে থেকে Account থাকলে Email ও Password দিয়ে Login করে।
$("email-auth-form").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("auth-email").value.trim();
  const password = $("auth-password").value;
  $("auth-note").textContent = "Email দিয়ে Login করা হচ্ছে...";
  try {
    await signInWithEmailAndPassword(auth, email, password);
    $("auth-note").textContent = "সফলভাবে Login হয়েছে। Welcome to M-Music!";
  } catch (error) {
    $("auth-note").textContent = authErrorMessage(error);
  }
});

// বাংলা নির্দেশনা: Password ভুলে গেলে Email-এ Reset Link পাঠায়।
$("forgot-password").addEventListener("click", async () => {
  const email = $("auth-email").value.trim();
  if (!email) {
    $("auth-note").textContent = "Password Reset Link পাঠাতে আগে Email লিখুন।";
    $("auth-email").focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    $("auth-note").textContent = "Password Reset Link তোমার Email-এ পাঠানো হয়েছে। Inbox/Spam দেখো।";
  } catch (error) {
    $("auth-note").textContent = authErrorMessage(error);
  }
});

// বাংলা নির্দেশনা: Logout বাটনে চাপ দিলে Firebase Account থেকে Sign out হয়।
$("signout").addEventListener("click", async () => {
  try {
    await signOut(auth);
    $("auth-note").textContent = "তুমি M-Music থেকে Logout করেছো।";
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
    $("auth-note").textContent = "তুমি M-Music-এ Login করা অবস্থায় আছো।";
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
showView("home", false);
