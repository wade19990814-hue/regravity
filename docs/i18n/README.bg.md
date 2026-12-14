<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><strong>Избирайте между Gemini и ChatGPT в Google Antigravity и следете оставащата си квота направо в чата.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Изтегляне на последната версия на Regravity за Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Издания в GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Тествано с Antigravity App 2.40.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Лиценз MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <strong>Български</strong>
    </sub>
  </p>
</div>

[Първи стъпки](#първи-стъпки) · [Контроли в чата](#контроли-в-чата) · [Модели](#акаунти-и-модели) · [Сесии](#сесии-и-мрежа) · [Добавка](#добавка-за-antigravity) · [Възстановяване](#актуализиране-и-възстановяване) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Меню за избор на модел в чата и плъзгач за нивото на разсъждение"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Панел с показатели за сесията и оставаща квота на моделите над пръстена до селектора на модели"></a>
</p>

<p align="center"><sub>Меню за избор на модел в чата и плъзгач за нивото на разсъждение · Показатели за сесията и квоти на моделите</sub></p>

## Първи стъпки

> [!TIP]
> **Два начина за използване на Regravity (поотделно или заедно без конфликт):**
> - **Настолен инструмент `regravity.exe` (Windows x64, по-долу)** — еднократно прилага подобрения в клиента (18 превода на интерфейса, пръстен за квотите в чата, плъзгач за разсъждение, плаваща лента, смяна на Google профили и външни модели с маршрутизиране), плюс самостоятелни изгледи за сесии и мрежа. Можете да затворите `regravity.exe` след прилагане.
> - **[Добавка Regravity](#добавка-за-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — добавка без модифициране на файлове, работеща директно в страничната лента и помощния панел на Antigravity (Сесии, Разход и здраве на кеша, Мрежа и тест за скорост, инструменти за Агента, памет след свиване и защитни прегради); запазва се при обновяване на клиента.

[Изтеглете regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) за **Windows x64** и го стартирайте директно. Прозорецът за настройки поддържа 19 езика (можете да ги сменяте долу вляво).

1. **Проверете папката.** При нужда използвайте **Промяна на местоположението**, за да посочите папката с `Antigravity.exe`.
2. **Изберете настройките.** Изберете един от 18-те превода в **Език** или запазете английски. В **Функции** включете само желаните контроли. Преводът не засяга подканите и историята на чата.
3. **Запазете работата си** и затворете Antigravity. Натиснете **Прилагане на промените**. След като Antigravity се отвори отново, можете да затворите Regravity.

> [!WARNING]
> Ако Antigravity остане в системната област (tray), затворете го оттам. **Принудително затваряне и нов опит** може да прекъсне активни сесии и да доведе до загуба на незапазени промени.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Прозорецът за настройки на Regravity с Antigravity v2.40.0, странична навигация и избран опростен китайски"></a>
</p>

<p align="center"><sub>Настройки за Antigravity 2.40.0</sub></p>

## Контроли в чата

| Включете във „Функции“ | Къде се използва |
| --- | --- |
| **Показатели за сесията** | Посочете пръстена до менюто за модели за 5-часови и седмични квоти и часове на подновяване. След извикване проверете използвания контекст, скоростта, попаденията в кеша и времето до първия токен. |
| **Плъзгач за нивото на разсъждение** | Отворете менюто за избор на модел, плъзнете до поддържано ниво и отпуснете, за да го приложите. |
| **Плаваща лента за състояние** | Следете фоновите чатове, виждайте заявките за одобрение и щракнете върху ред, за да се върнете към него. Свийте лентата или настройте прозрачността и звука от вградения ѝ панел. |
| **Подкрепа за паметта след свиване** | След свиване на дълъг разговор следващото извикване добавя еднократно резюме с исканията, активните стъпки, скорошните грешки, файловете и наличното състояние на Git. |

Първите три опции модифицират `app.asar` при натискане на **Прилагане на промените**. **Подкрепа за паметта след свиване** действа веднага без рестарт: регистрира `PreInvocation` hook в `~/.gemini/config/hooks.json` (чрез Node.js, Python 3 или PowerShell), прикрива тайни и ограничава резюмето до 16 KiB (оставете я изключена, ако не желаете данни от работното пространство в контекста). При едновременна употреба с [Добавката Regravity](#добавка-за-antigravity) двете споделят състояние и не дублират резюмето.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Плаваща лента за състояние в светъл режим със свита мини-капсула и в тъмен режим с вграден панел с настройки"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Меню за избор на модел с ниво на разсъждение High"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Меню за избор на модел с ниво на разсъждение Max"></a>
</p>

<p align="center"><sub>Сравнение между високо и максимално ниво на разсъждение</sub></p>

## Акаунти и модели

> [!IMPORTANT]
> Функциите, които модифицират клиента (превод, контроли в чата, смяна на Google акаунти и външни модели), изискват проверена версия на Antigravity (в момента **2.40.0** за Windows x64). Изчакайте съвместимо издание на Regravity преди обновяване, ако разчитате на външни модели или смяна на профили; инструментите без пач (Сесии, Използване, Мрежа, Памет след свиване и [Добавката Regravity](#добавка-за-antigravity)) продължават да работят след обновяване.

- **Google акаунти**: Влезте в Antigravity, след което натиснете **Запазване на текущия профил** в **Google акаунти**. Използвайте **Добавяне на акаунт в Google**, за да добавите още профили със споделени локални проекти и история на разговорите, да проверите плановете `FREE`/`PRO`/`ULTRA` и квотите и да превключвате чрез **Смяна и рестартиране**.
- **ChatGPT и персонализирани услуги**: В **Доставчици и модели** влезте в ChatGPT, използвайте **Сканиране локално** (`扫描本机`) за откриване на локални сървъри или добавете услуги (**Chat Completions**, **Responses** или **Anthropic Messages**). Изберете модели, тествайте ги с **Тест на избраните**, включете **Fast mode** и по желание Orchestrator.
- **Маршрутизиране на модели**: В **Маршрутизиране на модели** (`模型调度`) включете **автоматично прехвърляне при 429 и грешки** (с ротация на ChatGPT профили, резервни вериги по модел и охлаждане) или насочете отделно подагентите само за четене.
- **Поверителност и контрол**: Всеки доставчик има независим превключвател; изключването запазва ключовете и избраните модели. **Скриване на данните за акаунтите** прикрива пътища, акаунти, URL адреси, IP адреси и журнали в цялото приложение.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Запазени Google акаунти със значки ULTRA, PRO и FREE и кръгови индикатори за квотите по групи модели"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Превключватели на доставчиците и вграден избор на модели със скрити данни за акаунтите"></a>
</p>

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

Тези инструменти само за четене работят директно в прозореца на `regravity.exe` без промяна на Antigravity — или директно вътре в Antigravity чрез [Добавката Regravity](#добавка-за-antigravity).

- **Използване на сесии** показва общия брой токени, попаденията в кеша, активността по дни и разпределението по модели. Филтрирайте скорошните разговори по работно пространство или ключова дума.
- **Сесии** търси в локалната история. Четете Markdown, свивайте блоковете за разсъждение и извикванията на инструменти, добавяйте отметки с бележки, експортирайте в Markdown или премествайте стари сесии в Кошчето.
- **Проверка на мрежата** сравнява настройките за прокси и регионите за IPv4/IPv6. Стартирайте проверки за AI услуги или добавете стрийминг сайтове, измерете скоростта и джитера и копирайте отчет със скрити чувствителни данни.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Табло за използване на сесии с обобщение на токените, топлинна карта на активността и дневна тенденция"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Локален архив на сесии в тъмен режим с отметки, блок за разсъждение и превключвател за инструментите"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Проверка на мрежата със скрито прокси и изходни региони IPv4/IPv6, тест на скоростта и достъпност на AI услугите"></a>
</p>

## Добавка за Antigravity

На **Windows, macOS и Linux** (**Antigravity 2.39+** с **Node.js 22.5+**) самостоятелната добавка в [`plugins/regravity`](../../plugins/regravity/README.md) се отваря директно от лявата странична лента или страничния панел (`+`) на Antigravity без промяна на `app.asar`:

- **4 раздела и инструменти за Агента**: Локални **Сесии** (бележки към отметки, прикачване на капсула за предаване в чата, експорт на `.md` в `~/Downloads`), **Използване и здраве на кеша**, **Проверка на мрежата и Cloudflare скорост**, или директно чрез заявка към Агента (`~115 токена` в покой).
- **Незабавни hook-ове**: Превключвайте **Подкрепа за паметта след свиване** (вкл. по подразбиране), **Известие след дълга задача** и **Потвърждение за опасни команди / чувствителни файлове** без рестарт (`0 ms` разход при изключено състояние).

**Инсталиране или обновяване с едно щракване чрез Агента (поставете тази заявка в чата на Antigravity):**

```text
Инсталирай (или обнови) добавката Regravity за мен: провери дали е наличен Node.js 22.5+, изтегли само директорията plugins/regravity от https://github.com/wadewu-ml/regravity в глобалната папка за добавки на Antigravity (~/.gemini/config/plugins/regravity за macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity за Windows), изчисти временните файлове и не редактирай ръчно ~/.gemini/config/config.json. Потвърди, че добавката и сървърът regravity_studio са готови, и ми дай връзката [Regravity](customization://regravity).
```

Вижте **[Ръководството за добавката Regravity](../../plugins/regravity/README.md)** за ръчно инсталиране и сравнение с `regravity.exe`.

## Актуализиране и възстановяване

- **Актуализирайте** от **Настройки**, когато се появи синята точка, или заменете изпълнимия файл. След обновяване на клиента или инструмента отворете отново Regravity и натиснете **Повторно прилагане**. Отварянето на настройките обновява и включената подкрепа за паметта след свиване.
- **Възстановете**, като запазите работата си, затворите Antigravity и изберете **Настройки → Възстановяване на оригинала**. Запазете файла `resources/app.asar.clean-backup` на мястото му. За да премахнете подкрепата за паметта след свиване, изключете я отделно във **Функции**.

## PowerShell

Заменете `en` с произволен езиков код от `.\regravity.exe locales`.

| Задача | Команда |
| --- | --- |
| Списък с езикови кодове | `.\regravity.exe locales` |
| Прилагане на български език | `.\regravity.exe apply --locale bg` |
| Показатели / плъзгач / плаваща лента | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Включване / изключване на доставчици | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Подкрепа за паметта след свиване | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Състояние / диагностика / възстановяване | `.\regravity.exe status` / `doctor` / `restore` |

- **Компилиране от изходен код** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Отстраняване на проблеми

- **Липсващ WebView2 при стартиране** — Инсталирайте [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) и стартирайте отново `regravity.exe`.

---

## Отказ от отговорност

1. Това е неофициален проект, поддържан от общността, и не е свързан с, одобрен от или упълномощен от Google или Antigravity.
2. Google Antigravity и свързаните търговски марки принадлежат на съответните им собственици.
3. Този инструмент се предоставя за лична и образователна употреба. Моля, спазвайте условията за ползване на съответния софтуер.

[Лиценз MIT](../../LICENSE) · [Източници на преводите и лицензи](../../assets/patches/TRANSLATION-NOTICES.txt)
