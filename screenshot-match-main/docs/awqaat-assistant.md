# JAMIA AWQAAT Assistant — Setup and maintenance

Added to the EXISTING JAMIA AWQAAT TanStack Start app. The "Ask AWQAAT" button opens a midnight-teal chat over the current app; it does not modify prayer-time calculations or existing navigation.

## Immediately available: smart app help
- Malayalam, English and Arabic (with common Manglish recognition).
- Guided answers: GPS/location selector, prayer-time methods, Shafi'i/Hanafi Asr, Qibla compass, two Azan recordings, Reminders and Push Notifications, Install/PWA, Android Widget test APK, Settings, Hijri date, Stopwatch and privacy.
- Prayer times and countdown are shown only from the loaded app context. If absent, the assistant says times are unavailable.
- No API key, account or fees required for end users.
- No chat history is intentionally saved by the assistant to localStorage or a database. Closing/reloading the page resets it.
- In-page "Open this section" navigation for supported topics.
- Unknown and unrelated questions receive a transparent fallback.

## Optional generative AI
The code includes a server-side TanStack Start endpoint at /api/assistant.
- GET reports whether a server-side provider key is configured, without revealing it.
- POST uses Google Gemini generateContent, by default the gemini-3.5-flash-lite model.
- To enable, set the private server-side environment variable AWQAAT_GEMINI_API_KEY on the EXISTING deployment of JAMIA AWQAAT.
- Optional server env AWQAAT_GEMINI_MODEL overrides the model ID.
- Redeploy the same project after setting the variable. Do not create a new URL or app.
- Never set the provider API key in a VITE_ variable or frontend source.
- When enabled, all visitors use the server-side integration; nobody has to enter a personal key.
- Gemini availability, free-tier eligibility, quotas and potential billing depend on the project/plan. API credentials are NOT configured by this code; owner approval and monitoring are required before enabling.
- If the provider fails, the chat switches to the verified local app guide and labels the response "App guide" instead of pretending an AI answered.

## Safeguards and limitations
- Same-origin JSON-only requests, restricted input size, timeout, limited conversation history and basic in-memory IP throttling are implemented.
- The in-memory throttle is per serverless instance, not a hard global quota. For public paid API usage add persistent Redis rate limiting and spending quotas before activation.
- AI provider requests include questions, prior recent messages, and basic displayed prayer times/location label. Never include secrets or identifying personal information.
- No feature-changing actions are carried out by the assistant. It is a guide, not an administrative tool.
- The assistant explains app behavior, not religious fatwas, and warns that mosque timetables may differ.
- Native Home Screen Widgets still need an Android companion APK; website PWA install does not auto-install native widgets.

## Validation
From screenshot-match-main run:

    bun install --frozen-lockfile
    bun run test
    bun run build

Test open/close, Qibla/GPS navigation, clock location updates, Arabic/Malayalam, 360px mobile viewport and offline local help. Optionally test Gemini only after owner provisioned a server-only key.
