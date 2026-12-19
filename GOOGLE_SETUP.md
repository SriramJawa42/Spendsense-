# Gmail import: one-time setup (about 10 minutes, free)

The app signs in with Google directly. You need your own "OAuth client ID" so Google knows this app is yours.

1. Open https://console.cloud.google.com and create a project (any name, for example SpendSense).
2. **APIs & Services, Library**: enable **Gmail API**.
3. **APIs & Services, OAuth consent screen**: choose External, fill in the app name and your email.
   Under **Audience / Test users**, add your own Gmail address (and anyone else who will use the app).
4. **APIs & Services, Credentials, Create credentials, OAuth client ID**:
   - Application type: **Android**
   - Package name: `app.spendsense.mobile`
   - SHA-1 certificate fingerprint: use the fingerprint of the APK signing certificate. Obtain this from your private signing keystore.
   - Open **Advanced settings** and turn on **Enable custom URI scheme**.
5. Copy the Client ID (ends in `.apps.googleusercontent.com`) into `google.config.json`:
   ```
   { "clientId": "1234567890-abcdefg.apps.googleusercontent.com" }
   ```
6. Push to GitHub (`publish-to-github.bat`), run **Build Android APK**, install the new APK.
7. In the app, sign in, then open **Settings > Integrations > Gmail import** and choose **Connect Google**.

## Good to know
- While the Google project is in "Testing" mode, Google signs you out every 7 days. Tap Connect again. Making it permanent needs Google's app verification, because reading Gmail is a restricted permission.
- Gmail access is read-only.
- Keep your signing key private. Configure the Actions secret as described in ANDROID.md. If the signing certificate changes, update your OAuth client.
- Imported emails are drafts you confirm first. Bank alerts are preselected; other receipts are unticked because the amount may be wrong.

## Sign in with Google (no extra setup)
It uses the same client ID and Google project as above.
- **Continue with Google** on the sign-in screen opens your Google account and signs you into the matching SpendSense account. The first time, it creates one. To use Google with an account you already have, sign in normally and go to Settings > Security > Google sign-in > Link.

## Split groups and WhatsApp
Split works without a Google account. Open Group info to link WhatsApp or enable live sync using the separate shared server (SHARED_GROUPS.md).
- **Link your WhatsApp group (optional):** in WhatsApp open the group, tap its name, then **Invite via link > Copy link**. In Split, open the group and paste it under **WhatsApp group**. The **Open group chat** button then takes you straight to that chat.
- **Send to the group:** **Send balances** (and the **WhatsApp** button next to Share) opens WhatsApp with the balances written out. Pick your group chat and tap Send. After you add an expense or record a payment, a **Tell the group** button appears for a few seconds.
- **Remind someone:** each payment under Settle up has a **Remind** button. If you saved that person's WhatsApp number under **Members**, it opens their own chat; otherwise WhatsApp asks you to pick one.
- **Numbers:** a 10-digit number is taken as India (+91). For any other country, type the country code first, for example +44.
- WhatsApp does not let an app read or post in a group chat, so SpendSense only opens WhatsApp with the message ready, and nothing is sent until you tap Send. Local groups stay on one phone. Enable live sync in Split to keep friends’ shared groups in step automatically.
