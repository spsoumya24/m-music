// M-Music starter app. Add audio files you own or are licensed to use.
const tracks = [
  { id: 1, title: "Midnight Drive", artist: "M-Music Demo", src: "", symbol: "🌙" },
  { id: 2, title: "Golden Hour", artist: "M-Music Demo", src: "", symbol: "☀️" },
  { id: 3, title: "Ocean Lights", artist: "M-Music Demo", src: "", symbol: "🌊" },
  { id: 4, title: "Electric Dreams", artist: "M-Music Demo", src: "", symbol: "⚡" }
];
let currentIndex = -1;
let liked = JSON.parse(localStorage.getItem("mmusic-liked") || "[]");
const audio = document.getElementById("audio");
const $ = id => document.getElementById(id);

function renderTracks(target, items) {
  const el = $(target);
  if (!el) return;
  el.innerHTML = "";
  if (!items.length) { el.innerHTML = '<p class="empty-message">No tracks found.</p>'; return; }
  items.forEach(track => {
    const row = document.createElement("div");
    row.className = "track-row";
    row.innerHTML = `<div class="cover">${track.symbol}</div><div class="track-info"><strong></strong><span></span></div><button class="track-action ${liked.includes(track.id) ? "liked" : ""}" aria-label="Like track">${liked.includes(track.id) ? "♥" : "♡"}</button><button class="play-track" aria-label="Play track">▶</button>`;
    row.querySelector("strong").textContent = track.title;
    row.querySelector(".track-info span").textContent = track.artist;
    row.querySelector(".play-track").addEventListener("click", () => playTrack(track.id));
    row.querySelector(".track-action").addEventListener("click", () => toggleLike(track.id));
    el.appendChild(row);
  });
}
function playTrack(id) {
  const index = tracks.findIndex(t => t.id === id);
  if (index < 0) return;
  currentIndex = index;
  const track = tracks[index];
  $("current-title").textContent = track.title;
  $("current-artist").textContent = track.artist;
  $("current-cover").textContent = track.symbol;
  if (!track.src) {
    $("play-btn").textContent = "▶";
    alert("This is a demo track. Add your own licensed audio file in the tracks list in script.js to play music.");
    return;
  }
  audio.src = track.src;
  audio.play().then(() => $("play-btn").textContent = "Ⅱ").catch(() => $("play-btn").textContent = "▶");
}
function toggleLike(id) {
  liked = liked.includes(id) ? liked.filter(x => x !== id) : [...liked, id];
  localStorage.setItem("mmusic-liked", JSON.stringify(liked));
  renderTracks("track-list", tracks);
  renderTracks("search-results", filteredTracks());
  renderTracks("liked-list", tracks.filter(t => liked.includes(t.id)));
  if (currentIndex >= 0) $("current-like").textContent = liked.includes(tracks[currentIndex].id) ? "♥" : "♡";
}
function filteredTracks() {
  const q = ($("search-input")?.value || "").toLowerCase();
  return tracks.filter(t => `${t.title} ${t.artist}`.toLowerCase().includes(q));
}
function showView(view) {
  document.querySelectorAll(".view").forEach(v => v.classList.add("hidden"));
  $(`${view}-view`)?.classList.remove("hidden");
  document.querySelectorAll(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  if (view === "liked") renderTracks("liked-list", tracks.filter(t => liked.includes(t.id)));
  if (view === "search") renderTracks("search-results", filteredTracks());
}
document.querySelectorAll(".nav-item").forEach(b => b.addEventListener("click", () => showView(b.dataset.view)));
$("explore-btn").addEventListener("click", () => showView("search"));
$("search-input").addEventListener("input", () => renderTracks("search-results", filteredTracks()));
$("play-btn").addEventListener("click", () => {
  if (currentIndex < 0) return playTrack(tracks[0].id);
  if (!audio.src) return;
  if (audio.paused) audio.play(); else audio.pause();
});
audio.addEventListener("play", () => $("play-btn").textContent = "Ⅱ");
audio.addEventListener("pause", () => $("play-btn").textContent = "▶");
$("next-btn").addEventListener("click", () => playTrack(tracks[(currentIndex + 1 + tracks.length) % tracks.length].id));
$("prev-btn").addEventListener("click", () => playTrack(tracks[(currentIndex - 1 + tracks.length) % tracks.length].id));
$("volume").addEventListener("input", e => audio.volume = Number(e.target.value));
audio.addEventListener("timeupdate", () => {
  $("progress").value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  $("current-time").textContent = formatTime(audio.currentTime);
  $("duration").textContent = formatTime(audio.duration || 0);
});
$("progress").addEventListener("input", e => { if (audio.duration) audio.currentTime = audio.duration * Number(e.target.value) / 100; });
audio.addEventListener("ended", () => $("next-btn").click());
$("current-like").addEventListener("click", () => { if (currentIndex >= 0) toggleLike(tracks[currentIndex].id); });
function formatTime(seconds) { if (!Number.isFinite(seconds)) return "0:00"; return `${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,"0")}`; }
renderTracks("track-list", tracks);
