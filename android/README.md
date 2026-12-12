# M-Music Android (Starter)

This is the native Android starter module for the existing `spsoumya24/m-music` repository. It is placed in the `android/` folder so the existing GitHub Pages website at the repository root remains separate and intact.

## Current starter features

- Select local audio and video files using Android's document picker.
- Background audio playback using AndroidX Media3 `MediaSessionService`.
- Media notification and lock-screen playback controls.
- Picture-in-Picture for supported video playback on Android 8.0+.
- Play direct HTTP(S) media streams, including MP4 and HLS URLs.

## Important scope note

This is a small native media-player starter, not yet the complete M-Music streaming product. Online catalog/search, user accounts, Google sign-in, user uploads, cloud storage, playlists synced across devices, and a licensed music catalog/backend still need to be implemented. It does not extract YouTube audio, bypass ads, or provide unauthorized background playback. Use only audio/video you own or are authorized to play.

## Build

1. Install Android Studio, Android SDK Platform 36, and JDK 17.
2. Open this `android/` folder as a project in Android Studio.
3. Allow Gradle to download the Android Gradle Plugin and AndroidX Media3 dependencies.
4. Run the `app` configuration on an Android device (Android 6.0/API 23 or later) or emulator.
5. To create a debug APK, select **Build > Build Bundle(s) / APK(s) > Build APK(s)**. The output is normally `app/build/outputs/apk/debug/app-debug.apk`.

## Project details

- Display name: M-Music
- Application ID: `com.maitihub.mmusic`
- Kotlin and Java target: 17
- Compile / target SDK: 36
- Minimum SDK: 23
- Android Gradle Plugin: 8.13.2
- Gradle: 8.13
- AndroidX Media3: 1.11.1

The `gradlew` script bootstraps Gradle 8.13 if a wrapper distribution is not already cached.

## OpenAI API

An OpenAI API key is not required for normal playback. Never embed a private API key in a public Android app.

## License

MIT — see `LICENSE`.
