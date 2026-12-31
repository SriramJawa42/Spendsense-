# SpendSense 11.1 • Local records with Google sign-in

## Before upgrading

Back up each profile from Settings on the original device and browser. Google verifies your identity only; transactions, tasks, budgets, accounts, receipts and Split groups are stored on this device. Firestore and live group sync are not used. The same Google account on another device opens a separate local record store. Use manual backup and restore to move records. Previously shared groups keep their last locally saved snapshot; records that exist only online cannot be retrieved by this edition. Existing cloud copies are not deleted. Local storage is not encrypted by the app.

## Finding tools

Use More → Find a tool or Ctrl+K. Search for loan, split or a feature name. The sparkle icon opens the advisor on mobile. Select the profile initial for Settings.

- Split shows your balances across groups. Review each share, then save the expense. Mark paid records a payment in the ledger. It does not send money.
- Loan & EMI lets you change units, compare a second plan, and export monthly payments. Comparisons clear when leaving the page. The planner does not automatically create expenses.
- Records can search all months. Accounts shows projected balances before a transfer. Tasks supports filters and undo.

## Windows localhost

Stop the previous local server with Ctrl+C. Extract into a new folder and launch start-local.bat with Node 22 installed. The local script forces the included Firebase configuration even when old VITE_FIREBASE variables are set. Use http://localhost:5173 in a normal browser window. Press Ctrl+Shift+R to reload if necessary. Keep browser storage intact. Local records are tied to the original browser, protocol, hostname and port. A different address will have separate records. On other systems run npm ci then npm run local.

This source upgrade preserves v9.5 local storage keys. Back up each profile before upgrading. Use the same browser origin or Android signing key and app ID to keep existing local records.

## First sign-in

1. Select Continue with Google and choose a verified account. No phone number or SMS billing is required for this flow. Gmail inbox import is disabled in this local edition.
2. A previously linked Google account reopens its local profile. For an older username profile, choose the link option after Google verification and enter the previous credentials. A separate profile does not import previous records.
3. If you already used mobile OTP without linking Google, use your existing password, fingerprint or mobile recovery first. Then link Google in Settings before creating a separate Google profile. Only legacy phone recovery uses SMS and may require billing.
4. In Settings → Account & password, add an optional contact number or set a password. Contact numbers are unverified and cannot unlock records. Use your Google sign-in email or previously verified mobile with your password. Fingerprint and app PIN are optional under Security. A PIN unlocks an existing session.
5. The first local profile is the device administrator. Local access controls do not encrypt the device storage.

## Web setup

The registered web settings for spendsense-bb10a are included in src/auth/firebase-web.json. Firebase’s public project endpoint confirmed spendsense-przg.vercel.app as an authorized domain. Leave all four VITE_FIREBASE values unset to use these defaults. If overriding them, provide all four. Never include a private service account key.

Use Node 22, npm ci and npm run dev. Build with npm run build. Deploy the project folder with its api directory to the existing Vercel project. In Firebase Authentication → Sign-in method, enable Google, select the support email, and save. Authorize the exact hostname in Firebase Authentication → Settings → Authorized domains (localhost or your actual deployment hostname; do not include the scheme or port). Allow pop-ups on the app domain. Sign in, sign out and choose the same account again to verify the profile reopens. Never share a Google password or sign-in code.

## Android setup

Register app.spendsense.mobile in the same Firebase project, add signing SHA-1 and SHA-256 fingerprints and download the updated google-services.json with Google enabled. For local builds put it at project root before npm run android:prepare. For GitHub Actions set the FIREBASE_ANDROID_JSON secret to its complete JSON text. Use a private repository. The supplied debug signing key is for development only. Use a dedicated release key for production. 

## Private AI

See ADVISOR.md. AI calculations, local record analysis, chat history and OCR are local. Cloud AI and Gmail inbox import are disabled. Use AI settings to prepare a compatible installed on-device language model for broader general questions. No cloud fallback. Google sign-in still requires an internet connection; manual export and sharing remain user-controlled.

Run npm test, npm run verify-frozen and npm run build. Test live Google sign-in on your own configured domain before release. The Android package uses the bundled deterministic assistant, not Chrome's desktop model.
