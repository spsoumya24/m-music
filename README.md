# M-Music — Setup Guide

This is the updated M-Music starter website. It includes Home, Search, Library, Profile, bottom navigation, a music player, a premium colourful M-Music header, Google sign-in, email/password registration and sign-in, password reset, and sign-out.

## 1. Extract the ZIP
Extract the ZIP file. You will find `index.html`, `style.css`, `script.js`, and `README.md`.

## 2. Update GitHub
1. Open the `m-music` GitHub repository: https://github.com/spsoumya24/m-music
2. Replace the existing `index.html`, `style.css`, `script.js`, and `README.md` files.
3. Upload the updated files.
4. Select **Commit changes**.
5. Wait a few minutes for GitHub Pages to publish the update.

## 3. Check Firebase Authentication
In the Firebase project `m-music-2cab3`:
1. Open **Authentication → Sign-in method**.
2. Confirm that **Google** and **Email/Password** providers are enabled.
3. Keep Email/Password enabled. Email link (passwordless) sign-in is not required.

## 4. Add an Authorized Domain
1. Open **Authentication → Settings → Authorized domains**.
2. If `spsoumya24.github.io` is not listed, select Add domain and add it.
3. Save the change.

## 5. How Sign-in Works
- **Continue with Google:** Select a Google Account to sign in.
- **Create account:** Enter your name, email, and a password with at least 6 characters.
- **Sign in:** Existing users can sign in with their email and password.
- **Forgot password?:** Enter your email and select this option to receive a password reset link.
- **Sign out:** Sign out from the Profile page.
- After sign-in, the header displays the user's name and the Profile section displays the email or Google profile picture.

## 6. Add Your Own Music
1. Create a folder named `audio` in the repository.
2. Upload MP3 files that you created or are authorized to use.
3. In the `tracks` list in `script.js`, set the `src` value to the file path, for example `audio/my-song.mp3`.
4. Update the track's `title`, `artist`, and `symbol` as needed.

Do not upload or stream copyrighted commercial music without permission. Demo tracks have an empty `src` value and will not play actual audio.

## 7. File Descriptions
- `index.html` — Website structure, pages, and sign-in form.
- `style.css` — Theme colours, premium design, and mobile layout.
- `script.js` — Navigation, search, player, favourites, and Firebase Authentication.
- `README.md` — Setup instructions.

## 8. Security and Free-tier Notes
- The Firebase Web Config API key is designed for use in a web app. Still, configure Website Referrer Restrictions and the required API restrictions in Google Cloud Console. Never place a Service Account Private Key or Admin SDK secret in the website.
- Firebase pricing and usage limits apply to Google and Email/Password Authentication. Phone OTP has not been added because SMS delivery may incur charges.
- This update provides front-end authentication. Music uploads, user database/security rules, and a licensed music streaming server must be developed separately.


## 9. Background Playback (New)
- The web player now integrates the browser Media Session API where supported.
- While an authorized audio file is playing, supported browsers can show track information and Play/Pause/Next/Previous/seek controls in the notification shade or lock screen.
- Start playback with the on-page Play button first. Mobile browsers may require this user gesture.
- Background playback and lock-screen controls vary by browser, Android version, battery settings, and device manufacturer. This GitHub Pages version cannot guarantee uninterrupted playback on every phone.
- For a full native Android experience comparable to a dedicated music app, M-Music will need an Android app build using AndroidX Media3 `MediaSessionService`.
- YouTube links must use YouTube's official embedded player and remain subject to YouTube's playback, advertising, and background-playback rules. This update does not extract audio from YouTube.

## 10. Important: Add Real Audio Before Testing
The four built-in tracks are placeholders with empty audio paths. Background playback cannot be tested until you add an MP3 file that you own or are licensed to use, then set its `src` path in `script.js` as described in Section 6.


## 11. Added DJ Box Lover Track
- The player track list includes `Pani Me Chini Jaise Ghole Raja Ji`.
- Its audio path points to the uploaded file in `audio/`.
- Keep the track in the public repository only if you have permission for both the remix and any underlying composition/recording used in it.


## 12. Automatic Music Library
- A GitHub Actions workflow scans the `audio/` folder whenever MP3 files are added or updated.
- It generates `audio/tracks.json` automatically and commits the catalogue.
- The website fetches that catalogue and displays uploaded MP3 files without manually editing `script.js`.
- One-time setup: upload the included `.github/workflows/build-music-library.yml` file and replace the included `script.js`.
- In GitHub, open **Settings → Actions → General → Workflow permissions** and allow **Read and write permissions** if repository policy requires it.
- After setup, add permitted MP3 files inside `audio/`, commit the upload, then wait for the workflow and GitHub Pages deployment to finish.
- Only upload music you own or are licensed/authorized to distribute. Public GitHub repositories make uploaded audio publicly accessible.


## 13. Real 5-Band Audio Equalizer
- Added a Web Audio API equalizer with 60 Hz, 230 Hz, 910 Hz, 3.6 kHz, and 14 kHz bands.
- Includes Normal, Bass Boost, Pop, Rock, Classical, and Jazz presets plus manual band controls.
- The equalizer is applied to the HTML audio player, not to YouTube embedded playback.
- Web Audio starts after a user interaction and may not be supported by every browser/device.
- If audio files are served cross-origin, the host must provide suitable CORS headers; same-origin GitHub Pages audio files are the recommended setup.


## YouTube Music & Shorts Player

- Open Search and use **Search YouTube** to find a song or video on YouTube.
- Copy the YouTube video or Shorts URL, paste it into the URL field, and press **Play**.
- Standard videos use a 16:9 player; Shorts links use a vertical 9:16 player.
- Use **Full-Screen Shorts** or the YouTube player's own full-screen control.
- Playback is through YouTube's official embedded player. This update does not extract YouTube audio, remove ads, or guarantee background playback. Some videos may block embedding because of the uploader's settings.
- The YouTube player is separate from M-Music's local MP3 player and its equalizer.
