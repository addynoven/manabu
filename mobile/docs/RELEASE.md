# Android release flow (Mac)

Never run release builds on the production PC. Build on the Mac.

## One-time: upload key
```sh
keytool -genkeypair -v -storetype PKCS12 -keystore ~/keys/manabu-upload.jks \
  -alias manabu-upload -keyalg RSA -keysize 2048 -validity 10000
```
Keep the `.jks` and passwords in a password manager. Never commit them (`*.jks` is gitignored).

## Local signed APK (GitHub Releases)
```sh
cd mobile
bun install
export MANABU_UPLOAD_STORE_FILE=$HOME/keys/manabu-upload.jks
export MANABU_UPLOAD_STORE_PASSWORD=...   # from password manager
export MANABU_UPLOAD_KEY_ALIAS=manabu-upload
export MANABU_UPLOAD_KEY_PASSWORD=...
export EXPO_PUBLIC_SENTRY_DSN=...         # optional; crash reporting is off without it
cd android && ./gradlew assembleRelease
# -> android/app/build/outputs/apk/release/app-release.apk
```
Release tasks fail fast when `MANABU_UPLOAD_STORE_FILE` is unset (no debug-signed releases).
The same values may live in `~/.gradle/gradle.properties` instead of env vars.
Bump `versionCode` in `app.json` and `android/app/build.gradle` per release.

## EAS (store bundle / internal track)
```sh
cd mobile
bunx eas-cli build --platform android --profile production   # .aab
bunx eas-cli submit --platform android --profile production  # needs a Play account
```
`preview` produces an installable APK. Set `EXPO_PUBLIC_SENTRY_DSN` and `EXPO_PUBLIC_API_BASE_URL` as EAS env vars, never in git.

## Verify
`adb install -r app-release.apk`, then check: notifications permission prompt, `adb shell am start -a android.intent.action.VIEW -d "manabu://invite/abc"` opens the friends screen.

## Play Data Safety (draft)
Collected: email, display name, Google ID (account); learning progress (app activity); crash logs (if Sentry DSN set). No location, no ads, no data sold. Encrypted in transit. Users can delete the account in-app (Settings > Delete account) or via the privacy policy page.
