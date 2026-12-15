# M-Music Android — Version 1.1.0

Native Android music/video player in the existing `spsoumya24/m-music` repository. The Android project stays inside the `android/` folder, so the repository's existing website files at the root are left separate.

## Included in v1.1

- Redesigned dark/purple M-Music home screen and bottom navigation.
- Scan and list audio files stored on the phone (Android media permission is requested when the user scans).
- Search local tracks by title, artist, or album.
- Favorites saved locally on the device.
- A local `My Playlist` saved locally on the device.
- Five-band Android Equalizer when the device audio effects service supports it.
- Sleep timer: pause playback after 15, 30, 45, 60, or 90 minutes.
- Open individual audio and video files with Android's document picker.
- Play direct HTTP(S) MP4/HLS/audio URLs that the user owns or is authorized to play.
- Background playback, media notification/lock-screen controls, and Picture-in-Picture for video.

## Features that still need setup

### Google and email sign-in

The profile screen explains the setup requirement. Native Firebase sign-in is not enabled until the Android application is registered in the Firebase project and the matching `google-services.json` is added. Do not copy a web API key or service-account key into the Android source.

### Online music catalog and downloads

A real online catalog requires a music provider/API and distribution rights for its recordings. This version deliberately does not fabricate a catalog or download copyrighted music from third-party services. Direct streaming is limited to URLs the user is authorized to play.

### Cloud playlists and uploads

Favorites and `My Playlist` in v1.1 are stored on the current phone only. Cross-device sync and user uploads need a backend, authentication, storage rules, and a hosting/bandwidth plan.

## Build

- Android Studio with Android SDK Platform 36
- JDK 17
- Gradle 8.13 (the included `gradlew` bootstrap downloads it on first use)

Open the `android/` folder in Android Studio, allow Gradle Sync, then select **Build > Build Bundle(s) / APK(s) > Build APK(s)**. Debug APK output:

`app/build/outputs/apk/debug/app-debug.apk`

GitHub Actions can also build the APK using the workflow at `.github/workflows/android-build.yml` in the repository root.

## Technical details

- Application ID: `com.maitihub.mmusic`
- Version: `1.1.0` (versionCode 2)
- Minimum Android: 6.0 / API 23
- Compile/Target SDK: 36
- Android Gradle Plugin: 8.13.2
- Kotlin: 2.2.10
- AndroidX Media3: 1.11.1

## License

MIT — see `LICENSE`.
