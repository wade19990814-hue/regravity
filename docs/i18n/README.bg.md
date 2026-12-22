<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Сменяйте модели в Google Antigravity, продължавайте работата от други инструменти и пренасяйте важните решения в нов чат.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Изтегляне на последната версия на Regravity за Windows x64"></a>
    <a href="#добавка-за-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Издания в GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Тествано с Antigravity App 2.42.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Лиценз MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <strong>Български</strong>
    </sub>
  </p>
</div>

[Първи стъпки](#първи-стъпки) · [Контроли в чата](#контроли-в-чата) · [Модели](#акаунти-и-модели) · [Сесии](#сесии-и-мрежа) · [Добавка](#добавка-за-antigravity) · [Възстановяване](#актуализиране-и-възстановяване)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#акаунти-и-модели">Изберете Gemini, ChatGPT или Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Меню за избор на модел в чата и плъзгач за нивото на разсъждение"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#добавка-за-antigravity">Копирайте резюмето от Codex в нов чат</a></strong><br>
      <sub>Добавка · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Копирайте резюмето от Codex в нов чат"></a><br>
      <strong><a href="#контроли-в-чата">Започнете чат само със закаченото съдържание</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Панел за закачени съобщения с режими Винаги/Следващ 1x, собствен пин и Нов чат с пинове"></a>
    </td>
  </tr>
</table>

## Първи стъпки

Regravity се предлага в две форми, които работят самостоятелно или заедно:
- **[Добавка за Antigravity](#добавка-за-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — работи директно в Antigravity без модифициране на клиента, затова продължава да работи и след обновявания.
- **`regravity.exe` (Windows x64)** — преносим прозорец за настройки за преводи на интерфейса, контроли в чата, смяна на Google акаунти, външни модели и вградени инструменти за сесии и мрежа. След прилагане на настройките можете да го затворите.

[Изтеглете regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) и го стартирайте директно (долу вляво са налични 19 езика на прозореца за настройки):

1. **Потвърдете папката на инсталацията.** Използвайте **Промяна на местоположението**, ако Antigravity е инсталиран в нестандартна директория.
2. **Изберете език и функции.** Изберете език в **Език** (или оставете английски) и включете желаните опции във **Функции**. Преводът обхваща само текста на интерфейса и никога не променя подканите или историята на чата.
3. **Затворете Antigravity и приложете.** Запазете работата си, излезте напълно от Antigravity и натиснете **Прилагане на промените**. След като Antigravity се отвори отново, можете да затворите Regravity.

> [!WARNING]
> Ако при затваряне Antigravity се свива в системната област (tray), първо излезте оттам. **Принудително затваряне и нов опит** може да прекъсне активни сесии и да доведе до загуба на незапазени промени.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Прозорецът за настройки на Regravity с Antigravity v2.42.0, странична навигация и избран опростен китайски"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Панел с показатели за сесията и оставаща квота на моделите над пръстена до селектора на модели"></a>
</p>

<p align="center"><sub>Настройки за Antigravity 2.42.0 · Показатели за сесията и квоти на моделите</sub></p>

## Контроли в чата

| Функция | Какво прави |
| --- | --- |
| **Показатели за сесията** | Посочете пръстена до селектора на модели за 5-часови и седмични квоти, часове на нулиране, използван контекст, скорост и попадения в кеша. |
| **Плъзгач за нивото на разсъждение** | Регулирайте поддържаните нива на разсъждение директно в менюто за избор на модел. |
| **Плаваща лента за състояние** | Следете фоновите задачи и чакащите одобрения от компактна лента винаги най-отгоре; щракнете върху произволен ред, за да се върнете директно към разговора. |
| **Закачване на съобщения в чата** | Закачвайте съобщения, маркирани откъси или персонални пинове на страничната лента с точен скок до абзаца; в панела щракнете веднъж върху бутона за инжектиране за следващия ход и още веднъж за всеки ход, или започнете нов чат само с пиновете си. |
| **Подкрепа за паметта след свиване** | След свиване на дълъг разговор автоматично възстановява на следващия ход последните цели, активните стъпки, закачените правила и контекста на работното пространство. |
| **Защитни прегради** | Иска потвърждение преди изпълнение на разрушителни терминални команди или достъп до чувствителни файлове като `.env` и частни ключове. |

Първите четири функции се прилагат заедно при натискане на **Прилагане на промените**. **Подкрепа за паметта след свиване** и **Защитни прегради** действат веднага без рестартиране и автоматично избягват дублиране, ако включите и добавката за Antigravity.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Плаваща лента за състояние в светъл режим със свита мини-капсула и в тъмен режим с вграден панел с настройки"></a>

## Акаунти и модели

> [!IMPORTANT]
> Функциите, които модифицират клиента (преводи, контроли в чата, смяна на акаунти и външни модели), са предназначени за проверена версия за Windows — в момента **Antigravity 2.42.0**. Ако разчитате на тях, изчакайте съвместимо издание на Regravity, преди да обновите Antigravity. Изгледите само за четене и добавката продължават да работят при обновяване на клиента.

- **Google акаунти**: Влезте в Antigravity, след което натиснете **Запазване на текущия профил** в **Google акаунти** (`Google 账号`). Добавете още профили, за да сравнявате квотите един до друг и да превключвате чрез **Смяна и рестартиране**, без да губите локалните проекти и историята.
- **ChatGPT и персонализирани услуги**: В **Доставчици и модели** (`供应商和模型`) влезте в ChatGPT, сканирайте локални моделни шлюзове или добавете крайни точки, съвместими с OpenAI и Anthropic. Избирайте модели директно в списъка, тествайте връзките, превключвайте **Fast mode** за поддържаните ChatGPT модели и по желание разрешете изпълнение чрез Orchestrator.
- **Маршрутизиране**: В **Маршрутизиране** (`模型调度`) настройте **Автоматичен резерв за основния чат**, който при ограничения или грешки автоматично преминава към резервни модели, както и **Икономично насочване на подзадачи**, което изпраща изследванията само за четене и фоновите заглавия/резюмета към по-леки модели, без да нарушава основния разговор.
- **Превключватели и поверителност**: Всеки доставчик може да бъде изключен, без да се губят ключовете и избраните модели. **Скриване на данните за акаунтите** (`隐私打码`) прикрива пътища, акаунти, адреси и журнали, преди да направите екранна снимка.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Запазени Google акаунти със значки ULTRA, PRO и FREE и кръгови индикатори за квотите по групи модели"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Превключватели на доставчиците и вграден избор на модели със скрити данни за акаунтите"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Маршрутизиране на модели с автоматичен резервен план, подзадачи и активност на живо"></a>
</p>

<p align="center"><sub>Маршрутизиране на модели: автоматичен резерв и пестене при подзадачи (без рестарт)</sub></p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Подсказка за Fast mode при GPT-6.2 Sol: 2× скорост и по-голям разход на квота"></a><br>
        <sub>Подсказка за Fast mode при GPT-6.2 Sol: 2× скорост и по-голям разход на квота</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Настройки на Orchestrator: Gemini 4 Neon планира, а GPT-6.2 Sol изпълнява"></a><br>
        <sub>Настройки на Orchestrator: Gemini 4 Neon планира, а GPT-6.2 Sol изпълнява</sub>
      </p>
    </td>
  </tr>
</table>

## Сесии и мрежа

Тези инструменти работят само за четене в `regravity.exe` без промяна на Antigravity — или директно в самия Antigravity чрез добавката по-долу.

- **Използване на сесии**: Преглеждайте общия брой токени, процента попадения в кеша, ориентировъчната цена по API, дневната активност, разбивката по модели/работни пространства и предупрежденията за състоянието на кеша.
- **Сесии и локални бележки**: Търсете в локални разговори, превключвайте блоковете за мислене и инструменти, експортирайте Markdown или изпращайте стари сесии в Кошчето. Отделната подстраница **Бележки** съхранява локални бележки (с час, ID/заглавие на сесията и проект), преобразува пинове в бележки с един клик и ги прави достъпни за Antigravity чрез Regravity Skill и MCP.
- **Проверка на мрежата**: Проверявайте прокси/TUN маршрутизирането и изходните региони за IPv4/IPv6, достъпността на AI услугите, стартирайте тест на скоростта при поискване и копирайте диагностичен отчет със скрити чувствителни данни.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Локален архив на сесии в тъмен режим с отметки, блок за разсъждение и превключвател за инструментите"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Страница за локални Бележки в тъмен режим с търсене, етикети за проект/сесия, Markdown и копиране"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Табло за използване на сесии с обобщение на токените, топлинна карта на активността и дневна тенденция"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Проверка на мрежата със скрито прокси и изходни региони IPv4/IPv6, тест на скоростта и достъпност на AI услугите"></a>
</p>

## Добавка за Antigravity

За **Windows, macOS и Linux** (**Antigravity 2.39+** и **Node.js 22.5+**) [`plugins/regravity`](../../plugins/regravity/README.md) добавя **Сесии и бележки**, **Външни сесии** (Codex, Claude Code, Cursor, OpenCode), **Потребление**, **Проверка на мрежата**, **Функции** и инструменти, достъпни от чата (включително четене и запазване на закачените съобщения и бележки), директно в страничната лента и помощния панел на Antigravity без модифициране на клиента.

- **Под Windows с `regravity.exe`**: Можете да включите **Придружаващ плъгин и Skill** директно във **Функции** (по избор; локалните редакции винаги се запазват, а автоматичното обновяване на непроменени файлове е опционално).
- **Самостоятелно / macOS / Linux**: Изтеглете `regravity-plugin-v<version>.zip` от [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) и го разархивирайте в папката с добавки на Antigravity, или поставете заявката по-долу в произволен чат на Antigravity, за да инсталирате или обновите добавката автоматично:

```text
Инсталирай (или обнови) добавката Regravity за мен: провери дали е наличен Node.js 22.5+, изтегли само директорията plugins/regravity от https://github.com/wadewu-ml/regravity в глобалната папка за добавки на Antigravity (~/.gemini/config/plugins/regravity за macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity за Windows), изчисти временните файлове и не редактирай ръчно ~/.gemini/config/config.json. Потвърди, че добавката и сървърът regravity_studio са готови, и ми дай връзката [Regravity](customization://regravity).
```

Вижте **[Ръководството за добавката Regravity](../../plugins/regravity/README.md)** за ръчно инсталиране и сравнение с `regravity.exe`.

## Актуализиране и възстановяване

- **Актуализиране**: Проверете **Настройки**, когато се появи синята точка, или заменете `regravity.exe`. След обновяване на Antigravity отворете отново Regravity, за да възстановите предишния си език и набор от функции с едно щракване.
- **Възстановяване**: Запазете работата си, затворете Antigravity и изберете **Настройки → Възстановяване на оригинала**. Запазете файла `resources/app.asar.clean-backup` на мястото му. Незабавните hook-ове и придружаващият плъгин могат да се изключват независимо във **Функции**.

<details>
<summary>PowerShell команди, компилиране от сорс и отстраняване на проблеми</summary>

Заменете `en` с произволен езиков код от списъка на `.\regravity.exe locales`.

| Задача | Команда |
| --- | --- |
| Списък с езици | `.\regravity.exe locales` |
| Прилагане на български език | `.\regravity.exe apply --locale bg` |
| Прилагане на контроли в чата | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Включване / изключване на модели | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hook за подкрепа на паметта | `.\regravity.exe rehydrate --enable` / `--disable` |
| Придружаващ плъгин | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Състояние / диагностика / възстановяване | `.\regravity.exe status` / `doctor` / `restore` |

- **Компилиране от изходен код** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

- **Липсващ WebView2 при стартиране**: Инсталирайте [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) и стартирайте отново `regravity.exe`.

</details>

---

## Отказ от отговорност

1. Това е неофициален проект, поддържан от общността, и не е свързан с, одобрен от или упълномощен от Google или Antigravity.
2. Google Antigravity и свързаните търговски марки принадлежат на съответните им собственици.
3. Този инструмент се предоставя за лична и образователна употреба. Моля, спазвайте условията за ползване на съответния софтуер.

[Лиценз MIT](../../LICENSE) · [Източници на преводите и лицензи](../../assets/patches/TRANSLATION-NOTICES.txt)
