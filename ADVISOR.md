# SpendSense Private AI · v12
The AI module never submits questions, spending summaries, receipts or outputs to an external inference service. Its exact tools are bundled and work after sign-in without an AI key or server. Legacy /api/advisor and /api/scan routes reject requests. The assistant cannot transfer real money or execute unconfirmed changes.

## Exact tools
- Scientific arithmetic, logs, functions, percentages, ratios, unit conversions, statistics, equations, matrix arithmetic, determinant, inverse, linear systems and polynomial calculus.
- Fixed-rate EMI, prepayments, loan comparison, SIP, FD/RD, IRR/NPV, ROI, CAGR, GST, labelled historical tax estimates, and other calculations. Provide assumptions; forecasts are not guarantees.
- Local spending, income, tasks, budgets, group balances, duplicate review and financial health. App help covers login, records, scan and Split. Drafts require user confirmation.
- Chat history is stored per local profile, up to 100 messages. Clear chat deletes it. Restored pending actions expire. It is not encrypted by the app.
- Pro receipt reading uses two local OCR passes. English pack is bundled. Other languages require installed traineddata packs in public/ocr/lang. No remote OCR fallback. Microphone and spoken answers are only enabled for installed local speech services; otherwise type and read.

## General questions
Chrome's optional built-in on-device LanguageModel can provide general explanations when the model is available. Open AI → settings → Prepare local model if shown. The browser downloads model files only during explicit setup; no user question is submitted during setup. Model inference starts only when availability is "available". Compatible devices only; no cloud fallback, live facts, external retrieval or guarantee of accurate answers. On browsers without the model (including Android WebView), deterministic tools and local guidance still work. The ZIP does not contain model weights. Google sign-in remains an internet identity verification exception. Gmail inbox import is disabled. Manual export/share and external links are explicit user actions.

Source: https://developer.chrome.com/docs/ai/prompt-api
