# گزارش آزمون و تحویل — راز معبد نور ۱٫۰٫۰

تاریخ: ۱۴۰۵/۰۹/۱۳ (میلادی ۲۰۲۶-۱۲-۰۴)
رویکرد: هیچ نتیجهای بدون مشاهدهٔ واقعی ابزار ثبت نشده است.

## ۱. ساختهشده

| مورد | مقدار |
|---|---|
| نام بازی | راز معبد نور |
| نسخه | ۱٫۰٫۰ (versionCode ۱۰۰۰۰) |
| بسته | `com.aifactory.test.templelight` |
| موتور | Three.js 0.180.0 محلی + WebView بومی Factory |
| مراحل | ۵ مرحلهٔ مستقل با معما و هدف جداگانه |
| جهت | افقی (قفل در manifest بستهٔ بادی) |

## ۲. نتایج آزمون

| آزمون | وضعیت | شاهد |
|---|---|---|
| بارگذاری ماژولها و بوت بازی در Chromium | **PASS** | `window.__GAME_READY__ = true` |
| ورود واقعی به هر ۵ مرحله و ساخت صحنه | **PASS** | `build/qa-report.json` → `levels` (هر ۵ `playing`) |
| حل معما و تکمیل مرحلهٔ ۱ | **PASS** | آتشگاهها + مهر + دروازه → `complete` |
| حل معما و تکمیل مرحلهٔ ۲ | **PASS** | ۳ چرخش آینهٔ اول + ۴ چرخش دوم → پرتو → `complete` |
| حل معما و تکمیل مرحلهٔ ۳ | **PASS** | اهرم → `complete` |
| حل معما و تکمیل مرحلهٔ ۴ | **PASS** | گوی + ترتیب ۲،۴،۱،۳ → `complete` |
| معما و پایان مرحلهٔ ۵ | **PASS** | ۳ تکه + ترتیب ۳،۱،۲ → `victory` |
| جلوگیری از خروج از دروازههای بسته | **PASS** | post-FIX: عبور پس از باز شدن دروازهها |
| کنترل لمسی دوربین | **PASS** | CDP touch drag → `yaw` 0 → -0.5 |
| کنترل لمسی جویاستیک | **PASS** | CDP touch drag → `move.x` 0 → 0.8467 |
| خطاهای JavaScript / console | **PASS** | ۰ exception, ۰ console error |
| ساخت، امضا و اعتبارسنجی APK | **PASS** | `apksigner verify`, `aapt2 dump badging`, SHA-256 |
| محتوای آفلاین APK | **PASS** | ۲۳.entry شامل `assets/index.html`, `app.js`, `js/*`, `vendor/three/*`, `classes.dex`؛ بدون مجوز INTERNET |
| رندر بصری در headless Chromium | **BLOCKED** | contextlost حتی برای مکعب سادهٔ مرجع (محدودیت محیط، نه بازی) |
| نصب و اجرایreal روی گوشی | **NOT TESTED** | `adb devices` خالی — هیچ دستگاهی متصل نیست |
| عملکرد روی Poco X3 Pro / Android 12 | **NOT TESTED** | نیاز به دستگاهreal |

**توضیح BLOCKED:** آزمون مستقل `build/minimal.html` (یک مکعب تنها با Three.js)
در همان Chromium 156 headless پس از ~۰٫۵ ثانیه دچار `CONTEXT_LOST_WEBGL` شد.
بنابراین گرفتن تصویر قابلاعتماد از صحنه در این محیط ممکن نیست و هیچ ادعای بصری PASS
نمیشود. منطق بازی، ساخت صحنه و تعاملها در مرورگر واقعی اجرا و بررسی شدند.

## ۳. بستهٔ نهایی

| مورد | مقدار |
|---|---|
| مسیر در حافظه گوشی | `/sdcard/Download/Raz-Mabad-e-Nour-v1.0.0.apk` |
| مسیر در Factory | `/data/data/com.termux/files/home/AI-Factory/exports/android-builds/راز معبد نور APK/1.0.0-vc10000/app-release.apk` |
| حجم | ۲٬۲۷۸٬۹۴۳ بایت (≈۲٫۲ MB) |
| SHA-256 | `4b92b8d316f97b65254f9e8e65a21e7aca582d57a3ce992df026836bb75e24f9` |
| امضا | v3 (`CN=com.aifactory.test Release`) |
| نصبreal | **NOT TESTED** — هیچ تأییدی نشده است |

## ۴. محدودیتهای صادقانه

- `zipalign` در محیط موجود نیست؛ Factory با `ziputil` داخلی تراز ۴ بایتی را انجام میدهد.
- شناسهٔ APK از namespace آزمایشی Factory (`com.aifactory.test.*`) است، چون تنها کلید
  امضای موجود در محیط همین کلید است. کلید انتشار اختصاصی بدون تأیید صریح کاربر ساخته نشد.
- مدلها هندسهٔ اختصاصی تولیدشده در کداند؛ فایل GLB نمونه صرفاً در بسته موجود است و
  ادعای مدل GLB اختصاصی نمیشود.
- موسیقی و افکتهاWebAudio تولیدیاند، نه فایل صوتی تجاری.
- تست بصری و نصبreal نیازمند گوشی/headless سالم است و در این محیط BLOCKED/NOT TESTED باقی ماند.
