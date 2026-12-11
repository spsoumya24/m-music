# M-Player — Android starter project

A native Android media-player starter inspired by the *background playback* idea in BgTuber. It is an independent implementation and does not copy BgTuber's code, branding, or artwork.

## Included in this first version

- Pick a local audio file or video file using Android's document picker.
- Continue audio playback when the app is in the background or the screen is locked.
- Android media notification / lock-screen controls through Media3 `MediaSessionService`.
- Picture-in-Picture button for supported video playback (Android 8.0+).
- Play a direct, user-authorized HTTP(S) MP4 or HLS (`.m3u8`) stream URL.
- No login, ads SDK, tracking SDK, analytics, or AI API key is included.

## Important content-service limitation

This starter is **not** a YouTube background-playback client, ad blocker, video downloader, or audio extractor. YouTube's official API policies prohibit background playback through API clients and prohibit blocking or altering YouTube ads/player behavior. Use the official YouTube experience for YouTube content. The direct-stream field is intended for media you own, host, or are licensed/authorized to play.

## Build with Android Studio

1. Install a recent Android Studio version and Android SDK Platform 36.
2. Open this `MPlayer-Android` folder in Android Studio. The included `gradlew` / `gradlew.bat` bootstrap downloads Gradle 8.13 the first time it is used (internet required).
3. Use JDK 17 when prompted. Allow Gradle sync to download AndroidX Media3 dependencies.
4. Connect an Android phone (Android 6.0 / API 23 or later) with USB debugging enabled, or start an emulator.
5. Select **Run > Run 'app'** to install the debug build.
6. To create a debug APK, choose **Build > Build Bundle(s) / APK(s) > Build APK(s)**. Android Studio will show the APK location, normally `app/build/outputs/apk/debug/app-debug.apk`.

## Versions

- Android Gradle Plugin: 8.13.2
- Gradle: 8.13
- Kotlin: 2.2.10
- Android compile / target SDK: 36
- Minimum Android: 6.0 (API 23)
- AndroidX Media3: 1.11.1 (stable)

## Notes

- The project uses Android's Storage Access Framework, so it does not request broad storage access just to play a file the user selects.
- Some web hosts require authentication, cookies, request headers, or signed URLs. This first version supports ordinary direct media URLs and does not implement provider-specific login flows.
- Device manufacturers may apply their own battery-management rules. For reliable background playback, allow the app to run in the background if the phone asks.
- App display name and package ID can be changed before publishing. The current name **M-Player** is a placeholder.

## OpenAI Platform

OpenAI Platform is not required for ordinary media playback. Add an OpenAI API key only if a future version genuinely needs an AI feature (for example, voice-based library search). Never put an API key directly in a public Android APK; client apps cannot keep embedded keys secret.

## License

MIT License — see `LICENSE`.
