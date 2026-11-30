import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// STEP: Replace these placeholder values with your Firebase Web App config.
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_APP_ID"
};
let auth = null;
const configured = !Object.values(firebaseConfig).some(v => v.startsWith("YOUR_"));
if (configured) auth = getAuth(initializeApp(firebaseConfig));

const tracks = [
 {id:1,title:"Midnight Drive",artist:"M-Music Demo",src:"",symbol:"🌙"},
 {id:2,title:"Golden Hour",artist:"M-Music Demo",src:"",symbol:"☀️"},
 {id:3,title:"Ocean Lights",artist:"M-Music Demo",src:"",symbol:"🌊"},
 {id:4,title:"Electric Dreams",artist:"M-Music Demo",src:"",symbol:"⚡"}
];
let currentIndex=-1, liked=JSON.parse(localStorage.getItem("mmusic-liked")||"[]");
const $=id=>document.getElementById(id), audio=$("audio");
function renderTracks(target,items){const el=$(target);if(!el)return;el.innerHTML="";items.forEach(t=>{const row=document.createElement("div");row.className="track-row";row.innerHTML=`<div class="cover">${t.symbol}</div><div class="track-info"><strong></strong><span></span></div><button class="track-action ${liked.includes(t.id)?"liked":""}">${liked.includes(t.id)?"♥":"♡"}</button><button class="play-track">▶</button>`;row.querySelector("strong").textContent=t.title;row.querySelector(".track-info span").textContent=t.artist;row.querySelector(".play-track").onclick=()=>playTrack(t.id);row.querySelector(".track-action").onclick=()=>toggleLike(t.id);el.appendChild(row);});if(!items.length)el.innerHTML='<p class="auth-note">No tracks yet.</p>';}
function playTrack(id){const i=tracks.findIndex(t=>t.id===id);if(i<0)return;currentIndex=i;const t=tracks[i];$("current-title").textContent=t.title;$("current-artist").textContent=t.artist;$("current-cover").textContent=t.symbol;if(!t.src){alert("This is a demo track. Add your own licensed audio file to the tracks list in script.js.");return;}audio.src=t.src;audio.play().catch(()=>{});}
function toggleLike(id){liked=liked.includes(id)?liked.filter(x=>x!==id):[...liked,id];localStorage.setItem("mmusic-liked",JSON.stringify(liked));renderTracks("track-list",tracks);renderTracks("search-results",filterTracks());renderTracks("library-list",tracks.filter(t=>liked.includes(t.id)));}
function filterTracks(){const q=($("search-input").value||"").toLowerCase();return tracks.filter(t=>(t.title+" "+t.artist).toLowerCase().includes(q));}
function showView(v){document.querySelectorAll(".view").forEach(x=>x.classList.add("hidden"));$(v+"-view")?.classList.remove("hidden");document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===v));if(v==="search")renderTracks("search-results",filterTracks());if(v==="library")renderTracks("library-list",tracks.filter(t=>liked.includes(t.id)));history.pushState({view:v},"","#"+v);}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$("explore-btn").onclick=()=>showView("search");$("search-input").oninput=()=>renderTracks("search-results",filterTracks());
$("back-btn").onclick=()=>{if(history.state?.view){history.back();}else showView("home");};
window.addEventListener("popstate",()=>{const v=location.hash.replace("#","")||"home";document.querySelectorAll(".view").forEach(x=>x.classList.add("hidden"));$(v+"-view")?.classList.remove("hidden");document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===v));});
$("play-btn").onclick=()=>{if(currentIndex<0)return playTrack(tracks[0].id);if(audio.src){audio.paused?audio.play():audio.pause();}};
$("next-btn").onclick=()=>playTrack(tracks[(currentIndex+1+tracks.length)%tracks.length].id);$("prev-btn").onclick=()=>playTrack(tracks[(currentIndex-1+tracks.length)%tracks.length].id);
$("volume").oninput=e=>audio.volume=Number(e.target.value);audio.onplay=()=>$("play-btn").textContent="Ⅱ";audio.onpause=()=>$("play-btn").textContent="▶";
audio.ontimeupdate=()=>{$("progress").value=audio.duration?audio.currentTime/audio.duration*100:0;$("current-time").textContent=fmt(audio.currentTime);$("duration").textContent=fmt(audio.duration||0);};
$("progress").oninput=e=>{if(audio.duration)audio.currentTime=audio.duration*Number(e.target.value)/100;};audio.onended=()=>$("next-btn").click();
function fmt(s){return Number.isFinite(s)?`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`:"0:00";}
$("google-login").onclick=async()=>{if(!auth){$("auth-note").textContent="Firebase is not configured yet. Follow the Firebase setup steps in README.md, then replace the config in script.js.";return;}try{await signInWithPopup(auth,new GoogleAuthProvider());}catch(e){$("auth-note").textContent="Sign-in failed: "+e.message;}};
$("signout").onclick=()=>auth&&signOut(auth);
if(auth)onAuthStateChanged(auth,user=>{if(user){$("user-name").textContent=user.displayName||"M-Music User";$("user-email").textContent=user.email||"";$("avatar").innerHTML=user.photoURL?`<img src="${user.photoURL}" alt="Profile">`:(user.displayName||"M").slice(0,1);$("google-login").classList.add("hidden");$("signout").classList.remove("hidden");$("auth-note").textContent="You are signed in with Google.";}else{$("user-name").textContent="Welcome to M-Music";$("user-email").textContent="Sign in to personalise your music experience.";$("avatar").textContent="M";$("google-login").classList.remove("hidden");$("signout").classList.add("hidden");}});
renderTracks("track-list",tracks);
