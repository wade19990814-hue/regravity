<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>بدّل النماذج في Google Antigravity وتابع عملك من أدوات أخرى وانقل القرارات المهمة إلى محادثة جديدة.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="تنزيل أحدث إصدار من Regravity لنظام Windows x64"></a>
    <a href="#إضافة-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="الإصدارات على GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="تم اختباره مع Antigravity App 2.42.0">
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
      <strong><a href="#إضافة-antigravity">انسخ ملخص Codex إلى محادثة جديدة</a></strong><br>
      <sub>الإضافة · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="انسخ ملخص Codex إلى محادثة جديدة"></a><br>
      <strong><a href="#عناصر-التحكم-في-المحادثة">ابدأ محادثة بالمحتوى المثبّت فقط</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="نافذة دبابيس الرسائل مع الحقن الدائم أو للدور التالي ودبوس مخصص ومحادثة جديدة بالدبابيس"></a>
    </td>
  </tr>
</table>

## البدء السريع

يتوفّر Regravity بصيغتين تعملان بشكل مستقل أو معًا:
- **[إضافة Antigravity](#إضافة-antigravity) (لأنظمة Windows / macOS / Linux، إصدار Antigravity 2.39+)** — تعمل مباشرةً داخل Antigravity دون تعديل العميل، فتواصل العمل تلقائيًا عبر التحديثات.
- **`regravity.exe` (لنظام Windows x64)** — نافذة إعداد محمولة لترجمة الواجهة، وعناصر التحكم في المحادثة، وتبديل حسابات Google، والنماذج الخارجية، وأدوات الجلسات والشبكة المدمجة. يمكنك إغلاقها بعد تطبيق إعداداتك.

[نزّل regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) وشغّله مباشرةً (تتوفر 19 لغة لنافذة الإعداد من القائمة أسفل اليسار):

1. **تحقّق من مجلد التثبيت.** استخدم **تغيير الموقع** إذا كان Antigravity مثبّتًا في مسار مخصص.
2. **اختر اللغة والميزات.** اختر لغة من **اللغة** (أو أبقِ على الإنجليزية) وفعّل الخيارات التي تريدها ضمن **الميزات**. تقتصر الترجمة على نصوص الواجهة ولا تمس مطالباتك أو سجل المحادثات أبدًا.
3. **اخرج من Antigravity وطبّق الإعدادات.** احفظ عملك، وأغلق Antigravity تمامًا، ثم انقر على **تطبيق التغييرات**. بمجرد إعادة فتح Antigravity يمكنك إغلاق Regravity.

> [!WARNING]
> إذا كان Antigravity يتصغّر إلى علبة النظام عند إغلاقه، فأخرجه منها أولًا. قد يؤدي **فرض الإنهاء ثم إعادة المحاولة** إلى قطع الجلسات النشطة وفقدان التعديلات غير المحفوظة.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="نافذة إعداد Regravity تعرض Antigravity v2.42.0 والتنقل الجانبي واختيار الصينية المبسطة"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="لوحة مقاييس الجلسة والحصة المتبقية للنماذج فوق الحلقة بجانب محدد النموذج"></a>
</p>

<p align="center"><sub>نافذة الإعداد على Antigravity 2.42.0 · مقاييس الجلسة وحصص النماذج</sub></p>

## عناصر التحكم في المحادثة

| الميزة | وظيفتها |
| --- | --- |
| **مقاييس الجلسة** | مرّر المؤشر فوق الحلقة بجانب محدد النموذج لعرض حصص الـ 5 ساعات والحصص الأسبوعية ومواعيد إعادة الضبط واستهلاك السياق والسرعة وإصابات الذاكرة المؤقتة. |
| **شريط مستوى الاستدلال** | اضبط مستويات التفكير المدعومة مباشرةً من داخل محدد النموذج. |
| **شريط الحالة العائم** | تابع المهام في الخلفية وطلبات الموافقة المعلّقة من شريط مضغوط يظل دائمًا في المقدمة؛ انقر على أي صف للعودة مباشرةً إلى المحادثة. |
| **دبابيس الرسائل داخل المحادثة** | ثبّت الرسائل أو المقاطع المحددة أو الدبابيس المخصصة على شريط القفز للانتقال الدقيق إلى الفقرة؛ في لوحة الدبابيس انقر مرة واحدة على زر الحقن للدور التالي، وانقر مرة أخرى للحفاظ في كل دور، أو ابدأ محادثة جديدة بالدبابيس فقط. |
| **تذكير بعد ضغط السياق** | بعد ضغط محادثة طويلة، يستعيد تلقائيًا الأهداف الأخيرة والخطوات النشطة والقواعد المثبتة وسياق مساحة العمل في الجولة التالية. |
| **حواجز الأمان** | يطلب التأكيد قبل تشغيل أوامر طرفية مدمّرة أو الوصول إلى ملفات حساسة مثل `.env` والمفاتيح الخاصة. |

تُطبَّق الميزات الأربع الأولى معًا عند النقر على **تطبيق التغييرات**. أما **تذكير بعد ضغط السياق** و**حواجز الأمان** فتسري فورًا دون إعادة تشغيل، وتتجنّب التكرار تلقائيًا إذا فعّلت إضافة Antigravity أيضًا.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="شريط الحالة العائم في الوضع الفاتح مع الكبسولة المصغّرة وفي الوضع الداكن مع درج الإعدادات المباشر"></a>

## الحسابات والنماذج

> [!IMPORTANT]
> تستهدف الميزات التي تعدّل العميل (الترجمة وعناصر المحادثة وتبديل الحسابات والنماذج الخارجية) إصدارًا مُتحقّقًا منه على Windows — وهو حاليًا **Antigravity 2.42.0**. إذا كنت تعتمد عليها، فانتظر إصدارًا متوافقًا من Regravity قبل تحديث Antigravity. وتواصل أدوات القراءة فقط والإضافة العمل عبر تحديثات العميل.

- **حسابات Google**: سجّل الدخول داخل Antigravity، ثم انقر على **حفظ الحساب الحالي** في قسم **حسابات Google**. أضف حسابات أخرى لمقارنة الحصص جنبًا إلى جنب، وبدّل بينها عبر **تبديل وإعادة التشغيل** مع الحفاظ على المشاريع المحلية والسجل دون تغيير.
- **خدمات ChatGPT والخدمات المخصصة**: من **المزوّدون والنماذج** سجّل الدخول إلى ChatGPT، أو ابحث عن بوابات النماذج المحلية، أو أضف نقاط نهاية متوافقة مع OpenAI وAnthropic. اختر النماذج مباشرةً، واختبر الاتصالات، وفعّل **Fast mode** في نماذج ChatGPT المدعومة، واسمح بالتنفيذ عبر Orchestrator اختياريًا.
- **توجيه النماذج**: من **توجيه النماذج** اضبط **التبديل التلقائي للمحادثة الرئيسية** للانتقال تلقائيًا إلى نماذج احتياطية عند حدود الاستخدام أو الأخطاء، و**توجيه المهام الفرعية لتوفير الحصة** لإرسال مهام البحث للقراءة فقط أو عناوين وملخصات الخلفية إلى نماذج أخف دون مقاطعة محادثتك الرئيسية.
- **المفاتيح والخصوصية**: يمكن تعطيل أي مزوّد دون فقدان مفاتيحه أو النماذج التي اخترتها. ويعمل **إخفاء بيانات الحسابات** على حجب المسارات والحسابات والعناوين والسجلات قبل التقاط لقطات الشاشة.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="حسابات Google المحفوظة مع شارات ULTRA وPRO وFREE وحلقات الحصص حسب مجموعة النماذج"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="مفاتيح المزوّدين واختيار النماذج المدمج مع إخفاء بيانات الحسابات"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="لوحة توجيه النماذج مع التبديل التلقائي وتوجيه المهام الفرعية والنشاط المباشر"></a>
</p>

<p align="center"><sub>توجيه النماذج: تبديل تلقائي وتوفير للمهام الفرعية (فوري دون إعادة تشغيل)</sub></p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="تلميح Fast mode لنموذج GPT-6.2 Sol: سرعة مضاعفة 2× واستهلاك أعلى للحصة"></a><br>
        <sub>تلميح Fast mode لنموذج GPT-6.2 Sol: سرعة مضاعفة 2× واستهلاك أعلى للحصة</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="إعدادات Orchestrator: يتولى Gemini 4 Neon التخطيط ويتولى GPT-6.2 Sol التنفيذ"></a><br>
        <sub>إعدادات Orchestrator: يتولى Gemini 4 Neon التخطيط ويتولى GPT-6.2 Sol التنفيذ</sub>
      </p>
    </td>
  </tr>
</table>

## الجلسات والشبكة

هذه الأدوات للقراءة فقط وتعمل داخل `regravity.exe` دون تعديل Antigravity — أو داخل Antigravity نفسه عبر الإضافة أدناه.

- **استخدام الجلسات**: راجع إجمالي الرموز ونسبة إصابات الذاكرة المؤقتة وتكلفة API التقديرية والنشاط اليومي وتفصيل الاستهلاك حسب النموذج أو مساحة العمل وتنبيهات صحة الذاكرة المؤقتة.
- **الجلسات والملاحظات المحلية**: ابحث في المحادثات المحلية، بدّل عرض التفكير والأدوات، صدّر Markdown أو انقل الجلسات القديمة إلى سلة المحذوفات. تتيح صفحة **الملاحظات** المستقلة إنشاء ونسخ ملاحظات محلية (مع الوقت ومعرّف/عنوان الجلسة والمشروع)، وتحويل أي دبوس إلى ملاحظة بنقرة واحدة واستدعائها عبر Regravity Skill وMCP في Antigravity.
- **فحص الشبكة**: تحقّق من توجيه الوكيل/TUN ومناطق خروج IPv4/IPv6، وافحص قابلية الوصول إلى خدمات الذكاء الاصطناعي، وشغّل اختبار سرعة عند الطلب، وانسخ تقرير تشخيص مخفي البيانات الحساسة.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="أرشيف الجلسات المحلية في الوضع الداكن مع الإشارات المرجعية وكتلة التفكير ومفتاح الأدوات"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="صفحة الملاحظات المحلية بالوضع الداكن مع البحث ووسوم المشروع/الجلسة ومحتوى Markdown ونسخ وفتح الجلسة"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="لوحة استخدام الجلسات مع ملخص الرموز وخريطة النشاط الحرارية والاتجاه اليومي"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="فحص الشبكة يعرض الوكيل ومناطق خروج IPv4/IPv6 المخفية واختبار السرعة وتوفر خدمات الذكاء الاصطناعي"></a>
</p>

## إضافة Antigravity

لأنظمة **Windows وmacOS وLinux** (**Antigravity 2.39+** و**Node.js 22.5+**)، تضيف [`plugins/regravity`](../../plugins/regravity/README.md) تبويبات **الجلسات والملاحظات** و**الجلسات الخارجية** (Codex وClaude Code وCursor وOpenCode) و**الاستخدام** و**فحص الشبكة** و**الميزات** وأدوات قابلة للاستدعاء من المحادثة (بما في ذلك قراءة وحفظ العناصر المثبتة والملاحظات) مباشرةً إلى الشريط الجانبي واللوحة الجانبية في Antigravity دون تعديل العميل.

- **على Windows مع `regravity.exe`**: يمكنك تفعيل **الإضافة المرافقة والمهارة** مباشرةً من قسم **الميزات** (تفعيل اختياري؛ تُحفظ تعديلاتك المحلية دائمًا، والتحديث التلقائي للملفات غير المعدّلة اختياري).
- **التثبيت المستقل / macOS / Linux**: نزّل `regravity-plugin-v<version>.zip` من [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) وفك ضغطه في مجلد إضافات Antigravity، أو الصق الأمر أدناه في أي محادثة داخل Antigravity للتثبيت أو التحديث تلقائيًا:

```text
ثبّت (أو حدّث) إضافة Regravity لي: تحقّق من تثبيت Node.js 22.5+، واجلب مجلد plugins/regravity فقط من https://github.com/wadewu-ml/regravity إلى مجلد الإضافات العام لـ Antigravity (~/.gemini/config/plugins/regravity على macOS/Linux، و%USERPROFILE%\.gemini\config\plugins\regravity على Windows)، ونظّف الملفات المؤقتة ولا تعدّل ~/.gemini/config/config.json يدويًا. تأكّد من جاهزية الإضافة وخادم regravity_studio ثم أعطني رابط [Regravity](customization://regravity).
```

راجع **[دليل إضافة Regravity](../../plugins/regravity/README.md)** للتثبيت اليدوي والمقارنة مع `regravity.exe`.

## التحديث والاستعادة

- **التحديث**: تحقّق من **الإعدادات** عند ظهور النقطة الزرقاء، أو استبدل `regravity.exe`. وبعد أي تحديث لـ Antigravity، أعد فتح Regravity لاستعادة إعدادات اللغة والميزات السابقة بنقرة واحدة.
- **الاستعادة**: احفظ عملك واخرج من Antigravity ثم اختر **الإعدادات ← استعادة النسخة الأصلية**. احتفظ بالملف `resources/app.asar.clean-backup` في مكانه. ويمكن إيقاف الخطافات الفورية والإضافة المرافقة بشكل مستقل من **الميزات**.

<details>
<summary>أوامر PowerShell والبناء من المصدر واستكشاف الأخطاء</summary>

استبدل `en` بأي رمز لغة يعرضه الأمر `.\regravity.exe locales`.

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
