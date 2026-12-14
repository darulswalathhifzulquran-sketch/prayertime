# JAMIA AWQAAT — Android Home Screen Prayer Times Widgets

Native Android widget module for the existing JAMIA AWQAAT website:
https://screenshot-match-main.vercel.app/

This module is part of the EXISTING GitHub repository. It does not create a new site or replace any web features.

## Available Home Screen Widgets
- **Next Prayer (2×2):** Next prayer and scheduled time.
- **Full Prayer Times (4×2):** Fajr, Dhuhr, Asr, Maghrib, Isha, upcoming prayer and manual refresh.
- The widget uses the AlAdhan HTTPS timing API with the selected city coordinates, calculation method and Asr school.
- Midnight-blue / muted-teal visual style.
- A launcher pin action is provided; Android may require manual selection from Home Screen → Widgets.

## Installation and testing

1. In Android Studio, open the android-widget directory. Sync using JDK 17 and Android SDK 35.
2. Build an APK (Gradle task :app:assembleDebug), install it on an Android 8.0+ phone.
3. Open the JAMIA AWQAAT **Widget** companion app. Select a named calculation method, Asr school and device GPS or coordinates; save.
4. Tap Add Next Prayer widget or Add Full Prayer Times widget, and approve the launcher request.
5. Alternatively, long-press Home Screen → Widgets → JAMIA AWQAAT.
6. Refresh the widget. Tap the widget to open the existing JAMIA AWQAAT site.

**Important:** Installing the website as a browser PWA does NOT install this Android native widget module. An Android APK must be installed. Widgets also require launcher action/approval and cannot appear silently immediately after installing the app.

The default position is explicitly marked as Malappuram HQ reference, not exact GPS. Widget preferences are separate from website preferences. Android can delay periodic background refresh on battery-restricted devices; the refresh action works when network is available.

## Distribution status
The source builds a **debug/test APK** through GitHub Actions. Before public distribution, replace the preliminary icon with an approved official icon, sign a release, verify permission UX, test on devices, and publish approved Android builds. No iPhone WidgetKit extension is included.

See docs/INTEGRATION.md for implementation details and testing.
