# هستهٔ یادگیری مستر پلنر (MestrPlannerCore) — فاز ۱

فقط محلی: بدون سرور، بدون هوش مصنوعی ابری، بدون کلید یا رمز. داده در IndexedDB (جایگزین: localStorage، سپس حافظهٔ موقت).

## فایل‌ها
- `storage-adapter.js` — `MPStorage` (فروشگاه‌ها: events, sessions, reviews, quizzes, kv)
- `events.js` — `MPEvents` (قرارداد رویداد، اعتبارسنجی، گذرگاه رویداد با BroadcastChannel اختیاری)
- `mestr-core.js` — `MestrPlannerCore` (جلسهٔ تمرکز، مرور، آزمون، داشبورد، پشتیبان، حریم خصوصی)

## اتصال یک ابزار تازه (۳ خط)
```html
<script src="assets/core/storage-adapter.js"></script>
<script src="assets/core/events.js"></script>
<script src="assets/core/mestr-core.js"></script>
<script>
MestrPlannerCore.recordQuiz({topic:'تابع', total:10, correct:7, source:'exam-simulator'});
MestrPlannerCore.recordPqrst({topic:'فصل ۳ زیست'});
MestrPlannerCore.reviews.add({topic:'قانون نیوتن'});
</script>
```
ابزارها هر کدام در صفحهٔ خودشان همین اسکریپت‌ها را بارگذاری کنند، به همان پایگاه (هم‌مبدأ) می‌نویسند و داشبورد ایندکس خودکار می‌بیند.

## قالب رویداد (نسخهٔ ۱)
`{id, v:1, type, ts, topicId, activityId, data, private}` — انواع: study_started, focus_session_started/completed/aborted, pqrst_completed, quiz_submitted, review_added, review_completed, plan_updated, ui_event.

## زمان‌بند مرور
فعلاً فقط `ladder-v1` (فاصله‌های ثابت ۱،۳،۷،۱۴،۳۰،۶۰ روز)، نه FSRS/SM-2. الگوریتم جدید با `registerScheduler({name,firstDue,next})` اضافه می‌شود.

## حریم خصوصی
`exportForShare` بدون رضایت صریح (`setPrivacy`) رد می‌شود و حتی با رضایت فقط آمار تجمیعی بدون عنوان مباحث می‌دهد. رکوردهای `private:true` در پشتیبان نمی‌آیند.

## آزمون
`node tests/run-node.js` یا باز کردن `tests/core.test.html` از طریق یک سرور محلی.