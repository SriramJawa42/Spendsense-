# SpendSense v11 — free-first setup

This release targets personal, non-commercial usage in small private groups. It is not an unlimited or guaranteed free hosting arrangement. Provider plans and limits can change. No Google Drive is required.

## What works without accounts or paid services
Use/create a local account. Personal records, budgeting, calculators, local AI tools, duplicate review, local receipt OCR (bundled English; additional language packs may need internet), and device-supported voice features remain available without any cloud AI key. Local-only accounts cannot automatically share groups across phones. Existing records remain local.

## Set up free verified Google login + shared Split

1. In Vercel import the GitHub repository, framework Vite, root ./, build npm run build, output dist, Node.js 22. Choose Hobby only for personal/non-commercial use. Use a publicly reachable permanent production HTTPS domain (not a protected preview); keep preview protection on.
2. In Firebase create a project and register a **Web app**. Enable Authentication > Google only, enter support email, and add the Vercel production domain to Authentication > Settings > Authorized domains.
3. Disable the Firebase Phone provider to prevent SMS charges — the app-side flag alone does not stop direct use of Firebase Phone auth. Phone-only existing members need a coordinated migration or must retain access with their previously configured paid phone sign-in; do not delete accounts or assume Google and phone accounts automatically merge. Back up first.
4. In Upstash create a persistent Redis database on the free plan. Keep an eye on usage and do not add a payment method if you want no paid upgrades. Avoid any temporary database which expires.
5. In Vercel project Settings > Environment Variables add the following to Production, from your own accounts:

| Name | Value |
| --- | --- |
| VITE_FIREBASE_API_KEY | Firebase Web app apiKey |
| VITE_FIREBASE_AUTH_DOMAIN | Firebase Web app authDomain |
| VITE_FIREBASE_PROJECT_ID | Firebase Web app projectId |
| VITE_FIREBASE_APP_ID | Firebase Web app appId |
| FIREBASE_SERVICE_ACCOUNT_JSON | Full Firebase Admin authentication service account JSON, secret |
| UPSTASH_REDIS_REST_URL | Your persistent database REST URL |
| UPSTASH_REDIS_REST_TOKEN | Read/write REST token, secret |
| REQUIRE_CLOUD_AUTH | 1 |
| VITE_ENABLE_PHONE_AUTH | 0 |
| ENABLE_CLOUD_AI | 0 |

Don't set ANTHROPIC_API_KEY for free-only operation. Keep private service account JSON and database token in the Vercel server environment only; the four VITE Firebase values are public client config. Never commit service-account JSON, tokens or keys to GitHub. No Firebase Cloud Firestore database is needed.
6. Redeploy the production branch. On the phone enter the full permanent URL (without /api) and Continue with Google. Existing users should sign into their old local profile first, then Profile > Link verified identity, to retain records; do not create a new profile unintentionally.
7. Split > Group info > Enable live sync. Generate an individual code for each member. They use the same domain and verified Google login and join the group. Updates appear on the next automatic refresh (15 seconds with Split open, 60 seconds on other pages when the app is visible), manual Refresh, and return to the foreground. Repeated failures back off up to five minutes. Multiple groups and multiple devices consume additional requests; no background updates when the app is closed. Quota exhaustion may pause sync; local personal records remain usable. Test two phones first.
8. For preconfigured APKs, set GitHub repository variable VITE_SPLIT_SERVER_URL to the production URL and run Build Android APK. You can enter it manually instead.

## Optional paid features (off by default)
- SMS OTP: turn on Firebase Phone authentication, configure billing and region limits, and set VITE_ENABLE_PHONE_AUTH=1 on Vercel, then redeploy. SMS is not needed to use Google login. Phone and Google identities may be separate.
- Cloud AI: set ENABLE_CLOUD_AI=1 and ANTHROPIC_API_KEY on the server; set a provider spend limit and optionally ADVISOR_ACCESS_CODE. Haiku is the default in v11; change ADVISOR_MODEL / SCAN_MODEL if you want a more capable paid model. Client: AI gear > Enable optional cloud AI and Test connection. Scan > AI reading is independently opt-in. Old scan preferences require consent again. Both switches send requests only with explicit opt-in. Opt in only if you accept costs and data transfer. API rate limits are not a provider billing cap.

## Before installation
Export encrypted backups. Keep the same package ID and signing certificate. A differently signed debug APK cannot update an existing app in place. Preserve the original APK and backups before considering a clean install. Build with the private original key (ANDROID_DEBUG_KEYSTORE_BASE64 Actions secret) when available; never commit signing material. Existing shared group data stays server-side; use Restore my groups with the same verified identity.

## Cost references
- Vercel: https://vercel.com/pricing and https://vercel.com/legal/terms
- Firebase: https://firebase.google.com/pricing
- Upstash: https://upstash.com/pricing/redis
- Claude: https://platform.claude.com/docs/en/about-claude/pricing
- Public repo standard GitHub Actions: https://docs.github.com/en/actions/concepts/billing-and-usage

Live hosting and identity/storage credentials must be configured in the owner's accounts, and real-device end-to-end testing must be completed. No credentials are bundled in this source.
