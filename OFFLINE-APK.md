# SpendSense 12.0.2 — Android offline-first build

## What changed
- Android only: select **Continue offline**, create a username and password, and access your own device-only profile without any internet connection or previous Google login.
- Local sign-in uses the existing salted PBKDF2 password hashing and failed-attempt lockout. Profiles remain separate. A local profile does not claim a verified Google or phone identity.
- Web assets, Inter fonts and the English OCR engine / data are packaged locally. No hosted website is used to load the Android UI. Existing financial calculations, expense records and other local modules are unchanged.
- Google/phone sign-in is optional at build time. GitHub Actions defaults to an offline build without the native Firebase plugin. To enable Google/phone sign-in as well, configure the Firebase Android JSON in GitHub Actions Secrets, then manually run the workflow with enable_firebase=true. Google/phone verification requires internet.
- Shared device-to-device updates require an online sync service; the current local-only version does not automatically sync group records between phones.

## Build the APK on GitHub (recommended)
1. Extract this ZIP and upload the **contents** of the SpendSense folder to your existing repository root (the workflow also recognizes one nested SpendSense folder). Preserve the .github/workflows directory.
2. In GitHub, open Actions, then **Build Android APK** and **Run workflow** on main. Leave enable_firebase off for a standalone offline APK.
3. Wait for every step to turn green. Open the successful run and download the artifact called **SpendSense-Offline-APK**. It is a ZIP; extract **SpendSense-Offline.apk** from it.
4. Send the APK to your Android phone, open it, and allow installation from your file manager when Android asks. Back up any old SpendSense records before upgrading. The build uses the existing debug signing key from the source if present; Android may refuse an upgrade if an older APK used a different key.
5. Enable airplane mode before the first launch, choose Continue offline, create a password-protected profile, add a sample expense, and close/reopen the app. Sign in with the same username/password; verify the sample record persisted.

## Build locally with Android Studio
Install Node 22, JDK 17, Android SDK 34 and build-tools 34.0.0; make Android SDK available to Gradle. In the project root:
    npm ci
    node scripts/configure-android.mjs
    npm run build
    npx cap add android
    node scripts/android-prepare.mjs
    npx @capacitor/assets generate --android
    npx cap sync android
    cd android
    gradlew.bat assembleDebug
On Windows the APK should appear at android/app/build/outputs/apk/debug/app-debug.apk. If an android folder already exists, skip cap add and instead run cap sync. Initial build requires internet to download dependencies. Device use after installation does not require internet for local features.

## Verification in this session
- Production Vite bundle passed.
- Existing app test suite passed.
- Offline authentication React-level integration test passed with native platform detection simulated and network disabled.
- Android project generation, plugin sync, and icon generation passed.
- Native Gradle build was blocked by inaccessible Maven dependencies in this environment. No APK has been compiled, signed, or phone-tested yet.
- The workflow has been prepared but not pushed to the live GitHub repository.
- This is a debug/testing package, not a Play Store release. Back up records before changing installations; uninstalling wipes local records.
