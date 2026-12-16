# نشر TPSS كتطبيق أندرويد على GitHub

## 1) ارفع المشروع
```bash
git init && git add . && git commit -m "TPSS"
git branch -M main
git remote add origin https://github.com/<USERNAME>/<REPO>.git
git push -u origin main
```

## 2) اطلع الـ APK + رابط التحميل
```bash
git tag v1.0.0
git push --tags
```
GitHub Actions هيبني التطبيق (حوالي 5–10 دقايق) وينشره في:
`https://github.com/<USERNAME>/<REPO>/releases/latest/download/TPSS.apk`

(ولو عايز تبنيه من غير tag: تبويب Actions ← Build Android APK ← Run workflow، وتنزّل الملف من Artifacts.)

## 3) المعلّم الذكي (Gemini)
مفتاح Gemini **ممنوع** يتحط داخل الـ APK. السيرفر (`server.ts`) لازم يشتغل منفصل:
1. انشر المشروع كسيرفر (فيه `Dockerfile`) على Render / Cloud Run / Railway.
2. ضيف المتغير `GEMINI_API_KEY` في إعدادات السيرفر.
3. في GitHub: Settings ← Secrets and variables ← Actions ← **Variables** ← أضف `API_BASE_URL` = عنوان السيرفر (https).
4. أعد بناء الـ APK (tag جديد).

لو سبت `API_BASE_URL` فاضي، التطبيق هيشتغل بالدروس والامتحانات لكن المعلّم الذكي والصوت وتوليد الأسئلة مش هيشتغلوا.

## 4) توقيع ثابت (مهم للتحديثات)
من غير توقيع، الـ APK بيتوقّع بمفتاح debug وكل بناء ممكن مايتحدّثش فوق القديم. اعمل مفتاح مرة واحدة:
```bash
keytool -genkeypair -v -keystore release.jks -alias tpss -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.jks   # انسخ الناتج
```
وضيف في Secrets: `KEYSTORE_BASE64` و`KEYSTORE_PASSWORD` و`KEY_ALIAS` (=tpss) و`KEY_PASSWORD`.
احتفظ بملف `release.jks` في مكان آمن (مش في GitHub).

## 5) التثبيت على الموبايل
الطالب يفتح رابط التحميل، ينزّل الملف، ويسمح بـ "التثبيت من مصادر غير معروفة" لو الموبايل طلب.
