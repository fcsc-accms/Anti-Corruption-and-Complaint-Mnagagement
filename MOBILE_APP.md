# FCSC ACCMS Mobile App

The system is wrapped as a native mobile app using [Capacitor](https://capacitorjs.com/). The app loads the live web app (`https://frontend-production-eb1ad00e.up.railway.app`) inside a native WebView, so all features — login, complaints, feedback, and **QR code generate/scan** — work exactly as on the web. Web updates deploy automatically; no app rebuild is needed for frontend changes.

## Project structure

- `capacitor.config.ts` — app ID `gov.fcsc.accms`, server URL, platform settings
- `android/` — native Android project (Gradle)
- `ios/` — native iOS project (Xcode)

## QR code scanning

QR scanning uses `html5-qrcode` (camera via `getUserMedia`). Camera permission is declared in:

- Android: `android/app/src/main/AndroidManifest.xml` (`CAMERA` permission)
- iOS: `ios/App/App/Info.plist` (`NSCameraUsageDescription`)

## Build Android APK

1. Install **Android Studio** (includes Android SDK + JDK 17).
2. Open a terminal in the project root and run:

   ```
   npm run cap:open:android
   ```

3. In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. APK output: `android/app/build/outputs/apk/debug/app-debug.apk`

For a release APK/AAB, configure signing in Android Studio (**Build → Generate Signed Bundle/APK**).

## Build iOS app

Requires **macOS + Xcode**:

```
npm run cap:sync:ios
npm run cap:open:ios
```

Then build/archive from Xcode. iOS cannot be built on Windows.

## Useful commands

| Command | Purpose |
|---|---|
| `npm run cap:sync` | Copy web assets + update native plugins (both platforms) |
| `npm run cap:open:android` | Open Android project in Android Studio |
| `npm run cap:run:android` | Build and run on a connected device/emulator |
| `npm run cap:sync:ios` | Sync iOS project (run on macOS) |
| `npm run cap:open:ios` | Open iOS project in Xcode (macOS only) |

## Changing the app name / icon

- App name: `appName` in `capacitor.config.ts` and `android/app/src/main/res/values/strings.xml`
- Icon/splash: replace images in `android/app/src/main/res/` and `ios/App/App/Assets.xcassets/`, then run `npx @capacitor/assets generate`
