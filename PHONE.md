# Getting it on your phone

Three ways, easiest first. All of them run from **your own computer** — this
project's dev server lives in a throwaway cloud sandbox that your phone can't
reach.

---

## 1. Fastest — see it now (any phone, ~5 min)

Great for "just show me it working." Needs your computer running while you play.

1. Install **Expo Go** on your phone (App Store / Play Store).
2. On your computer:
   ```bash
   git clone https://github.com/martinstuartgray84-ship-it/Articulator.git
   cd Articulator
   git checkout claude/whitney-challenge-app-rr8quv
   npm install
   npm start
   ```
3. Same Wi-Fi on phone + computer. Scan the QR (iPhone: Camera app; Android:
   Expo Go → Scan). If it won't connect, run `npm start -- --tunnel`.

---

## 2. Real app icon — Android (tap-to-install, no computer afterwards)

Builds a normal Android app (`.apk`) you install once and open like any app.
Uses a **free** Expo account; the build runs on Expo's servers (~10–15 min).

```bash
npm install -g eas-cli
eas login                 # free account: https://expo.dev/signup
eas init                  # links the project (adds your projectId)
eas build --profile preview --platform android
```
When it finishes, EAS gives you a link/QR → open it on your phone → download and
install the APK. (Android may ask you to allow installing from this source.)

---

## 3. Real app icon — iPhone

Standalone iPhone installs need an **Apple Developer account** ($99/yr), then:
```bash
eas build --profile preview --platform ios
```
and install via TestFlight. If you don't want to pay, use **option 1** on
iPhone — Expo Go is the free route.

---

### Playing the real song
In the app: **Choose the audio → Load a song file**, pick a track you own, then
tap once when the drum drops to calibrate. Scoring then locks to that recording.
