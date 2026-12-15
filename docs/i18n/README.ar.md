<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>تُحلّق Antigravity بعيدًا، ويعيدها Regravity إلى لغتك وتحت سيطرتك.</em></p>
  <p>مجموعة تحسينات لـ <strong>Google Antigravity</strong>: أداة سطح مكتب لنظام Windows توفر 18 ترجمة للواجهة ومؤشرات الحصص وشريط جهد التفكير والشريط العائم وتبديل الحسابات والنماذج الخارجية وتوجيهها — بالإضافة إلى إضافة مجانية التعديل عبر الأنظمة للجلسات والاستخدام وفحص الشبكة وحواجز الأمان.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="تنزيل أحدث إصدار من Regravity لنظام Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="الإصدارات على GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="تم اختباره مع Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="ترخيص MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <strong>العربية</strong> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[البدء السريع](#البدء-السريع) · [التحكم في المحادثة](#عناصر-التحكم-في-المحادثة) · [النماذج](#الحسابات-والنماذج) · [الجلسات](#الجلسات-والشبكة) · [الإضافة](#إضافة-antigravity) · [الاستعادة](#التحديث-والاستعادة) · [سطر الأوامر](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="قائمة اختيار نموذج المحادثة وشريط مستوى الاستدلال"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="لوحة مقاييس الجلسة والحصة المتبقية للنماذج فوق الحلقة بجانب محدد النموذج"></a>
</p>

<p align="center"><sub>قائمة اختيار نموذج المحادثة وشريط مستوى الاستدلال · مقاييس الجلسة وحصص النماذج</sub></p>

## البدء السريع

> [!TIP]
> **طريقتان لاستخدام Regravity (كلٌّ على حدة أو معًا دون أي تعارض):**
> - **أداة سطح المكتب `regravity.exe` (لنظام Windows x64، أدناه)** — تطبّق تحسينات العميل مرة واحدة (18 ترجمة للواجهة، حلقة الحصص في المحادثة، شريط مستوى الاستدلال، الشريط العائم، تبديل حسابات Google، والنماذج الخارجية مع التوجيه)، إلى جانب أدوات الجلسات والشبكة المستقلة. يمكنك إغلاقها بعد التطبيق.
> - **[إضافة Regravity](#إضافة-antigravity) (لأنظمة Windows / macOS / Linux، إصدار Antigravity 2.39+)** — إضافة بدون تعديل ملفات العميل تعمل مباشرةً داخل الشريط الجانبي واللوحة الجانبية في Antigravity (الجلسات، الاستهلاك وصحة الذاكرة المؤقتة، فحص الشبكة والسرعة، أدوات الوكيل، تذكير بعد الضغط وحواجز الأمان) وتستمر تلقائيًا بعد تحديثات العميل.

[نزّل regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) لنظام **Windows x64** وشغّله مباشرةً دون تثبيت. تدعم نافذة الإعداد 19 لغة (يمكن التبديل بينها من أسفل اليسار).

1. **تحقّق من مجلد التثبيت.** عند الحاجة، استخدم **تغيير الموقع** لاختيار المجلد الذي يحتوي على `Antigravity.exe`.
2. **اختر إعداداتك.** اختر إحدى لغات الترجمة الـ 18 ضمن **اللغة**، أو أبقِ على الإنجليزية. وضمن **الميزات** فعّل فقط الأدوات التي تريدها. لا تمس الترجمة مطالباتك ولا سجل المحادثات.
3. **احفظ عملك** واخرج من Antigravity، ثم انقر على **تطبيق التغييرات**. بعد إعادة فتح Antigravity يمكنك إغلاق Regravity.

> [!WARNING]
> إذا بقي Antigravity يعمل في علبة النظام (System Tray)، فأغلقه من هناك. قد يؤدي **فرض الإنهاء ثم إعادة المحاولة** إلى قطع الجلسات الجارية وفقدان التعديلات غير المحفوظة.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="نافذة إعداد Regravity تعرض Antigravity v2.40.0 والتنقل الجانبي واختيار الصينية المبسطة"></a>
</p>

<p align="center"><sub>نافذة الإعداد على Antigravity 2.40.0</sub></p>

## عناصر التحكم في المحادثة

| فعّل من قسم الميزات | كيفية الاستخدام |
| --- | --- |
| **مقاييس الجلسة** | مرّر المؤشر فوق الحلقة بجانب قائمة النماذج لعرض حصص الـ 5 ساعات والحصص الأسبوعية ومواعيد إعادة الضبط. وبعد أول استدعاء يمكنك متابعة استهلاك السياق والسرعة وإصابات الذاكرة المؤقتة وزمن أول رمز. |
| **شريط مستوى الاستدلال** | افتح قائمة اختيار النموذج، واسحب المؤشر إلى مستوى مدعوم ثم افلته للتطبيق. |
| **شريط الحالة العائم** | تابع المحادثات في الخلفية وطلبات الموافقة، وانقر على أي صف للعودة إلى المحادثة. يمكنك طي الشريط أو ضبط الشفافية والتنبيه الصوتي من درج الإعدادات المدمج. |
| **تذكير بعد ضغط السياق** | بعد ضغط محادثة طويلة، تضيف الجولة التالية ملخصًا لمرة واحدة يشمل الطلبات والخطوات النشطة والأخطاء الأخيرة والملفات وحالة Git المتاحة. |

تُعدّل الخيارات الثلاثة الأولى ملف `app.asar` عند النقر على **تطبيق التغييرات**. أما **تذكير بعد ضغط السياق** فيسري فورًا دون إعادة تشغيل: يسجّل خطاف `PreInvocation` في `~/.gemini/config/hooks.json` (باستخدام Node.js أو Python 3 أو PowerShell) ويصفّي الأسرار الشائعة بحد 16 KiB (اتركه متوقفًا إذا فضّلت عدم إدراج تفاصيل مساحة العمل). وعند تثبيت [إضافة Regravity](#إضافة-antigravity) أيضًا، يتشارك الاثنان الحالة لمنع التكرار تلقائيًا.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="شريط الحالة العائم في الوضع الفاتح مع الكبسولة المصغّرة وفي الوضع الداكن مع درج الإعدادات المباشر"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="قائمة اختيار النموذج مع ضبط مستوى الاستدلال على High"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="قائمة اختيار النموذج مع ضبط مستوى الاستدلال على Max"></a>
</p>

<p align="center"><sub>مقارنة بين مستويي الاستدلال المرتفع والأقصى</sub></p>

## الحسابات والنماذج

> [!IMPORTANT]
> تتطلّب الميزات التي تعدّل العميل (ترجمة الواجهة، عناصر المحادثة، تبديل حسابات Google والنماذج الخارجية) إصدارًا مُتحقّقًا منه من Antigravity (حاليًا **2.41.1** على Windows x64). انتظر تحديثًا متوافقًا من Regravity قبل الترقية إذا كنت تعتمد على النماذج الخارجية أو تبديل الحسابات؛ أما الأدوات غير المعدِّلة للعميل (الجلسات، الاستهلاك، الشبكة، التذكير و[إضافة Regravity](#إضافة-antigravity)) فتواصل العمل عبر التحديثات.

- **حسابات Google**: سجّل الدخول داخل Antigravity، ثم انقر على **حفظ الحساب الحالي** في قسم **حسابات Google**. استخدم **إضافة حساب Google** لإضافة حسابات أخرى تشترك في المشاريع المحلية وسجل المحادثات، والاطلاع على خطط `FREE`/`PRO`/`ULTRA` والحصص، والتبديل عبر **تبديل وإعادة التشغيل**.
- **خدمات ChatGPT والخدمات المخصصة**: من **المزوّدون والنماذج** سجّل الدخول إلى ChatGPT، أو استخدم **فحص المحلي** (`扫描本机`) لاكتشاف الخوادم المحلية، أو أضف خدمات مخصصة (**Chat Completions** أو **Responses** أو **Anthropic Messages**). اختر النماذج، واختبرها عبر **اختبار المحدد**، وفعّل **Fast mode** وOrchestrator اختياريًا.
- **توجيه النماذج**: في **توجيه النماذج** (`模型调度`) يعمل **التبديل التلقائي للمحادثة الرئيسية** (عند 429 أو نفاد الحصة أو 5xx مع تدوير اختياري لحسابات ChatGPT وسلاسل لكل نموذج وتهدئة مؤقتة) بشكل مستقل عن **توجيه المهام الفرعية لتوفير الحصة** (وكلاء البحث للقراءة فقط وعناوين/ملخصات الخلفية مع ضبط مستوى التفكير والعودة التلقائية للنموذج الأصلي).
- **الخصوصية والتحكم**: لكل مزوّد مفتاح مستقل؛ يؤدي تعطيله إلى الاحتفاظ بالمفاتيح والنماذج المختارة. يعمل **إخفاء بيانات الحسابات** على إخفاء المسارات والحسابات وعناوين URL وعناوين IP والسجلات في كامل التطبيق.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="حسابات Google المحفوظة مع شارات ULTRA وPRO وFREE وحلقات الحصص حسب مجموعة النماذج"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="مفاتيح المزوّدين واختيار النماذج المدمج مع إخفاء بيانات الحسابات"></a>
</p>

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

تعمل هذه الأدوات للقراءة فقط مباشرةً في نافذة `regravity.exe` دون تعديل Antigravity — أو مباشرةً داخل Antigravity عبر [إضافة Regravity](#إضافة-antigravity) أدناه.

- **استخدام الجلسات** يعرض إجمالي الرموز وإصابات الذاكرة المؤقتة والنشاط اليومي والاستهلاك حسب النموذج. يمكنك تصفية المحادثات الأخيرة حسب مساحة العمل أو كلمة مفتاحية.
- **الجلسات** يبحث في السجل المحلي. اقرأ بصيغة Markdown، واطوِ كتل التفكير واستدعاءات الأدوات، وأضف إشارات مرجعية مع ملاحظات، أو صدّر إلى Markdown، أو انقل الجلسات القديمة إلى سلة المحذوفات.
- **فحص الشبكة** يقارن إعدادات الوكيل ومناطق IPv4/IPv6. يمكنك فحص خدمات الذكاء الاصطناعي أو تضمين مواقع البث، وقياس السرعة والتذبذب، ونسخ تقرير مخفي البيانات الحساسة.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="لوحة استخدام الجلسات مع ملخص الرموز وخريطة النشاط الحرارية والاتجاه اليومي"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="أرشيف الجلسات المحلية في الوضع الداكن مع الإشارات المرجعية وكتلة التفكير ومفتاح الأدوات"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="فحص الشبكة يعرض الوكيل ومناطق خروج IPv4/IPv6 المخفية واختبار السرعة وتوفر خدمات الذكاء الاصطناعي"></a>
</p>

## إضافة Antigravity

على أنظمة **Windows وmacOS وLinux** (**Antigravity 2.39+** مع **Node.js 22.5+**)، تعمل الإضافة المستقلة في [`plugins/regravity`](../../plugins/regravity/README.md) مباشرةً من الشريط الجانبي الأيسر أو اللوحة الجانبية (`+`) في Antigravity دون المساس بملف `app.asar`:

- **مساحة عمل من 4 تبويبات وأدوات للوكيل**: تصفّح **الجلسات** المحلية (ملاحظات الإشارات المرجعية، إرفاق كبسولة التسليم بالمحادثة، تصدير `.md` إلى `~/Downloads`)، وراجع **الاستهلاك وصحة الذاكرة المؤقتة**، وشغّل **فحص الشبكة واختبار سرعة Cloudflare** أو اطلب ذلك مباشرةً من الوكيل (`~115 رمزًا` في وضع السكون).
- **خطافات فورية**: بدّل بين **تذكير بعد ضغط السياق** (مفعّل افتراضيًا) و**تنبيه انتهاء المهام الطويلة** و**تأكيد الأوامر الخطرة / الملفات الحساسة** دون إعادة تشغيل (`0 ms` حمل إضافي عند الإيقاف).

**التثبيت أو التحديث بنقرة واحدة عبر وكيل Antigravity (الصق هذا الأمر في المحادثة):**

```text
ثبّت (أو حدّث) إضافة Regravity لي: تحقّق من تثبيت Node.js 22.5+، واجلب مجلد plugins/regravity فقط من https://github.com/wadewu-ml/regravity إلى مجلد الإضافات العام لـ Antigravity (~/.gemini/config/plugins/regravity على macOS/Linux، و%USERPROFILE%\.gemini\config\plugins\regravity على Windows)، ونظّف الملفات المؤقتة ولا تعدّل ~/.gemini/config/config.json يدويًا. تأكّد من جاهزية الإضافة وخادم regravity_studio ثم أعطني رابط [Regravity](customization://regravity).
```

راجع **[دليل إضافة Regravity](../../plugins/regravity/README.md)** للتثبيت اليدوي والمقارنة الكاملة مع `regravity.exe`.

## التحديث والاستعادة

- **التحديث** يتم من **الإعدادات** عند ظهور النقطة الزرقاء، أو باستبدال الملف التنفيذي مباشرةً. بعد تحديث العميل أو الأداة، أعد فتح Regravity وانقر على **إعادة التطبيق**. كما يؤدي فتح نافذة الإعداد إلى تحديث سكربت التذكير بعد ضغط السياق إذا كان مفعّلًا.
- **الاستعادة** تتم بحفظ عملك والخروج من Antigravity ثم اختيار **الإعدادات ← استعادة النسخة الأصلية**. احتفظ بالملف `resources/app.asar.clean-backup` في مكانه. ولإزالة خطاف التذكير بعد ضغط السياق، أوقف تفعيله بشكل منفصل من **الميزات**.

## PowerShell

يمكنك استبدال `en` بأي رمز لغة يعرضه الأمر `.\regravity.exe locales`.

| المهمة | الأمر |
| --- | --- |
| عرض رموز اللغات | `.\regravity.exe locales` |
| تطبيق اللغة العربية | `.\regravity.exe apply --locale ar` |
| تطبيق المقاييس / الشريط / الشريط العائم | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| تفعيل / تعطيل المزوّدين والنماذج | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| تذكير بعد ضغط السياق | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| الحالة / التشخيص / الاستعادة | `.\regravity.exe status` / `doctor` / `restore` |

- **البناء من المصدر** (Windows، وPowerShell 7، وGo 1.26.3+، وWails v2 CLI): نفّذ `.\build.ps1 -Target gui` لإنتاج `build/bin/regravity.exe`.

## استكشاف الأخطاء وإصلاحها

- **غياب WebView2 عند بدء التشغيل** — ثبّت [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) ثم أعد تشغيل `regravity.exe`.

---

## إخلاء المسؤولية

1. هذا مشروع غير رسمي يصونه المجتمع، وليس تابعًا لشركة Google أو Antigravity ولا معتمدًا أو مرخصًا منهما.
2. تعود ملكية العلامة التجارية Google Antigravity والعلامات التجارية ذات الصلة إلى أصحابها المعنيين.
3. تُقدَّم هذه الأداة للاستخدام الشخصي والتعليمي فقط؛ يُرجى الالتزام بشروط الخدمة الخاصة بالبرمجيات ذات الصلة.

[ترخيص MIT](../../LICENSE) · [مصادر الترجمة والتراخيص](../../assets/patches/TRANSLATION-NOTICES.txt)
