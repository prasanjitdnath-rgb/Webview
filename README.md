# WebView Media Shell (Clean-Room Clone)

A clean-room React Native (TypeScript) implementation replicating the architecture and UI controls observed in `apks.apk` (`app.netmirror.nmv2` v3.1), without copying proprietary domains, branding assets, or backend endpoints.

## Feature Mapping from APK Analysis

| Observed in `apks.apk` | Clone Implementation |
| --- | --- |
| `SplashScreen` (`func[6099]`) | `src/components/SplashScreen.tsx` (animated fade/scale logo with `onFinish`) |
| `CustomIOSSlider` (`func[6070]`) | `src/components/CustomIOSSlider.tsx` (vertical `PanResponder` slider, `180deg` fill track) |
| Full-screen `RNCWebView` with cookies & custom UA | `src/App.tsx` (configurable via `src/config.ts`) |
| `hardwareBackPress` → `pressfromAPP()` | `src/App.tsx` `BackHandler` effect |
| `onMessage` (`rotate_landscape`, `rotate_portrait`, `downloadStart=`) | `src/App.tsx` `handleWebViewMessage` (safe browser `Linking.openURL` for `http(s)` links only) |
| NetInfo offline screen (`No Internet Connection` + `Retry`) | `src/components/OfflineView.tsx` |
| WebView error screen (`Something Went Wrong` + `Retry`) | `src/components/ErrorView.tsx` |
| Overlay toggles persisted in AsyncStorage key `toggles` | `src/components/ControlsModal.tsx` |
| Bottom floating toast (`spinner` / `done` / `error`) | `src/components/ToastBanner.tsx` |
| Brightness, volume, orientation lock, screen lock overlay | `src/App.tsx` (`DeviceBrightness`, `SystemSetting`, `Orientation`) |

## Differences from Original APK

- `APP_CONFIG.defaultUrl` defaults to `https://example.com` instead of the original app's external domain.
- No proprietary `/check.php` token endpoint (`L2NoZWNrLnBocA==`) or original logo assets are included.
- `android:usesCleartextTraffic` is set to `false` by default in `android-template/AndroidManifest.xml`.

## Build APK via GitHub Actions

This repository includes `.github/workflows/build-apk.yml` so GitHub can compile the Android APK for you without installing Android Studio locally:

1. Create a new GitHub repository and push the contents of this folder to `main` (make sure hidden folders `.github/` and `.gitignore` are included).
2. Open your repository's **Actions** tab.
3. The **Build Android APK** workflow runs automatically on push (or trigger it manually with **Run workflow** and choose `debug` or `release`).
4. When the run finishes, download the compiled `.apk` from the **Artifacts** section (`mediashell-debug-apk`).

## Local Setup

1. Initialize a React Native 0.79 Android project matching `app.json` (`WebViewMediaShell`) and copy `android/`, `babel.config.js`, and `metro.config.js` into this folder.
2. Install packages: `npm install --legacy-peer-deps`.
3. Apply Android manifest, FileProvider paths, vector-icon fonts, and AGP 8 compatibility patches: `npm run prepare:android`.
4. Update `src/config.ts` (`defaultUrl`, `userAgentSuffix`, `appName`) for your authorized web app.
5. Run on Android: `npm run android`.
