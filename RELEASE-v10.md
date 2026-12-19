# SpendSense v10.0

## New
- Teal wallet/analytics mark, cleaner dark/light visual foundation, desktop side menu, mobile Home / Records / Scan / Split / AI navigation, profile entry and visible Add button. Existing modules remain available via the menu and Financial Hub.
- Profile with verified identity, sign-out, security link and preferred voice language.
- Google and international phone OTP sign-in through Firebase Authentication, verified server sessions, Android hosted-browser handoff and existing-local-profile linking. See AUTH_SETUP.md.
- Shared split groups: creator-controlled access, invite status, group restoration on a second device for a verified UID, member/category/type/date/text filters, sort, monthly and category/member trends, current balances and settlement history. Foreground polling while connected (about five seconds on Split; 30 seconds elsewhere), not a push notification or offline multiwriter system.
- Pro receipt scanning: higher-resolution local input, two OCR preprocessing passes, configurable AI extraction, explicit duplicate and low-confidence review, date/category/amount checks and safeguards against double save. Existing batch, rotation, receipt download, storage and export preserved.
- AI understands app records, finance and math through the previous v9.5 tools; adds local duplicate review and transaction search/update through the existing editor. Candidate duplicates are never removed automatically. Recurring and receipt-linked records are protected from duplicate bulk deletion; edit them individually. Indian-digit normalization and a handful of common multilingual expense words work locally; cloud assistant receives the selected response language when configured. Other local tools still use English intent rules.
- English (India) and all 22 scheduled Indian language selections for speech recognition and synthesis. Actual speech availability and accuracy depend on device or browser engines, voice packs and network; this is not a guarantee every language is supported by every phone, and UI translation is not included.
- New-password strength, hash migration, session expiry, PIN throttling, verified group access/revocation, encrypted manual backup, security headers and setup documentation. See SECURITY.md for remaining deployment and certification requirements.

## Install / migration
Run npm ci, npm test, npm run build. For Android follow ANDROID.md and AUTH_SETUP.md; build signed production APK/AAB with your own signing key. The archive is source code, not a published application or APK. Existing local data keys and schema remain compatible. Back up first. Live cloud account login, cloud group sync and cloud AI require the server configuration. For a shared group, sign in and join on each device, or restore using the same verified identity.

No Google Drive integration is included. Gmail import, where independently configured, is unchanged; verified Gmail/Google login uses Firebase and does not grant Gmail inbox access.
