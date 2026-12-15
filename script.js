/* M-Music website controller.
   Local files are played on this device only; nothing is uploaded.
   Online catalogue and Firebase sign-in require a configured provider/backend. */

const $ = (id) => document.getElementById(id);
const audio = $('audio');
const tracks = [];
let currentIndex = -1;
let audioContext = null;
let sourceNode = null;
let eqFilters = [];
let currentView = 'home';
const objectUrls = new Set();
const favoriteIds = new Set(JSON.parse(localStorage.getItem('mmusic:favorites') || '[]'));

function setNotice(message) {
  const note = $('auth-note');
  if (note) note.textContent = message;
}
function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}
function saveFavorites() {
  localStorage.setItem('mmusic:favorites', JSON.stringify([...favoriteIds]));
}
function navigate(view) {
  if (!['home', 'search', 'library', 'profile'].includes(view)) view = 'home';
  currentView = view;
  document.querySelectorAll('.view').forEach(section => section.classList.toggle('hidden', section.id !== `${view}-view`));
  document.querySelectorAll('[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === view));
  $('back-btn')?.classList.toggle('hidden', view === 'home');
  if (view === 'library') renderTrackList($('library-list'), tracks.filter(t => favoriteIds.has(t.id)), 'No favourites yet. Add music from your device and tap ♡ to save it.');
  if (view === 'home') renderTrackList($('track-list'), tracks, 'No music added yet. Choose audio files from your phone to start your private library.');
  if (view === 'search') searchTracks($('search-input')?.value || '');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function emptyState(container, title, message, buttonLabel = 'Add music from this device') {
  if (!container) return;
  container.replaceChildren();
  const box = document.createElement('div');
  box.className = 'empty-state';
  const heading = document.createElement('strong'); heading.textContent = title;
  const body = document.createElement('p'); body.textContent = message;
  const button = document.createElement('button'); button.className = 'primary-btn'; button.type = 'button'; button.textContent = buttonLabel;
  button.addEventListener('click', chooseLocalFiles);
  box.append(heading, body, button);
  container.append(box);
}
function renderTrackList(container, list, emptyMessage) {
  if (!container) return;
  container.replaceChildren();
  if (!list.length) {
    emptyState(container, 'Your music starts here', emptyMessage);
    return;
  }
  list.forEach(track => {
    const row = document.createElement('div'); row.className = 'track-row';
    const cover = document.createElement('div'); cover.className = 'track-cover'; cover.textContent = '♪';
    const meta = document.createElement('div'); meta.className = 'track-meta';
    const title = document.createElement('strong'); title.textContent = track.title;
    const artist = document.createElement('small'); artist.textContent = `${track.artist} • ${formatTime(track.duration || 0)}`;
    meta.append(title, artist);
    const like = document.createElement('button'); like.className = 'like-btn'; like.type = 'button'; like.textContent = favoriteIds.has(track.id) ? '♥' : '♡'; like.setAttribute('aria-label', 'Toggle favourite');
    like.addEventListener('click', () => toggleFavorite(track));
    const play = document.createElement('button'); play.className = 'track-play'; play.type = 'button'; play.textContent = currentIndex >= 0 && tracks[currentIndex]?.id === track.id && !audio.paused ? 'Ⅱ' : '▶';
    play.addEventListener('click', () => playTrack(track));
    row.append(cover, meta, like, play); container.append(row);
  });
}
function renderAllLists() {
  renderTrackList($('track-list'), tracks, 'No music added yet. Choose audio files from your phone to start your private library.');
  renderTrackList($('library-list'), tracks.filter(t => favoriteIds.has(t.id)), 'Your favourite tracks will appear here. Tap ♡ beside a track to save it.');
  searchTracks($('search-input')?.value || '');
}
function chooseLocalFiles() {
  const picker = document.createElement('input');
  picker.type = 'file'; picker.accept = 'audio/*'; picker.multiple = true;
  picker.addEventListener('change', () => {
    [...(picker.files || [])].forEach(file => {
      const url = URL.createObjectURL(file); objectUrls.add(url);
      const track = { id: `${file.name}:${file.size}:${file.lastModified}`, title: file.name.replace(/\.[^.]+$/, ''), artist: 'On this device', duration: 0, url };
      tracks.push(track);
      const probe = new Audio(); probe.src = url;
      probe.addEventListener('loadedmetadata', () => { track.duration = probe.duration || 0; renderAllLists(); }, { once: true });
    });
    renderAllLists();
    if (tracks.length && currentIndex === -1) playTrack(tracks[tracks.length - 1]);
  });
  picker.click();
}
function searchTracks(query) {
  const q = query.trim().toLocaleLowerCase();
  const matches = tracks.filter(t => !q || `${t.title} ${t.artist}`.toLocaleLowerCase().includes(q));
  renderTrackList($('search-results'), matches, 'No matching tracks in your device library yet. Add audio files to search them here.');
}
function updatePlayer() {
  if (currentIndex < 0 || !tracks[currentIndex]) return;
  const track = tracks[currentIndex];
  $('current-title').textContent = track.title;
  $('current-artist').textContent = track.artist;
  $('current-cover').textContent = '♪';
  $('current-like').textContent = favoriteIds.has(track.id) ? '♥' : '♡';
  $('play-btn').textContent = audio.paused ? '▶' : 'Ⅱ';
  $('current-time').textContent = formatTime(audio.currentTime);
  $('duration').textContent = formatTime(audio.duration || track.duration);
  $('progress').value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  renderAllLists();
}
function playTrack(track) {
  const index = tracks.findIndex(t => t.id === track.id);
  if (index < 0) return;
  if (currentIndex !== index) { currentIndex = index; audio.src = track.url; audio.load(); }
  audio.play().then(updatePlayer).catch(() => setNotice('This audio file could not be played by the browser. Try another local audio file.'));
  updatePlayer();
}
function toggleFavorite(track) {
  if (favoriteIds.has(track.id)) favoriteIds.delete(track.id); else favoriteIds.add(track.id);
  saveFavorites(); renderAllLists();
  if (currentIndex >= 0) $('current-like').textContent = favoriteIds.has(tracks[currentIndex].id) ? '♥' : '♡';
}
function playNext(direction) {
  if (!tracks.length) return;
  currentIndex = (currentIndex + direction + tracks.length) % tracks.length;
  playTrack(tracks[currentIndex]);
}

// Navigation for both desktop sidebar and mobile bottom navigation.
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.view)));
$('explore-btn')?.addEventListener('click', () => navigate('search'));
$('back-btn')?.addEventListener('click', () => navigate('home'));
$('search-input')?.addEventListener('input', event => searchTracks(event.target.value));
$('track-list')?.addEventListener('dblclick', event => { const row = event.target.closest('.track-row'); if (!row) return; });

// Local music controls.
$('play-btn')?.addEventListener('click', () => {
  if (currentIndex < 0) { chooseLocalFiles(); return; }
  if (audio.paused) audio.play().catch(() => {}); else audio.pause();
  updatePlayer();
});
$('prev-btn')?.addEventListener('click', () => playNext(-1));
$('next-btn')?.addEventListener('click', () => playNext(1));
$('progress')?.addEventListener('input', event => { if (audio.duration) audio.currentTime = (Number(event.target.value) / 100) * audio.duration; });
$('volume')?.addEventListener('input', event => { audio.volume = Number(event.target.value); });
audio.volume = Number($('volume')?.value || .8);
audio.addEventListener('timeupdate', updatePlayer);
audio.addEventListener('play', updatePlayer);
audio.addEventListener('pause', updatePlayer);
audio.addEventListener('ended', () => playNext(1));
$('current-like')?.addEventListener('click', () => { if (currentIndex >= 0) toggleFavorite(tracks[currentIndex]); });

// Web Audio equalizer. Browser/device support can vary.
function initEqualizer() {
  if (audioContext) return true;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) { $('eq-note').textContent = 'Equalizer is not supported by this browser.'; return false; }
  audioContext = new AudioCtx();
  sourceNode = audioContext.createMediaElementSource(audio);
  const frequencies = [60, 230, 910, 3600, 14000];
  let previous = sourceNode;
  frequencies.forEach((frequency, index) => {
    const filter = audioContext.createBiquadFilter();
    filter.type = index === 0 ? 'lowshelf' : index === 4 ? 'highshelf' : 'peaking';
    filter.frequency.value = frequency; filter.Q.value = 1;
    const slider = document.querySelector(`[data-eq-band="${index}"]`);
    filter.gain.value = Number(slider?.value || 0);
    previous.connect(filter); previous = filter; eqFilters.push(filter);
  });
  previous.connect(audioContext.destination);
  $('eq-note').textContent = 'Equalizer ready for tracks selected from this device.';
  return true;
}
$('equalizer-toggle')?.addEventListener('click', async () => {
  const panel = $('equalizer-panel');
  panel.classList.toggle('hidden');
  $('equalizer-toggle').setAttribute('aria-expanded', String(!panel.classList.contains('hidden')));
  if (!panel.classList.contains('hidden') && initEqualizer() && audioContext.state === 'suspended') await audioContext.resume();
});
$('eq-close')?.addEventListener('click', () => { $('equalizer-panel').classList.add('hidden'); $('equalizer-toggle').setAttribute('aria-expanded', 'false'); });
document.querySelectorAll('[data-eq-band]').forEach(slider => slider.addEventListener('input', () => {
  const index = Number(slider.dataset.eqBand); const output = slider.parentElement.querySelector('output');
  if (output) output.textContent = `${slider.value} dB`;
  if (eqFilters[index]) eqFilters[index].gain.value = Number(slider.value);
}));
const presets = {
  normal: [0, 0, 0, 0, 0], bass: [8, 5, 1, 0, -1], pop: [2, 4, 1, 4, 2],
  rock: [5, 2, -1, 3, 5], classical: [4, 2, -1, 2, 4], jazz: [4, 2, 0, 3, 4]
};
document.querySelectorAll('[data-eq-preset]').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('[data-eq-preset]').forEach(item => item.classList.toggle('active', item === button));
  const values = presets[button.dataset.eqPreset] || presets.normal;
  document.querySelectorAll('[data-eq-band]').forEach((slider, i) => { slider.value = values[i]; slider.dispatchEvent(new Event('input')); });
}));

// YouTube search opens YouTube's own results page; playback uses the official embed player.
$('youtube-search-btn')?.addEventListener('click', () => {
  const query = $('youtube-search-input')?.value.trim();
  if (!query) { $('youtube-search-input')?.focus(); return; }
  window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, '_blank', 'noopener');
});
function youtubeVideoId(value) {
  try {
    const url = new URL(value);
    if (url.hostname === 'youtu.be' || url.hostname.endsWith('.youtu.be')) return url.pathname.split('/').filter(Boolean)[0] || '';
    if (url.hostname.includes('youtube.com')) {
      if (url.pathname === '/watch') return url.searchParams.get('v') || '';
      const parts = url.pathname.split('/').filter(Boolean);
      if (['shorts', 'embed', 'live'].includes(parts[0])) return parts[1] || '';
    }
  } catch (_) {}
  return '';
}
$('youtube-load-btn')?.addEventListener('click', () => {
  const id = youtubeVideoId($('youtube-url-input')?.value.trim() || '');
  if (!id) { $('youtube-player-note').textContent = 'Enter a valid YouTube video or Shorts link.'; return; }
  $('youtube-frame').src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`;
  $('youtube-player-label').textContent = 'Official YouTube Player';
  $('youtube-player-note').textContent = 'Playback is provided by YouTube. Background playback and ads follow YouTube rules.';
  $('youtube-player-shell').classList.remove('hidden');
});
$('youtube-fullscreen-btn')?.addEventListener('click', () => $('youtube-frame-wrap')?.requestFullscreen?.());

// Firebase is intentionally not simulated. Configure Firebase Auth before enabling sign-in.
const authMessage = 'Account sign-in is not connected yet. Firebase project configuration is required before Google or email login can work.';
$('google-login')?.addEventListener('click', () => setNotice(authMessage));
$('email-auth-form')?.addEventListener('submit', event => { event.preventDefault(); setNotice(authMessage); });
$('email-register')?.addEventListener('click', () => setNotice(authMessage));
$('forgot-password')?.addEventListener('click', () => setNotice(authMessage));

window.addEventListener('beforeunload', () => objectUrls.forEach(url => URL.revokeObjectURL(url)));
renderAllLists();
navigate('home');
