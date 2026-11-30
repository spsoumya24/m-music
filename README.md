# M-Music Starter v2

Responsive music-streaming front-end with Home, Search, Library, Profile, bottom navigation, back navigation, a player UI, likes, and a Google sign-in integration scaffold.

## Upload/update on GitHub
Replace the existing `index.html`, `style.css`, and `script.js` in your repository with these versions. Keep the repository root structure.

## Enable Google sign-in (Firebase)
1. Open https://console.firebase.google.com/ and create a project.
2. Add a Web App to the project and copy its Firebase config.
3. In Firebase Authentication → Sign-in method, enable Google.
4. In Authentication → Settings → Authorized domains, add `spsoumya24.github.io`.
5. Replace the placeholder values in `firebaseConfig` at the top of `script.js`.
6. Commit the updated files to GitHub. Google login will then work.

Until Firebase is configured, the Google button displays setup guidance; it does not pretend to sign users in.

## Music
The four listed tracks are demo placeholders and contain no audio. To play music, add audio files you own or are licensed to stream, then set each track's `src` in `script.js`, for example `audio/song-one.mp3`. Create an `audio` folder in the repository and upload those permitted files. Do not upload commercial copyrighted songs without permission.

This is a front-end starter, not a full streaming service backend. Secure user uploads, catalogue licensing, and production streaming infrastructure are later stages.
