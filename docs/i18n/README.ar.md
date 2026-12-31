<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>تُحلّق Antigravity بعيدًا، ويعيدها Regravity إلى لغتك وتحت سيطرتك.</em></p>
  <p><strong>بدّل النماذج في Google Antigravity، وتابع عملك من Codex / Claude Code / Cursor / OpenCode، واحتفظ بالقرارات المهمة عبر المحادثات.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="تنزيل أحدث إصدار من Regravity لنظام Windows x64"></a>
    <a href="#إضافة-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="إضافة Antigravity متعددة المنصات دون تعديل العميل"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="الإصدارات على GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="تم اختباره مع Antigravity App 2.43.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="ترخيص MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <strong>العربية</strong> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[البدء السريع](#البدء-السريع) · [التحكم في المحادثة](#عناصر-التحكم-في-المحادثة) · [النماذج](#الحسابات-والنماذج) · [الجلسات](#الجلسات-والشبكة) · [الإضافة](#إضافة-antigravity) · [الاستعادة](#التحديث-والاستعادة)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#الحسابات-والنماذج">اختر Gemini أو ChatGPT أو Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="قائمة اختيار نموذج المحادثة وشريط مستوى الاستدلال"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#إضافة-antigravity">تابع جلسة Codex داخل Antigravity</a></strong><br>
      <sub>الإضافة · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="متابعة جلسة Codex في Antigravity عبر ملخص تسليم واضح"></a><br>
      <strong><a href="#عناصر-التحكم-في-المحادثة">انقل الدبابيس فقط إلى محادثة جديدة</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="نافذة دبابيس الرسائل مع الحقن الدائم أو للدور التالي ودبوس مخصص ومحادثة جديدة بالدبابيس"></a>
    </td>
  </tr>
</table>

## البدء السريع

اختر الصيغة المناسبة لمنصتك — فكلتاهما تتشاركان نفس الدبابيس والملاحظات المحلية، وتعملان معًا بسلاسة على Windows:

| الإعداد | المنصة | الأنسب لـ |
| --- | --- | --- |
| **[الإضافة دون تعديل العميل](#إضافة-antigravity)** | Windows / macOS / Linux (`Antigravity 2.39+`) | متابعة جلسات Codex / Claude Code / Cursor / OpenCode، وتصفح الجلسات والملاحظات المحلية، وتحليل الاستخدام، وفحص الشبكة، وخطافات تذكير الذاكرة والأمان، وأدوات المحادثة — وتواصل العمل عبر التحديثات دون أي تعديل على العميل. |
| **[تطبيق Windows (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 لغة لترجمة الواجهة، وحلقة الحصص، وشريط مستوى الاستدلال، ودبابيس الرسائل داخل المحادثة، وشريط الحالة العائم، والتبديل بين حسابات Google، وChatGPT والمزوّدين المخصصين، وتوجيه النماذج المباشر. |
| **التطبيق + الإضافة المرافقة** *(موصى به على Windows)* | Windows x64 | جميع عناصر التحكم الكاملة على Windows مع وصول مباشر عبر Skill + MCP إلى دبابيسك وملاحظاتك داخل المحادثة، مع منع تكرار الخطافات تلقائيًا. |

**على Windows (`regravity.exe`)**: [نزّل regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) وشغّله مباشرةً:

1. **تحقّق من مجلد التثبيت.** إذا كان Antigravity مثبّتًا في مسار مخصص، انقر على **تغيير الموقع**.
2. افتح **الميزات**. يقتصر تأثير زر **تفعيل الكل** على قسم **النماذج والجلسات**. اختر مؤشر الماوس من **تفضيلات الواجهة** أو احتفظ بمؤشر النظام. اختر لغة من **الترجمة المحسّنة** لتفعيل الترجمة. بالنسبة إلى اللغات الـ15 المدمجة، يُكمل Regravity ترجمة القوائم ومنطقة الإعلام ومربعات حوار النظام والنصوص المتبقية ويحسّن الصياغة ما دامت اللغة مطابقة للغة Antigravity. عند استخدام `ar`، `bg`، `hu`، أبقِ لغة Antigravity على **English**. تتبع اللوحات العائمة لغة الواجهة الحالية حتى عند تعطيل الترجمة. تبقى مدخلاتك وسجل المحادثات كما هي.
3. أغلق Antigravity تمامًا بما في ذلك أيقونته في منطقة الإعلام، ثم انقر على **تطبيق وإعادة التشغيل**. يمكنك إغلاق Regravity بعد إعادة فتح Antigravity. لا تتطلب إعدادات **يسري فورًا** إعادة التشغيل.

**متابعة العمل من أداة برمجة أخرى (على جميع المنصات)**: ثبّت [الإضافة دون تعديل العميل](#إضافة-antigravity)، وفعّل **الجلسات الخارجية** ضمن **الميزات**، ثم افتح **خارجي** لتصفح جلسات Codex أو Claude Code أو Cursor أو OpenCode المحلية للقراءة فقط. انقر على **إرفاق بالمحادثة** (أو افتح قائمة **`•••`** لاختيار **نسخ للمتابعة** / **محادثة جديدة** / **تصدير**؛ وتعرض البيئات التي لا تدعم الإرفاق زر **نسخ للمتابعة** مباشرةً) لإحضار ملخص تسليم نظيف إلى Antigravity.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · الميزات حسب الحاجة إلى إعادة التشغيل والترجمة المحسّنة ومؤشر الماوس"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="لوحة مقاييس الجلسة والحصة المتبقية للنماذج فوق الحلقة بجانب محدد النموذج"></a>
</p>

<p align="center"><sub>نافذة الإعداد على Antigravity 2.43.0 · مقاييس الجلسة وحلقة حصص النماذج</sub></p>

## عناصر التحكم في المحادثة

أبقِ الحصص ومستوى الاستدلال والقرارات الحاسمة ومهام الخلفية في متناول يدك أثناء المحادثة. فعّل هذه الخيارات ضمن **الميزات** في `regravity.exe`:

| الميزة | طريقة الاستخدام |
| --- | --- |
| **مقاييس الجلسة** | مرّر المؤشر فوق الحلقة بجانب محدد النموذج لمعرفة حصص الـ 5 ساعات والحصص الأسبوعية، ومواعيد إعادة الضبط، واستهلاك السياق، والسرعة، وإصابات الذاكرة المؤقتة. |
| **شريط مستوى الاستدلال** | افتح محدد النموذج واسحب الشريط للتبديل مباشرةً بين مستويات التفكير المدعومة. |
| **دبابيس الرسائل داخل المحادثة** | انقر على أيقونة الدبوس على أي رسالة (أو حدّد مقطعًا نصيًا) لتثبيته على شريط القفز الجانبي؛ افتح لوحة الدبابيس للانتقال إلى الفقرة بالضبط، أو انقر على `+` لإنشاء دبوس مخصص، أو انقر على **حقن** مرة واحدة لخيار **الدور التالي 1×** ومرة أخرى لخيار **دائمًا**، أو انقر على **محادثة جديدة بالدبابيس** لنقل دبابيسك فقط إلى محادثة جديدة. |
| **شريط الحالة العائم** | أبقِ شريطًا مضغوطًا ظاهرًا دائمًا في المقدمة أثناء عملك في نوافذ أخرى؛ انقر على أي مهمة أو طلب موافقة معلّق للعودة مباشرةً إلى تلك المحادثة. |
| **تذكير بعد ضغط السياق** | يعمل فورًا دون إعادة تشغيل: بعد ضغط محادثة طويلة، يستعيد تلقائيًا الأهداف الأخيرة والخطوات النشطة والقواعد المثبتة في الدور التالي. |
| **حواجز الأمان** | يعمل فورًا دون إعادة تشغيل: يطلب التأكيد قبل تنفيذ أوامر طرفية مدمّرة أو الوصول إلى ملفات `.env` والمفاتيح الخاصة. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="شريط الحالة العائم في الوضع الفاتح مع الكبسولة المصغّرة وفي الوضع الداكن مع درج الإعدادات المباشر"></a>

## الحسابات والنماذج

أدِر عدة حسابات Google، واربط اشتراكات ChatGPT أو واجهات API المتوافقة مع OpenAI/Anthropic، واضبط التبديل الاحتياطي التلقائي أو التوجيه الموفّر للتكلفة من مساحة عمل واحدة.

> [!IMPORTANT]
> تستهدف الميزات التي تعدّل العميل (الترجمة وعناصر المحادثة وتبديل الحسابات والنماذج الخارجية) إصدارًا مُتحقّقًا منه على Windows — وهو حاليًا **Antigravity 2.43.0**. وتواصل أدوات القراءة فقط والإضافة العمل عبر تحديثات العميل.

- **حسابات Google**: سجّل الدخول داخل Antigravity، ثم انقر على **حفظ الحساب الحالي** ضمن **حسابات Google**. احفظ عدة حسابات لمقارنة الحصص المباشرة جنبًا إلى جنب، وبدّل بينها عبر **تبديل وإعادة التشغيل** دون فقدان المشاريع المحلية أو السجل.
- **خدمات ChatGPT والخدمات المخصصة**: ضمن **المزوّدون والنماذج**، سجّل الدخول إلى ChatGPT، أو ابحث عن بوابات النماذج المحلية، أو أضف نقاط نهاية متوافقة مع OpenAI/Anthropic. اختر النماذج مباشرةً، واختبر الاتصالات، وفعّل **Fast mode**، وفعّل التنفيذ عبر Orchestrator اختياريًا.
- **توجيه النماذج**: ضمن **توجيه النماذج**، فعّل **التبديل التلقائي للمحادثة الرئيسية** للانتقال تلقائيًا إلى نماذج احتياطية عند حدود الاستخدام أو الأخطاء، و**توجيه المهام الفرعية لتوفير التكلفة** لإرسال مهام البحث للقراءة فقط أو استدعاءات العناوين والملخصات إلى نماذج أخف. تُحفظ التغييرات فورًا دون إعادة تشغيل Antigravity.
- **قناع الخصوصية**: فعّل **إخفاء بيانات الحسابات** في أسفل اليسار قبل التقاط لقطات الشاشة لحجب المسارات والحسابات وعناوين الخدمات والسجلات.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="حسابات Google المحفوظة مع شارات ULTRA وPRO وFREE وحلقات الحصص حسب مجموعة النماذج"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="مفاتيح المزوّدين واختيار النماذج المدمج مع إخفاء بيانات الحسابات"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="لوحة توجيه النماذج مع التبديل التلقائي وتوجيه المهام الفرعية والنشاط المباشر"></a>
</p>

<p align="center"><sub>توجيه النماذج: التبديل التلقائي للمحادثة الرئيسية وتوجيه المهام الفرعية الموفّر (فوري دون إعادة تشغيل)</sub></p>

<details>
<summary>لقطات Fast mode ومحدد نماذج Orchestrator</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="تلميح Fast mode لنموذج GPT-6.2 Sol: سرعة مضاعفة 2× واستهلاك أعلى للحصة"></a><br>
        <sub>تلميح Fast mode لنموذج GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="إعدادات Orchestrator: يتولى Gemini 4 Neon التخطيط ويتولى GPT-6.2 Sol التنفيذ"></a><br>
        <sub>Orchestrator: يتولى Gemini 4 Neon التخطيط، ويتولى GPT-6.2 Sol التنفيذ</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## الجلسات والشبكة

تعمل هذه الأدوات دون تعديل Antigravity — داخل `regravity.exe` أو مباشرةً داخل Antigravity عبر الإضافة أدناه.

- **الجلسات**: ابحث بالنص الكامل في المحادثات المحلية، وبدّل إظهار كتل التفكير واستدعاءات الأدوات، وانسخ ملخصات التسليم، وصدّر بصيغة Markdown، أو انقل الجلسات القديمة بأمان إلى سلة المحذوفات في النظام.
- **الملاحظات المحلية**: انتقل إلى صفحة **الملاحظات** الفرعية لإنشاء ملاحظات Markdown قابلة لإعادة الاستخدام والبحث فيها وتعديلها ونسخها (مع الطابع الزمني والجلسة المصدر والمشروع)، وحوّل أي عنصر مثبّت إلى ملاحظة بنقرة واحدة (**حفظ كملاحظة**)، ودع Antigravity يقرأ الملاحظات أو يحفظها داخل المحادثة عبر Regravity Skill.
- **استخدام الجلسات**: راجع إجمالي الرموز ونسبة إصابات الذاكرة المؤقتة وتكلفة API التقديرية وخريطة النشاط اليومي الحرارية وتفصيل الاستهلاك حسب النموذج أو مساحة العمل وتنبيهات صحة الذاكرة المؤقتة.
- **فحص الشبكة**: تحقّق من توجيه الوكيل وTUN وبيانات الخروج عبر **IPv4 / IPv6** (المنطقة ومزوّد الخدمة وASN) وإمكانية الوصول إلى Antigravity وخدمات الذكاء الاصطناعي. قارن عناوين الخروج لدى ChatGPT وClaude وCloudflare، وافحص تسرّب **UDP/STUN وDNS/ECS لدى المحلّل الصاعد** عند الطلب، أو اختبر السرعة وانسخ تقريرًا منزوع البيانات الحساسة. عند تحديد وكيل، يُتخطّى فحص DNS للنظام وفحص UDP. قد يكشف فحص STUN الاختياري عبر IPv4 عنوان IP العام ولا يختبر WebRTC في المتصفّح. عدم تلقّي رد لا يحسم النتيجة.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="أرشيف الجلسات المحلية في الوضع الداكن مع الإشارات المرجعية وتبويب الملاحظات وكتلة التفكير ومفتاح الأدوات"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="صفحة الملاحظات المحلية بالوضع الداكن مع البحث ووسوم المشروع/الجلسة ومحتوى Markdown ونسخ وفتح الجلسة"></a>
</p>

<p align="center"><sub>أرشيف الجلسات والملاحظات المحلية المستقلة (تحويل الدبوس إلى ملاحظة بنقرة واحدة مع إتاحة الوصول عبر Skill)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="ملخص الرموز والاتجاه اليومي والاستخدام حسب النموذج"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="فحص الشبكة يعرض الوكيل ومناطق خروج IPv4/IPv6 المخفية واختبار السرعة وتوفر خدمات الذكاء الاصطناعي"></a>
</p>

<p align="center"><sub>تحليل استخدام الجلسات · فحص الشبكة واختبار السرعة</sub></p>

## إضافة Antigravity

- **على Windows مع `regravity.exe`**: هذا هو **جسر Skill + MCP** الذي يتيح لـ Antigravity البحث في **دبابيس المحادثة** (بما فيها الدبابيس غير المحقونة) و**الملاحظات المحلية** وقراءتها وتحديثها مباشرةً داخل المحادثة. فعّل **إضافة Regravity المرافقة (Skill + MCP)** ضمن **الميزات** (أو انقر على **تثبيت Skill وMCP** داخل **الجلسات ← الملاحظات**). تتزامن ملفات الإضافة غير المعدّلة تلقائيًا عند تحديث Regravity، بينما تُحفظ أي تعديلات محلية حتى تختار استبدالها (مع نسخة احتياطية في سلة المحذوفات).
- **على macOS / Linux / التثبيت دون تعديل العميل** (**Antigravity 2.39+** و**Node.js 22.5+**): تعمل [`plugins/regravity`](../../plugins/regravity/README.md) بشكل مستقل كنسخة كاملة دون تعديل العميل (شريط جانبي من 5 تبويبات + خطافات خلفية + Skill/MCP). نزّل `regravity-plugin-v<version>.zip` من [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) وفك ضغطه في مجلد إضافات Antigravity، أو الصق الأمر أدناه في أي محادثة داخل Antigravity للتثبيت أو التحديث تلقائيًا:

```text
ثبّت (أو حدّث) إضافة Regravity لي: تحقّق من تثبيت Node.js 22.5+، واجلب مجلد plugins/regravity فقط من https://github.com/wadewu-ml/regravity إلى مجلد الإضافات العام لـ Antigravity (~/.gemini/config/plugins/regravity على macOS/Linux، و%USERPROFILE%\.gemini\config\plugins\regravity على Windows)، ونظّف الملفات المؤقتة ولا تعدّل ~/.gemini/config/config.json يدويًا. تأكّد من جاهزية الإضافة وخادم MCP regravity_studio ثم أعطني رابط [Regravity](customization://regravity).
```

بعد التفعيل، يمكنك أن تطلب من Antigravity مباشرةً داخل المحادثة: *"ابحث في ملاحظاتي المحلية عن تصميم المصادقة"*، أو *"احفظ هذا القرار كملاحظة محلية"*، أو *"ثبّت هذه القاعدة في الجلسة الحالية"*، أو *"افحص اتصال الشبكة بخدمات الذكاء الاصطناعي"*. راجع **[دليل إضافة Regravity](../../plugins/regravity/README.md)** للتثبيت اليدوي ومقارنة الميزات.

## التحديث والاستعادة

- **التحديث**: تحقّق من **الإعدادات** عند ظهور النقطة الزرقاء، أو استبدل `regravity.exe`. وبعد أي تحديث لـ Antigravity، أعد فتح Regravity لاستعادة لغتك وميزاتك بنقرة واحدة.
- **الاستعادة**: اخرج من Antigravity واختر **الإعدادات ← استعادة النسخة الأصلية** (احتفظ بالملف `resources/app.asar.clean-backup` في مكانه). ويمكن تعطيل الخطافات الفورية والإضافة المرافقة بشكل مستقل ضمن **الميزات**.

<details>
<summary>أوامر CLI والبناء من المصدر واستكشاف الأخطاء</summary>

احذف `--locale` للاحتفاظ بإعداد الترجمة الحالي. استخدم `--locale en` لمتابعة لغة Antigravity أو اختر حزمة من القائمة التي يعرضها `.\regravity.exe locales`.

| المهمة | الأمر |
| --- | --- |
| عرض اللغات | `.\regravity.exe locales` |
| تطبيق اللغة العربية | `.\regravity.exe apply --locale ar` |
| تطبيق عناصر المحادثة | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| تفعيل / تعطيل النماذج | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| خطاف تذكير بعد الضغط | `.\regravity.exe rehydrate --enable` / `--disable` |
| الإضافة المرافقة | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| الحالة / التشخيص / الاستعادة | `.\regravity.exe status` / `doctor` / `restore` |

- **البناء من المصدر** (Windows، وPowerShell 7، وGo 1.26.3+، وWails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.
- **غياب WebView2 عند بدء التشغيل**: ثبّت [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) ثم أعد تشغيل `regravity.exe`.

</details>

---

## إخلاء المسؤولية

1. هذا مشروع غير رسمي يصونه المجتمع، وليس تابعًا لشركة Google أو Antigravity ولا معتمدًا أو مرخصًا منهما.
2. تعود ملكية العلامة التجارية Google Antigravity والعلامات التجارية ذات الصلة إلى أصحابها المعنيين.
3. تُقدَّم هذه الأداة للاستخدام الشخصي والتعليمي فقط؛ يُرجى الالتزام بشروط الخدمة الخاصة بالبرمجيات ذات الصلة.

[ترخيص MIT](../../LICENSE) · [مصادر الترجمة والتراخيص](../../assets/patches/TRANSLATION-NOTICES.txt)
