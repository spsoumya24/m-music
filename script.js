// বাংলা নির্দেশনা: এই ফাইলের JavaScript দিয়ে মেনু, গান, পছন্দের তালিকা ও Google Login চালানো হয়।
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// বাংলা নির্দেশনা: Firebase Console থেকে পাওয়া নিজের Web App তথ্য এখানে বসাতে হবে।
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_APP_ID"
};

// বাংলা নির্দেশনা: কনফিগারেশন না বসানো পর্যন্ত Google Login চালু হবে না।
let auth = null;
const configured = !Object.values(firebaseConfig).some(value => value.startsWith("YOUR_"));
if (configured) auth = getAuth(initializeApp(firebaseConfig));

// বাংলা নির্দেশনা: এখানে নিজের বা ব্যবহারের অনুমতি আছে এমন গানের তথ্য যোগ করুন। Demo গানের src ফাঁকা।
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
    row.innerHTML = `<div class="cover">${track.symbol}</div><div class="track-info"><strong></strong><span></span></div><button class="track-action ${liked.includes(track.id) ? "liked" : ""}">${liked.includes(track.id) ? "♥" : "♡"}</button><button class="play-track">▶</button>`;
    row.querySelector("strong").textContent = track.title;
    row.querySelector(".track-info span").textContent = track.artist;
    row.querySelector(".play-track").addEventListener("click", () => playTrack(track.id));
    row.querySelector(".track-action").addEventListener("click", () => toggleLike(track.id));
    element.appendChild(row);
  });
}

// বাংলা নির্দেশনা: গান নির্বাচন করে Player-এ দেখায়। src ফাঁকা থাকলে এটি Demo গান হিসেবে বার্তা দেখায়।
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

// বাংলা নির্দেশনা: পছন্দের গান Local Storage-এ সেভ করে এবং তালিকা নতুন করে দেখায়।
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

// বাংলা নির্দেশনা: পেজ বদলায়। Home পেজে Back বাটন লুকানো থাকে, অন্য পেজে দেখা যায়।
function showView(view, addHistory = true) {
  document.querySelectorAll(".view").forEach(section => section.classList.add("hidden"));
  $(`${view}-view`)?.classList.remove("hidden");
  $("back-btn").classList.toggle("hidden", view === "home");
  document.querySelectorAll("[data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  if (view === "search") renderTracks("search-results", filterTracks());
  if (view === "library") renderTracks("library-list", tracks.filter(track => liked.includes(track.id)));
  if (addHistory) history.pushState({view}, "", `#${view}`);
}

// বাংলা নির্দেশনা: সাইডবার, প্রোফাইল আইকন এবং মোবাইলের নিচের মেনু থেকে পেজ খোলা যায়।
document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click", () => showView(button.dataset.view)));
$("explore-btn").addEventListener("click", () => showView("search"));
$("search-input").addEventListener("input", () => renderTracks("search-results", filterTracks()));

// বাংলা নির্দেশনা: Back বাটন আগের পেজে ফেরায়। Home-এ এই বাটন দেখানো হয় না।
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

// বাংলা নির্দেশনা: Firebase ঠিকভাবে সেটআপ করা থাকলে Google Account দিয়ে Login করা যাবে।
$("google-login").addEventListener("click", async () => {
  if (!auth) {
    $("auth-note").textContent = "Google Login চালু করতে README.md-এর বাংলা Firebase নির্দেশনা অনুসরণ করুন।";
    return;
  }
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (error) {
    $("auth-note").textContent = "Login করা যায়নি: " + error.message;
  }
});
$("signout").addEventListener("click", () => auth && signOut(auth));

// বাংলা নির্দেশনা: Login হলে ব্যবহারকারীর নাম, Email ও Profile ছবি দেখায়।
if (auth) {
  onAuthStateChanged(auth, user => {
    if (user) {
      const displayName = user.displayName || "User";
      $("user-name").textContent = displayName;
      $("header-greeting").textContent = `Hi, ${displayName} 👋`;
      $("user-email").textContent = user.email || "";
      $("avatar").innerHTML = user.photoURL ? `<img src="${user.photoURL}" alt="Profile">` : (user.displayName || "M").slice(0, 1);
      $("google-login").classList.add("hidden");
      $("signout").classList.remove("hidden");
      $("auth-note").textContent = "আপনি Google Account দিয়ে Login করেছেন।";
    } else {
      $("user-name").textContent = "Welcome to M-Music";
      $("header-greeting").textContent = "Hi, User 👋";
      $("user-email").textContent = "Sign in to personalise your music experience.";
      $("avatar").textContent = "M";
      $("google-login").classList.remove("hidden");
      $("signout").classList.add("hidden");
    }
  });
}

// বাংলা নির্দেশনা: ওয়েবসাইট প্রথমবার খুললে Home পেজ এবং Popular Tracks দেখায়।
renderTracks("track-list", tracks);
showView("home", false);
