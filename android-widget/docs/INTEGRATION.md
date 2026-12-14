# Integration and QA

- **Existing site:** screenshot-match-main.vercel.app, unchanged.
- **New native Android package:** com.jamiaawqaat.widget. A standalone widget companion application. No WebView rewrite of the existing app.
- **Source:** this android-widget/ directory, with Gradle application module.
- **API:** HTTPS api.aladhan.com, per-date coordinates and selected method/Asr school. Same provider used by website, but user settings are independent.
- **Timezone:** Asia/Kolkata (IST). Sunrise excluded from five prayers. After Isha, tomorrow's Fajr is used.
- **Error handling:** no invented timing values; unavailable state when the API cannot supply valid times; successful dates are cached in private local preferences.
- **Refresh:** 30-minute Android Widget update interval + best-effort alarm around prayer boundary + manual refresh on full widget. Battery restrictions mean exact boundary timing is not guaranteed.
- **Privacy:** Coordinates transmitted to external prayer-time provider only when fetching prayer times. No analytics, login, or user account storage in this module.

## Build and test
- JDK 17, Android SDK 35, Gradle 8.9 and Android Gradle Plugin 8.7.3.
- Build: gradle --no-daemon :app:assembleDebug from android-widget/
- GitHub Actions workflow: android-widget-apk.yml, uploads debug APK as a build artifact.
- Test widget pin on a phone, alternative launcher manual picker, GPS permission denied, bad coordinates, fallback HQ label, network failures, Fajr tomorrow, Dhuhr→Asr transition, time formatting, timezone, all 14 Kerala districts with coordinate overrides, Android reboot, Doze/battery modes and dark/light launchers.

## Not yet included
- Signed/public production APK, Play Store release, iPhone WidgetKit target, or website preference synchronization.
- This cannot add widgets to an existing Chrome WebAPK/PWA installation; OS widget registration belongs to the native Android APK.
