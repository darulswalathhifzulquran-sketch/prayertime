import { formatHMS, formatTime, type PrayerKey } from "./prayer";
import type { Lang } from "./i18n";

export type HelpContext = {
  location?: string;
  times?: Partial<Record<PrayerKey, string>>;
  nextKey?: PrayerKey;
  nextRemainingSeconds?: number;
  nextTomorrow?: boolean;
  h12?: boolean;
};
export type HelpResult = { text: string; topic: string };
type Texts = Record<Lang, string>;
type Topic = { id: string; words: string[]; answers: Texts };
const greetings: Texts = {
  ml: "JAMIA AWQAAT-ലേക്ക് സ്വാഗതം! Prayer Times, GPS, Qibla, Azan, Notifications, Settings, Home Screen Widgets, Stopwatch എന്നിവയെക്കുറിച്ച് ചോദിക്കാം. എന്താണ് അറിയേണ്ടത്?",
  en: "Welcome to JAMIA AWQAAT! Ask about Prayer Times, GPS, Qibla, Azan, Notifications, Settings, Home Screen Widgets and Stopwatch.",
  ar: "مرحباً بك في JAMIA AWQAAT! اسأل عن مواقيت الصلاة والموقع والقبلة والأذان والتنبيهات والإعدادات والودجت وساعة الإيقاف.",
};
const topics: Topic[] = [
  { id: "gps-error", words: ["gps error", "gps not", "gps work", "failed to fetch", "location failed", "permission denied", "gps പ്രശ്ന", "gps പ്രവർത്തി", "ലൊക്കേഷൻ വരുന്നില്ല", "ലൊക്കേഷൻ കിട്ട", "مشكلة الموقع", "فشل الموقع"], answers: {
    ml: "GPS പ്രവർത്തിക്കുന്നില്ലെങ്കിൽ: (1) ഫോണിലെ Location ON ആക്കുക. (2) Browser → Site permissions → Location → Allow നൽകുക. (3) പേജ് Refresh ചെയ്ത് GPS വീണ്ടും അമർത്തുക. (4) VPN/Location spoofing താൽക്കാലികമായി ഓഫ് ചെയ്ത് പരിശോധിക്കുക. ഇതൊന്നും സാധിച്ചില്ലെങ്കിൽ State/District manually തിരഞ്ഞെടുക്കാം. 'Failed to fetch' API/Network പ്രശ്നവും ആകാം.",
    en: "If GPS fails, enable device Location, allow Location permission for this site, refresh and retry. Turn off VPN/location spoofing when testing. You can still choose State/District manually. 'Failed to fetch' can also mean a network or prayer API error.",
    ar: "إذا تعذر GPS، فعّل موقع الهاتف وامنح المتصفح إذن الموقع ثم حدث الصفحة. أوقف VPN أو تغيير الموقع الوهمي للتجربة. ويمكنك اختيار الولاية والمنطقة يدوياً. وقد يكون خطأ Failed to fetch من الشبكة أو الخادم.",
  }},
  { id: "location", words: ["location", "district", "state", "city", "place", "gps", "coordinates", "സ്ഥലം", "ജില്ല", "ലൊക്കേഷൻ", "സംസ്ഥാനം", "തിരഞ്ഞെടുക്ക", "موقع", "مدينة", "منطقة", "المكان"], answers: {
    ml: "മുകളിലെ State/District selector തുറക്കുക. State, District, ലഭ്യമായിടത്ത് City search എന്നിവ ഉപയോഗിക്കാം. കൃത്യമായ സ്ഥലം ലഭിക്കാൻ GPS icon അമർത്തി permission Allow ചെയ്യുക. GPS അനുവദിക്കാത്തപ്പോൾ District-ന്റെ reference location ഉപയോഗിക്കും; അത് നിങ്ങളുടെ കൃത്യമായ സ്ഥലം ആവണമെന്നില്ല. സ്ഥലം മാറ്റിയാൽ Prayer Times പുതുക്കും.",
    en: "Open the State/District selector at the top. Choose State and District or search a City where available. Use the GPS icon and Allow permission for more precise times. Without GPS, district reference coordinates may be approximate. Prayer times update when you change location.",
    ar: "افتح اختيار الولاية والمنطقة في أعلى الصفحة واختر موقعك أو ابحث عن مدينة. اضغط GPS واسمح بالإذن لدقة أفضل. دون GPS قد يُستخدم موقع تقريبي لمركز المنطقة. تتحدث المواقيت عند تغيير الموقع.",
  }},
  { id: "method", words: ["calculation", "method", "karachi", "mwl", "isna", "umm al", "wrong time", "mismatch", "accuracy", "madhab", "shafi", "hanafi", "asr school", "കണക്കാക്ക", "മെത്തേഡ്", "മസ്ഹബ്", "സമയം വ്യത്യാസ", "തെറ്റായ സമയം", "حساب", "طريقة", "مذهب", "حنفي", "شافعي"], answers: {
    ml: "Settings → Calculation Method-ൽ Karachi, Muslim World League, Umm Al-Qura, Egyptian, ISNA എന്നിവയുണ്ട്. Asr School-ൽ Shafi'i/Hanafi തിരഞ്ഞെടുക്കാം. സ്ഥലം, method, Asr School എന്നിവ മാറുമ്പോൾ സമയങ്ങളിൽ വ്യത്യാസം വരാം. AWQAAT calculated times ആണ് കാണിക്കുന്നത്; പ്രാദേശിക പള്ളിയുടെ ഔദ്യോഗിക സമയം വ്യത്യസ്തമായേക്കാം.",
    en: "Settings → Calculation Method offers Karachi, Muslim World League, Umm Al-Qura, Egyptian and ISNA. Asr School offers Shafi'i and Hanafi. Times can vary by method and location; the official local mosque timetable may differ from calculated AWQAAT times.",
    ar: "من الإعدادات اختر طريقة الحساب مثل كراتشي أو رابطة العالم الإسلامي أو أم القرى، ومذهب العصر الشافعي أو الحنفي. قد تختلف المواقيت باختلاف المكان والطريقة عن جدول المسجد المحلي.",
  }},
  { id: "qibla", words: ["qibla", "kibla", "compass", "direction", "kaaba", "ഖിബ്ല", "കിബ്ല", "ഖിബ്‌ല", "ദിശ", "കോമ്പസ്", "കഅ്ബ", "قبلة", "بوصلة", "الكعبة"], answers: {
    ml: "Qibla tab തുറന്ന് ഫോൺ കമ്പസ്/മോഷൻ permission അനുവദിക്കുക. ഫോൺ സമതലമായി പിടിച്ച് magnets, metal surfaces എന്നിവയിൽനിന്ന് അകലെയിരിക്കുക. ആവശ്യമെങ്കിൽ figure-eight motion വഴി sensor calibrate ചെയ്യുക. Sensor/GPS accuracy കുറവാണെങ്കിൽ ദിശയിലും വ്യത്യാസം വരാം.",
    en: "Open Qibla and allow compass/motion permission. Hold the phone flat, away from magnets or metal. Calibrate with a figure-eight motion if needed. Sensor and location accuracy affect the direction shown.",
    ar: "افتح القبلة واسمح بإذن البوصلة والحركة. أبعد الهاتف عن المغناطيس والمعادن، وعاير البوصلة بحركة رقم 8 عند الحاجة. تعتمد الدقة على الحساس والموقع.",
  }},
  { id: "azan", words: ["azan", "adhan", "azaan", "recording", "audio", "play", "pause", "replay", "sound", "അദാൻ", "അസാൻ", "ബാങ്ക്", "റെക്കോർഡിങ്", "ശബ്ദ", "ഓഡിയോ", "أذان", "تشغيل", "صوت", "تسجيل"], answers: {
    ml: "Azan tab-ൽ AL HAFIZ MUHAMMED NOUFAL, AL HAFIZ MUHAMMED MUHSIN എന്നീ recordings ഉണ്ട്. Play/Pause, Stop, Replay buttons ഉപയോഗിക്കാം. Browser-ൽ audio ആരംഭിക്കാൻ Play അമർത്തണം. Audio load ചെയ്യാത്തപ്പോൾ internet പരിശോധിച്ച് Retry ചെയ്യുക. ഒരു recording ആരംഭിക്കുമ്പോൾ മറ്റേത് pause ആകും.",
    en: "The Azan tab includes recordings by AL HAFIZ MUHAMMED NOUFAL and AL HAFIZ MUHAMMED MUHSIN, with Play/Pause, Stop and Replay. Browsers usually require a user tap to play sound. Playing one recording pauses the other. Check internet and Retry if loading fails.",
    ar: "يتوفر في قسم الأذان تسجيل الحافظ محمد نوفل والحافظ محمد محسن، مع التشغيل والإيقاف المؤقت والتوقف والإعادة. يجب الضغط على التشغيل أولاً، ويمكن إعادة المحاولة عند تعذر التحميل.",
  }},
  { id: "notifications", words: ["notification", "notifications", "notify", "notification permission", "alerts", "alert", "reminder", "reminders", "push", "background", "bell", "notification work", "reminder work", "ഓർമ്മിപ്പ", "ഓർമ്മപ്പെടുത്തൽ", "നോട്ടിഫ", "അറിയിപ്പ്", "അലേർട്ട്", "റിമൈൻഡ", "റിമൈൻഡർ", "تنبيه", "تنبيهات", "إشعار", "إشعارات", "تذكير"], answers: {
    ml: "Reminders പ്രവർത്തിക്കുന്നത് ഇങ്ങനെയാണ്:\n1. താഴെയുള്ള Reminders tab തുറക്കുക.\n2. Enable Azan Audio അമർത്തുക; permission ചോദിച്ചാൽ Allow നൽകുക.\n3. Fajr, Dhuhr, Asr, Maghrib, Isha switches ഉപയോഗിച്ച് ഓരോ നിസ്കാരത്തിന്റെയും reminder നിയന്ത്രിക്കാം.\n4. താഴെയുള്ള Prayer notifications ഭാഗത്ത് browser notification/background push സജ്ജമാക്കാം.\nശ്രദ്ധിക്കുക: App തുറന്നിരിക്കുമ്പോഴുള്ള audio reminder-ഉം background push-ഉം വ്യത്യസ്തമാണ്. Browser, battery restrictions, push backend എന്നിവയെ ആശ്രയിച്ച് background alert ലഭ്യത മാറും.",
    en: "Here is how Reminders work:\n1. Open the Reminders tab at the bottom.\n2. Tap Enable Azan Audio and allow notification permission if asked.\n3. Turn the Fajr, Dhuhr, Asr, Maghrib and Isha switches on or off.\n4. Configure browser/background notifications in the Prayer notifications panel below.\nNote: In-app audio alerts and background push are different. Background delivery depends on browser, device restrictions and the push backend.",
    ar: "طريقة عمل التذكيرات:\n1. افتح تبويب التذكيرات أسفل الصفحة.\n2. اضغط تفعيل صوت الأذان، واسمح بالإشعارات إذا طُلب منك.\n3. استخدم مفاتيح الفجر والظهر والعصر والمغرب والعشاء.\n4. اضبط إشعارات المتصفح والخلفية في قسم إشعارات الصلاة.\nتنبيه: الصوت أثناء فتح التطبيق يختلف عن إشعارات الخلفية، ويعتمد وصولها على المتصفح والجهاز وخدمة الإشعارات.",
  }},
  { id: "widget", words: ["widget", "widgets", "home screen", "homescreen", "apk", "android", "iphone", "ios", "വിഡ്ജറ്റ്", "വിജറ്റ്", "ഹോം സ്ക്രീൻ", "വിട്ജ", "ويدجت", "ودجت", "أندرويد"], answers: {
    ml: "Home Screen-ൽ site തുറക്കാതെ Prayer Times കാണാൻ Android native Widget companion APK ആവശ്യമാണ്. വെബ്സൈറ്റ് PWA Install മാത്രം ചെയ്താൽ native Widget വരില്ല. GitHub Actions-ൽ test APK build ചെയ്തിട്ടുണ്ട്; signed public release അല്ല. Companion install ചെയ്ത ശേഷം Home Screen long-press → Widgets → JAMIA AWQAAT → Next Prayer / Full Prayer Times തിരഞ്ഞെടുക്കാം. iPhone WidgetKit version നിലവിൽ ലഭ്യമല്ല.",
    en: "Native Android widgets require the Android companion APK; installing the website PWA alone does not add them. A test APK was built via GitHub Actions but is not a signed public release. After installing the companion, long-press Home Screen → Widgets → JAMIA AWQAAT → Next Prayer / Full Prayer Times. No iPhone WidgetKit version is available yet.",
    ar: "يلزم تطبيق أندرويد أصلي لإظهار ودجت المواقيت؛ تثبيت PWA وحده لا يضيفه. توجد نسخة APK تجريبية بُنيت عبر GitHub وليست إصداراً عاماً موقّعاً. بعد تثبيت التطبيق اختر الشاشة الرئيسية ← الأدوات ← JAMIA AWQAAT. لا تتوفر نسخة iPhone حالياً.",
  }},
  { id: "install", words: ["install", "download", "pwa", "add to home", "ആപ്പാക്ക", "ഇൻസ്റ്റാൾ", "ഡൗൺലോഡ്", "تثبيت", "تنزيل"], answers: {
    ml: "Android Chrome-ൽ JAMIA AWQAAT തുറന്ന് menu (⋮) → Install app / Add to Home Screen തിരഞ്ഞെടുക്കുക. iPhone Safari-ൽ Share → Add to Home Screen. PWA install-ഉം Android Home Screen Widget installation-ഉം വ്യത്യസ്തമാണ്.",
    en: "Android Chrome: open the site → menu (⋮) → Install app / Add to Home screen. iPhone Safari: Share → Add to Home Screen. This PWA install is separate from a native Android Home Screen widget.",
    ar: "في أندرويد افتح الموقع في Chrome ← القائمة ← تثبيت/إضافة للشاشة الرئيسية. في iPhone افتح Safari ← مشاركة ← إضافة للشاشة الرئيسية. هذا ليس تثبيت ودجت أصلي.",
  }},
  { id: "settings", words: ["setting", "theme", "dark", "light", "language", "english", "malayalam", "arabic", "12 hour", "24 hour", "analog", "digital", "colour", "color", "സെറ്റിങ്", "ക്രമീകരണ", "ഭാഷ", "ഡാർക്ക്", "ലൈറ്റ്", "ഇംഗ്ലീഷ്", "മലയാളം", "إعدادات", "لغة", "مظهر", "ساعة"], answers: {
    ml: "Settings (⚙) tab തുറക്കുക. Interface Language (English/മലയാളം/العربية), Calculation Method, Asr School, 12/24-hour time, Digital/Analog clock, Light/Dark theme എന്നിവ തിരഞ്ഞെടുക്കാം. Theme മുകളിലെ Sun/Moon icon ഉപയോഗിച്ചും മാറ്റാം. Settings അതേ browser-ൽ നിലനിൽക്കും.",
    en: "Open Settings (⚙) to select language (English/Malayalam/Arabic), calculation method, Asr school, 12/24-hour format, Digital/Analog clock and Light/Dark theme. The header Sun/Moon icon also changes theme. Preferences remain saved in that browser.",
    ar: "افتح الإعدادات (⚙) لتغيير اللغة وطريقة الحساب ومذهب العصر وصيغة 12/24 ساعة ونوع الساعة والمظهر. ويمكن تغيير المظهر من زر الشمس/القمر بالأعلى. تُحفظ الاختيارات في المتصفح.",
  }},
  { id: "date", words: ["hijri", "date", "calendar", "ഹിജ്റ", "ഹിജ്‌റ", "തീയതി", "കലണ്ടർ", "هجري", "تاريخ"], answers: {
    ml: "Home clock-ന് താഴെ Gregorian date-ഉം Hijri date-ഉം കാണാം. Site Asia/Kolkata സമയം ഉപയോഗിക്കുന്നു. ഹിജ്റ മാസം ആരംഭിക്കുന്നത് ഔദ്യോഗിക ചന്ദ്രദർശന പ്രഖ്യാപനത്തിൽ വ്യത്യസ്തമാകാം.",
    en: "Under the Home clock, you can see both Gregorian and Hijri dates. The site uses Asia/Kolkata time. Hijri dates can differ from official local moon-sighting announcements.",
    ar: "يظهر التاريخ الميلادي والهجري أسفل الساعة وفق توقيت الهند. قد يختلف التاريخ الهجري عن الإعلان المحلي لرؤية الهلال.",
  }},
  { id: "stopwatch", words: ["stopwatch", "timer", "lap", "സ്റ്റോപ്പ് വാച്ച്", "സ്റ്റോപ്പ്വാച്ച്", "ടൈമർ", "ساعة إيقاف", "مؤقت"], answers: {
    ml: "Stopwatch tab തുറന്ന് Start അമർത്താം. Pause, Reset, Lap controls ഉപയോഗിക്കാം. Stopwatch പ്രവർത്തിക്കുന്നത് നിസ്കാരസമയ കണക്കുകൂട്ടലിനെ ബാധിക്കില്ല.",
    en: "Open Stopwatch and tap Start. Pause, Reset and Lap controls are available. The stopwatch does not affect prayer-time calculations.",
    ar: "افتح ساعة الإيقاف واضغط بدء، ويمكنك استخدام الإيقاف المؤقت وإعادة التعيين واللفات. لا يؤثر ذلك على المواقيت.",
  }},
  { id: "privacy", words: ["privacy", "data", "security", "permission", "സ്വകാര്യത", "ഡാറ്റ", "സുരക്ഷ", "അനുമതി", "خصوصية", "بيانات", "الأمان"], answers: {
    ml: "GPS permission prayer time/Qibla കണക്കാക്കാനാണ്. Browser Settings-ൽ അത് തിരികെ പിൻവലിക്കാം. Prayer-time service-ലേക്ക് സ്ഥലം അയയ്ക്കപ്പെടാം. AI backend enable ചെയ്തിട്ടുണ്ടെങ്കിൽ ചോദ്യങ്ങൾ site server വഴി AI provider-ലേക്ക് പോകും; ഇല്ലെങ്കിൽ ഈ Smart Help browser-ൽ തന്നെ പ്രവർത്തിക്കും. Password, API key, രഹസ്യ വിവരങ്ങൾ ചാറ്റിൽ അയയ്ക്കരുത്.",
    en: "GPS permission is used for prayer times/Qibla and can be revoked in the browser. Location may be sent to the prayer-time provider. When remote AI is enabled, your question is sent through the site server to its AI provider; otherwise Smart Help runs in the browser. Do not share passwords, keys or secrets.",
    ar: "يُستخدم إذن الموقع لحساب المواقيت والقبلة ويمكن إلغاؤه. قد يُرسل الموقع إلى خدمة المواقيت. عند تفعيل الذكاء الاصطناعي تُرسل الأسئلة عبر خادم الموقع إلى المزود؛ وإلا تعمل المساعدة في المتصفح. لا ترسل كلمات المرور أو الأسرار.",
  }},
  { id: "support", words: ["support", "contact", "bug", "report", "feedback", "help", "സഹായം", "ബന്ധപ്പെട", "ബഗ്", "പരാതി", "دعم", "عطل", "مساعدة"], answers: {
    ml: "ഏത് tab-ലാണ് പ്രശ്നം? എന്ത് error ആണ് കാണുന്നതെന്ന് പറഞ്ഞാൽ ബന്ധപ്പെട്ട troubleshooting steps നൽകാം. Assistant-ന് നിങ്ങളുടെ Settings സ്വയം മാറ്റാനോ Developer-ക്ക് message അയയ്ക്കാനോ കഴിയില്ല.",
    en: "Which tab is causing trouble? Share its exact error message, and I can suggest troubleshooting steps. This assistant cannot change your settings or send a developer support ticket.",
    ar: "ما القسم الذي تواجه فيه مشكلة؟ اذكر رسالة الخطأ لأشرح خطوات الحل. لا يستطيع المساعد تغيير إعداداتك أو إرسال بلاغ للمطور.",
  }},
];
const prayerNames: Array<{ key: Exclude<PrayerKey, "Sunrise">; names: string[]; label: Texts }> = [
  { key: "Fajr", names: ["fajr", "fajar", "subuh", "subh", "സുബ്ഹ്", "സുബ്ഹ", "ഫജർ", "الفجر"], label: { ml: "സുബ്ഹ്", en: "Fajr", ar: "الفجر" } },
  { key: "Dhuhr", names: ["dhuhr", "zuhr", "zuhur", "ളുഹ്ർ", "ളുഹർ", "ദുഹ്ർ", "الظهر"], label: { ml: "ളുഹ്ർ", en: "Dhuhr", ar: "الظهر" } },
  { key: "Asr", names: ["asr", "asar", "അസർ", "العصر"], label: { ml: "അസർ", en: "Asr", ar: "العصر" } },
  { key: "Maghrib", names: ["maghrib", "magrib", "മഗ്‌രിബ്", "മഗ്‌രിബ", "മഗരിബ്", "المغرب"], label: { ml: "മഗ്‌രിബ്", en: "Maghrib", ar: "المغرب" } },
  { key: "Isha", names: ["isha", "ishaa", "ഇശാഅ്", "ഇഷാ", "العشاء"], label: { ml: "ഇശാഅ്", en: "Isha", ar: "العشاء" } },
];
export function detectHelpLang(message: string, preference: Lang): Lang {
  if (/[ഀ-ൿ]/u.test(message)) return "ml";
  if (/[ء-ي]/u.test(message)) return "ar";
  if (/[a-z]/i.test(message)) {
    // Typical Malayalam typed in Latin script (Manglish) should not
    // unexpectedly switch the answer to English.
    if (/\b(enth|entha|engane|enghane|enganey|evide|eppol|ippo|ini|nammude|niskar|niskarath|namaskara|samayam|thaa|cheyy|kitt|aak|varunn|onnu|venam|undo|alle|illa|paray|sheri|ariy|patt|aayir|aakunn|engina)\w*/i.test(message)) return "ml";
    if (/\b(how|what|why|where|which|when|please|can you|tell me|show me)\b/i.test(message)) return "en";
    return preference;
  }
  return preference;
}
function normalize(s: string) {
  return s.toLowerCase().normalize("NFC").replace(/[\u064b-\u065f\u0670\u0640]/g, "").replace(/[’‘]/g, "'").trim();
}
function contains(s: string, term: string) {
  const t = normalize(term);
  // Normalize ASCII word boundaries and common plural forms, so e.g.
  // "Reminders enganeyaanu work aakunnath?" matches reminder help.
  // Malayalam/Arabic continue using substring matches for inflected words.
  if (/^[a-z0-9 ]+$/.test(t)) {
    const normalized = " " + s.replace(/[^a-z0-9]+/g, " ") + " ";
    const variants = t.includes(" ") ? [t] : [t, t + "s", t + "es"];
    return variants.some((variant) => normalized.includes(" " + variant + " "));
  }
  return s.includes(t);
}
function any(s: string, terms: string[]) { return terms.some((t) => contains(s,t)); }
export function helpGreeting(lang: Lang) { return greetings[lang]; }
export function helpCatalog() { return topics.map((t) => t.id + "\nML: " + t.answers.ml + "\nEN: " + t.answers.en + "\nAR: " + t.answers.ar).join("\n\n"); }

export function answerAppQuestion(question: string, ctx: HelpContext = {}, preferred: Lang = "ml"): HelpResult {
  const lang = detectHelpLang(question,preferred);
  const q=normalize(question);
  if (!q || any(q,["hello","hi","hey","salam","ഹലോ","ഹായ്","സലാം","مرحبا","السلام"])) return {text:greetings[lang],topic:"welcome"};
  // Feature how-to questions should not be mistaken for prayer-time lookups.
  // Ranking is resolved first so "prayer reminders" opens reminder help.
  const ranked = topics.map((topic) => ({
    topic,
    score: topic.words.reduce((sum,word) => sum + (contains(q,word) ? (word.length > 8 ? 3 : 2) : 0), 0),
  })).sort((a,b) => b.score - a.score);
  const matched = ranked[0]?.score ? ranked[0].topic : undefined;
  const howTo = /\b(how|works?|working|enable|disable|turn|use|change|activate|configure|help|setup|setting|set up)\b|\b(engane|enghane|enganey|aakun|cheyy|prashn)\w*|എങ്ങനെ|പ്രവർത്തി|ഓൺ|അനുവദി|كيف|يعمل|تشغيل/iu.test(q);
  const exactTimeAsk = any(q, ["what time", "when", "എപ്പോൾ", "എത്ര മണി", "متى"]);
  if (matched && howTo && !exactTimeAsk) return { topic: matched.id, text: matched.answers[lang] };
  const nextAsked=any(q,["next","upcoming","ഇനി","അടുത്ത","വരാനുളള","വരാനുള്ള","التالي","القادمة"]);
  const timeAsked=any(q,["time","timing","when","now","today","prayer","namaz","niskaram","സമയം","നിസ്കാര","നമസ്കാര","എപ്പോൾ","ഇന്ന്","متى","وقت","مواقيت","الصلاة"]);
  const prayer=prayerNames.find((p)=>any(q,p.names));
  const f=(v?:string)=>v?formatTime(v,ctx.h12 ?? true):null;
  const place=ctx.location || (lang==="ml"?"തിരഞ്ഞെടുത്ത സ്ഥലം":lang==="ar"?"الموقع المختار":"selected location");
  if(prayer && !matched && (timeAsked || q.length<22)) {
    const time=f(ctx.times?.[prayer.key]);
    if(!time) return {topic:"specific-time",text:lang==="ml"?"ഈ നിസ്കാരസമയം ഇപ്പോൾ ലഭ്യമല്ല. സ്ഥലം തിരഞ്ഞെടുക്കുക; Internet/Prayer Times പരിശോധിക്കുക.":lang==="ar"?"وقت هذه الصلاة غير متوفر، اختر الموقع وتحقق من الإنترنت.":"That prayer time is not available. Select your location and check Prayer Times."};
    return {topic:"specific-time",text:lang==="ml"?place+" — "+prayer.label.ml+" സമയം "+time+" (IST). പ്രാദേശിക പള്ളി സമയവുമായി ചെറിയ വ്യത്യാസം വരാം.":lang==="ar"?"موعد "+prayer.label.ar+" في "+place+": "+time+" (بتوقيت الهند). قد يختلف عن المسجد المحلي.":prayer.label.en+" in "+place+": "+time+" (IST). Your local mosque schedule may differ."};
  }
  if(nextAsked) {
    const p=prayerNames.find((x)=>x.key===ctx.nextKey);
    if(!p) return {topic:"next",text:lang==="ml"?"അടുത്ത നിസ്കാരം ഇനിയും load ചെയ്തിട്ടില്ല. സ്ഥലം തിരഞ്ഞെടുത്ത് Prayer Times പരിശോധിക്കുക.":lang==="ar"?"لم يتم تحميل الصلاة القادمة، اختر موقعاً.":"Next prayer has not loaded. Select your location."};
    const remain=typeof ctx.nextRemainingSeconds==="number"&&Number.isFinite(ctx.nextRemainingSeconds)?formatHMS(ctx.nextRemainingSeconds):null;
    const tomorrow=ctx.nextTomorrow?(lang==="ml"?"നാളെ ":lang==="ar"?"غداً ":"tomorrow "):"";
    return {topic:"next",text:lang==="ml"?"അടുത്ത നിസ്കാരം "+tomorrow+p.label.ml+" ആണ്. "+(remain?"ബാക്കി: "+remain+".":""):lang==="ar"?"الصلاة القادمة "+tomorrow+p.label.ar+". "+(remain?"المتبقي "+remain:""):"Next prayer: "+tomorrow+p.label.en+". "+(remain?"Remaining: "+remain:"")};
  }
  if(timeAsked && !matched && any(q,["prayer","time","timing","namaz","niskaram","സമയം","നിസ്കാര","നമസ്കാര","مواقيت","الصلاة","وقت"])) {
    if(!ctx.times) return {topic:"all-times",text:lang==="ml"?"Prayer Times load ചെയ്തിട്ടില്ല. State/District/GPS തിരഞ്ഞെടുക്കുകയും network പരിശോധിക്കുകയും ചെയ്യുക.":lang==="ar"?"المواقيت غير متوفرة؛ اختر الموقع وتحقق من الاتصال.":"Prayer Times haven't loaded. Select a location and check the connection."};
    const rows=prayerNames.map((p)=>p.label[lang]+": "+(f(ctx.times?.[p.key])||"--:--"));
    return {topic:"all-times",text:(lang==="ml"?place+" — ഇന്നത്തെ നിസ്കാരസമയങ്ങൾ (IST):":lang==="ar"?"مواقيت اليوم في "+place+" (بتوقيت الهند):":"Prayer times in "+place+" (IST):")+"\n"+rows.join("\n")};
  }
  if (matched) return { topic: matched.id, text: matched.answers[lang] };
  return {topic:"unknown",text:lang==="ml"?"JAMIA AWQAAT-ലെ ഏത് feature-നെയാണ് ചോദ്യം സംബന്ധിക്കുന്നത്? Prayer Times, GPS, Qibla, Azan, Reminders, Widgets, Settings, Stopwatch എന്നിവയെക്കുറിച്ച് ചോദിക്കാം. അറിയാത്ത കാര്യങ്ങൾ ഊഹിച്ചുപറയില്ല.":lang==="ar"?"أي ميزة في JAMIA AWQAAT تقصد؟ اسأل عن مواقيت الصلاة والموقع والقبلة والأذان والتنبيهات والودجت والإعدادات. لا أخمّن ما لا أعلمه.":"Which JAMIA AWQAAT feature do you mean? Ask about Prayer Times, GPS, Qibla, Azan, Reminders, Widgets, Settings or Stopwatch. I won't guess unknown facts."};
}
