<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="أيقونة Regravity">
  <h1>Regravity</h1>
  <p>أداة محمولة لنظام Windows لتطوير تجربة <strong>Google Antigravity</strong>: 18 حزمة ترجمة، مقاييس الجلسة وحصص النماذج، شريط مستوى الاستدلال، تبديل حسابات Google، ونماذج ChatGPT أو الخدمات المتوافقة مع OpenAI. تدعم نافذة الإعدادات 19 لغة.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="تنزيل الإصدار المستقر لنظام Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="الإصدارات على GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.37.0_tested-18181B?style=flat" alt="تم اختباره مع Antigravity 2.37.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="ترخيص MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <strong>العربية</strong> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

## بدء الاستخدام

اختر **العربية** من قائمة اللغات أعلى نافذة Regravity لتغيير لغة الأداة نفسها.

1. افتح `regravity.exe`. إذا كان المسار غير صحيح، فاضغط **تغيير الموقع** واختر المجلد الذي يحتوي على `Antigravity.exe`.
2. في قسم **لغة Antigravity** اختر **العربية**. يمكنك تفعيل مقاييس الجلسة وشريط مستوى الاستدلال عند الحاجة. تعمل الميزتان أيضًا مع الواجهة الإنجليزية.
3. احفظ عملك واخرج من Antigravity ثم اضغط **تطبيق التغييرات**. بعد إعادة فتح Antigravity يمكنك إغلاق Regravity.

> [!WARNING]
> يؤدي فرض الإغلاق إلى قطع الجلسات الجارية، وقد تفقد التعديلات غير المحفوظة.

<p align="center"><a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="نافذة الإعدادات"></a></p>

## حصص النماذج ومقاييس الجلسة ومستوى الاستدلال

عند توفر مساحة كافية بجوار محدد النموذج، يتمدد المؤشر ليعرض حصة النموذج الحالي وسرعة البث. مرّر المؤشر فوقه لعرض حصص Google المتبقية بحسب مجموعة النماذج، وفوق أي نسبة لمعرفة موعد إعادة ضبطها بالتوقيت المحلي. بعد استدعاء النموذج، يعرض كل جزء من المحادثة استخدام السياق وسرعة البث والسرعة الإجمالية بما فيها رموز الاستدلال ونسبة إصابات ذاكرة التخزين المؤقت وزمن ظهور أول رمز. انقر لتثبيت لوحة التفاصيل أو إغلاقها. اختر **تلقائي** أو **الحلقة فقط** من زر أعلى اللوحة.

<p align="center"><a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="420" alt="حصص النماذج"></a></p>

في النماذج المدعومة يظهر شريط مستوى الاستدلال فوق خيار عرض الاستخدام في قائمة النموذج. اسحب المقبض ثم اتركه لتطبيق المستوى؛ يزداد المستوى باتجاه اليمين.

<p align="center"><a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="310" alt="مستوى الاستدلال المرتفع"></a> <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="310" alt="أعلى مستوى للاستدلال"></a></p>

## التحديث والاستعادة

- إذا غيّر تحديث Regravity الترجمات أو الميزات الإضافية، فاضغط على **إعادة التطبيق** لاستخدام التغييرات. إذا أزال تحديث Antigravity التخصيصات، فتحقق من توافق الإصدار وأعد تطبيق الإعدادات.
- تشير نقطة زرقاء على قائمة **···** إلى توفر تحديث. يمكنك البحث عنه يدويًا من القائمة أو تعطيل البحث التلقائي من نافذة **حول**. إذا تعذر التحديث من داخل التطبيق، فنزّل [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) وأغلق Regravity، ثم استبدل الملف التنفيذي القديم. ستبقى إعداداتك محفوظة.
- لاستعادة النسخة الرسمية الأصلية، اخرج من Antigravity واختر **استعادة النسخة الأصلية** من قائمة **···**.

> [!IMPORTANT]
> احتفظ بملف `resources/app.asar.clean-backup` الذي يُنشأ عند التطبيق الأول لتتمكن من استعادة النسخة الأصلية.

### استعادة السياق بعد الضغط

يؤدي تبديل **استعادة السياق بعد الضغط** في Regravity إلى تطبيق الإعداد فورًا دون الحاجة إلى **تطبيق التغييرات** أو إعادة تشغيل Antigravity:

- **خطاف غير تدخلي واختيار تلقائي لبيئة التشغيل** — يختار تلقائيًا بيئة تشغيل محلية متاحة بالترتيب `Node.js → Python 3 → PowerShell`، ويكتب السكربت المساعد ويدمج المدخل `regravity-compact-rehydrate` (`PreInvocation`) داخل `~/.gemini/config/hooks.json` مع الحفاظ على أي خطافات مخصصة أخرى. يؤدي إيقاف المفتاح إلى إزالة المدخل والسكربت معًا (تستعيد **استعادة النسخة الأصلية** ملف التطبيق فقط ولا تمس `hooks.json`).
- **حقن مرة واحدة لكل عملية ضغط جديدة** — تُعيد الجولات العادية `{}` فورًا بأقل عبء ممكن. ولا يتم الحقن إلا مرة واحدة عند رصد حدث ضغط جديد في سجل المحادثة عبر ملخص موجز (الطلب الأولي وأحدث طلبات المستخدم، الملفات المعدّلة والمقروءة حديثًا، وأهم الإجراءات الأخيرة)، مع تخطي عمليات الضغط القديمة السابقة للتفعيل.
- **إخفاء الأسرار وتفعيل اختياري** — تُخفى بيانات الاعتماد الشائعة تلقائيًا (مثل رموز Bearer ومفاتيح API والمفاتيح الخاصة) قبل الحقن مع تقييد الحجم الأقصى (16 كيلوبايت افتراضيًا). يمكنك تركه متوقفًا إذا كان الضغط الأصلي كافيًا لك، وتفعيله عند فقدان القيود المبكرة أو إعادة البحث عن الملفات في المحادثات الطويلة.

### المزوّدون والنماذج

افتح **المزوّدون والنماذج** في Regravity وفعّل الميزة لـ Antigravity 2.37.0 على Windows x64:

- **حسابات Google واشتراك ChatGPT** — سجّل الدخول إلى Google داخل Antigravity، ثم اختر **حفظ الحساب الحالي** في Regravity. اختر **التبديل وإعادة التشغيل** لاستخدام حساب محفوظ. بالنسبة إلى ChatGPT، سجّل الدخول عبر المتصفح الافتراضي أو انسخ الرابط إلى متصفح آخر على الجهاز؛ تشترك جميع حسابات Google في المشاريع المحلية وسجل المحادثات. حدّد نماذج ChatGPT في **النماذج** وطبّقها مرة واحدة للتبديل بينها في الدردشة، ويمكن تفعيل تنفيذ Orchestrator عبر GPT مع التخطيط بـ Neon لمن يملك صلاحية Orchestrator. ولإضافة حساب Google آخر، اختر **إضافة حساب Google** لحفظ الحساب الحالي وإعادة تشغيل Antigravity إلى شاشة تسجيل الدخول، ثم سجّل الدخول هناك. يحفظ Regravity الحساب الجديد تلقائيًا.
- **خدمات مخصصة متوافقة مع OpenAI** — من **المزوّدون ← الخدمات المخصصة** أدخل الاسم وعنوان API الأساسي، وأضف مفتاح API فقط إذا كانت الخدمة تتطلب مصادقة (يمكن تركه فارغًا للخدمات دون مصادقة)، واختر **Chat Completions** (افتراضي) أو **Responses** (تدعم البوابات المحلية مثل Magpie عناوين مثل `http://127.0.0.1:3425/v1`). اجلب القائمة أو أضف معرّف النموذج يدويًا، ويمكن من **إعدادات النموذج** اختبار النص والأدوات أو ضبط نافذة السياق (8,192 رمزًا افتراضيًا). ولمن يملك صلاحية Orchestrator يمكن أيضًا تفعيل خيار استخدام نماذج الخدمات المخصصة للتنفيذ في Orchestrator بشكل مستقل مع التأكد من نافذة السياق في **إعدادات النموذج**.
- **مفاتيح مستقلة، الوضع السريع وإخفاء الخصوصية** — لكل من ChatGPT وكل خدمة مخصصة مفتاح مستقل. تبدأ الخدمة المضافة حديثًا معطّلة وتصبح قيد الانتظار بعد اختيار أول نموذج لها؛ اضغط **تطبيق وإعادة التشغيل** لتفعيل التغييرات أو **إلغاء التغييرات** لتجاهلها. إيقاف المزوّد يخفي نماذجه مع الاحتفاظ بالحسابات والمفاتيح والاختيارات وإعدادات منفّذ Orchestrator. للنماذج المدعومة من ChatGPT، انقر أيقونة البرق بجانب الاسم لتبديل **الوضع السريع** (يستهلك قدرًا أكبر من حصة الاشتراك؛ يُحفظ لكل حساب ونموذج بشكل مستقل عن مستوى الاستدلال)، ويتوفر خيار إخفاء تفاصيل الحسابات في الأعلى.
- **توجيه البيانات، تبديل الحسابات والتنظيف** — عند استخدام نماذج الاشتراك أو الخدمات المخصصة، يُرسل سجل المحادثة والكود ذو الصلة ونتائج الأدوات إلى OpenAI أو الخدمة المختارة بحسابها/مفتاحها. يطلب تبديل حساب ChatGPT تأكيدًا ويُطبَّق دون إعادة تشغيل (وتعود نتائج الأدوات الجارية إلى الحساب الذي طلبها)، بينما يستخدم تبديل حساب Google زر **التبديل وإعادة التشغيل**. يحتفظ التعطيل أو الاستعادة بالمدخلات المحلية: أزل ChatGPT من Regravity لفصله؛ ولا يمكن إزالة حساب Google الافتراضي، وإنما تُزال حسابات Google الإضافية غير النشطة فقط من Regravity بعد تسجيل الخروج في Antigravity والانتقال لحساب آخر.

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="مفاتيح المزوّدين مع إخفاء بيانات الحسابات"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="اختيار عدة نماذج للمحادثة"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="قائمة نماذج المحادثة وشريط ضبط مستوى الاستدلال"></a><br>
        <sub>قائمة نماذج المحادثة وشريط ضبط مستوى الاستدلال</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="يوضح تلميح الوضع السريع لنموذج GPT-6.2 Sol أن السرعة مضاعفة واستهلاك الحصة أعلى"></a><br>
        <sub>يوضح تلميح الوضع السريع لنموذج GPT-6.2 Sol أن السرعة مضاعفة واستهلاك الحصة أعلى</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="إعدادات Orchestrator: يتولى Gemini 4 Neon التخطيط ويتولى GPT-6.2 Sol التنفيذ"></a><br>
        <sub>إعدادات Orchestrator: يتولى Gemini 4 Neon التخطيط ويتولى GPT-6.2 Sol التنفيذ</sub>
      </p>
    </td>
  </tr>
</table>

## PowerShell

نفّذ الأوامر التالية من المجلد الذي يحتوي على `regravity.exe`.

تضبط أوامر تفعيل المزوّدين وتعطيلهم أيضًا لغة واجهة Antigravity على الإنجليزية. للإبقاء على العربية، استبدل الرمز `en` بالرمز `ar`.

```powershell
.\regravity.exe locales
.\regravity.exe apply --locale ar
.\regravity.exe apply --locale en --session-metrics
.\regravity.exe apply --locale en --effort-slider
.\regravity.exe apply --locale en --account-models
.\regravity.exe apply --locale en --account-models=false
.\regravity.exe rehydrate --enable
.\regravity.exe rehydrate --disable
.\regravity.exe doctor
.\regravity.exe status
.\regravity.exe restore
.\regravity.exe --help
```

للبناء على Windows تحتاج إلى PowerShell 7 وGo 1.26.3 أو أحدث وأداة Wails v2 CLI. نفّذ `.\build.ps1 -Target gui` من مجلد المشروع. ستجد البرنامج في `build/bin/regravity.exe`.

إذا ظهرت رسالة تفيد بعدم وجود WebView2، فثبّت [بيئة تشغيل Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) ثم أعد فتح Regravity.

## الترخيص

Regravity مشروع مستقل يديره المجتمع، ولا تربطه علاقة رسمية بـ Google أو Antigravity ولا يحظى باعتمادهما. تعود العلامات التجارية إلى أصحابها. الأداة مخصصة للاستخدام الشخصي والتعليمي وفق شروط البرامج المعنية.

[ترخيص MIT](../../LICENSE)
