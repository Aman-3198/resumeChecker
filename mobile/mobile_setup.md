# CareerLaunch Mobile — Setup Guide

## Prerequisites

- Flutter SDK 3.24+ (`flutter --version`)
- Android Studio with Android SDK 35
- Xcode 15+ (macOS only, for iOS)
- A Firebase project with **Android** and **iOS** apps registered

## 1. Firebase setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a project (or use an existing one)
3. Add an **Android** app — package name: `dev.careerlaunch.app`
4. Download `google-services.json` → place at `mobile/android/app/google-services.json`
5. Add an **iOS** app — bundle ID: `dev.careerlaunch.app`
6. Download `GoogleService-Info.plist` → place at `mobile/ios/Runner/GoogleService-Info.plist`
7. Enable **Cloud Messaging** in Firebase console

## 2. Server credentials

Add your Firebase credentials to `server/.env`:

```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

The private key is in the service account JSON downloaded from Firebase Console → Project Settings → Service Accounts → Generate new private key.

## 3. API URL

The default API base URL for Android emulator is `http://10.0.2.2:5000/api`.

For a real device or different host, set it at build time:

```bash
flutter run --dart-define=API_BASE_URL=http://192.168.1.100:5000/api
```

## 4. Install dependencies

```bash
cd mobile
flutter pub get
```

## 5. Run

```bash
# Android emulator
flutter run

# Release APK
flutter build apk --release

# iOS simulator (macOS only)
flutter run -d iPhone

# iOS IPA
flutter build ipa --release
```

## 6. Permissions

The app requests:
- **INTERNET** — API calls
- **RECORD_AUDIO** — voice interview mode
- **POST_NOTIFICATIONS** — Android 13+ push permission
- **Microphone** — iOS voice interview (add to Info.plist: `NSMicrophoneUsageDescription`)

## Project structure

```
mobile/
  lib/
    main.dart                     App entry, auth gate, bottom nav shell
    core/
      api/   api_client.dart      Dio client with JWT interceptor
      models/                     Dart data models (UserModel, JobModel, etc.)
      services/                   AuthService, JobService, InterviewService,
                                  ApplicationService, NotificationService, ResumeService
    features/
      auth/        login_screen, register_screen
      dashboard/   dashboard_screen (score snapshot, quick actions)
      jobs/        job_board_screen (search, filter, save)
      tracker/     kanban_screen (tab-based Kanban with status moves)
      interview/   interview_screen (text + voice, per-answer eval, final report)
      notifications/ notifications_screen (FCM token, test push, received list)
    shared/
      theme/   app_theme.dart     Colors, text styles, component themes
      widgets/ cl_card, score_ring, status_badge, loading_overlay
  android/
    app/   build.gradle, AndroidManifest.xml, MainActivity.kt
  ios/
    Runner/   AppDelegate.swift
```

## Push notification flow

1. App gets an FCM token on first launch after login
2. Token is registered with the CareerLaunch API (`POST /api/notifications/register`)
3. When resume analysis completes and a job match score ≥ 70, the server calls FCM
4. Device receives a push notification: *"🎯 85% match — Frontend Developer at Zomato"*
5. Tap opens the app → Jobs tab

## Voice interview

- Uses `speech_to_text` for STT (browser mic permission required)
- Uses `flutter_tts` to speak questions aloud in voice mode
- Works offline for speech capture; answer evaluation requires API connection
