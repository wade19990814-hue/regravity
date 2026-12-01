<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Икона на Regravity">
  <h1>Regravity</h1>
  <p>Преносим инструмент за Windows за <strong>Google Antigravity</strong>: 18 пакета за превод, показатели за сесията и квоти, плъзгач за нивото на разсъждение, превключване на Google акаунти и модели от ChatGPT или OpenAI-съвместими услуги. Настройките поддържат 19 езика.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Изтегляне на стабилната версия за Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="Издания в GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.37.0_tested-18181B?style=flat" alt="Тествано с Antigravity 2.37.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="Лиценз MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <strong>Български</strong>
    </sub>
  </p>
</div>

## Първи стъпки

1. Стартирайте `regravity.exe`. Изберете **Български** от горния списък, за да смените езика на настройките на Regravity.
2. В раздела **Език на Antigravity** изберете **Български**. По желание включете **Показатели за сесията** и **Плъзгач за нивото на разсъждение**. Ако пътят е грешен, натиснете **Промяна на местоположението** и посочете папката с `Antigravity.exe`.
3. Запазете работата си, затворете Antigravity и натиснете **Прилагане на промените**. След като Antigravity се отвори отново, можете да затворите Regravity.

> [!WARNING]
> Принудителното затваряне прекъсва активните сесии и може да доведе до загуба на незапазени промени.

<p align="center"><a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="580" alt="Прозорец за настройки"></a></p>

## Показатели за сесията и ниво на разсъждение

Когато има място, индикаторът до менюто за избор на модел се разширява и показва квотата на текущия модел и скоростта на поточно предаване. Посочете индикатора за оставащата квота на Google по групи модели, а процента за местния час на подновяване. След първото извикване на модела всеки панел показва използвания контекст, скоростта на поточно предаване, общата скорост с токените за разсъждение, дела на попаденията в кеша и времето до първия токен. Щракнете върху индикатора, за да закрепите или затворите панела. Бутонът в горната част превключва между **Автоматично** и **Само пръстен**.

<p align="center"><a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="420" alt="Оставаща квота на модела"></a></p>

Ако моделът поддържа няколко нива на разсъждение, в менюто му се появява плъзгач. Преместете го до желаното ниво и го отпуснете. Панелът и плъзгачът следват езика, приложен в Antigravity.

<p align="center"><a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="310" alt="Високо ниво на разсъждение"></a> <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="310" alt="Максимално ниво"></a></p>

## Актуализации и възстановяване

- Ако обновяването на Regravity променя превода или допълнителните функции, натиснете **Повторно прилагане**, за да използвате промените. Ако актуализация на Antigravity премахне превода, проверете съвместимостта и приложете настройките отново.
- Синята точка до менюто **···** показва, че има актуализация. От менюто можете да проверите ръчно, а в **За програмата** можете да изключите автоматичната проверка. Ако обновяването от приложението е недостъпно, изтеглете [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), затворете Regravity и заменете стария изпълним файл. Настройките ви ще се запазят.
- За да възстановите оригиналната официална версия, затворете Antigravity и изберете **··· → Възстановяване на оригинала**.

> Запазете файла `resources/app.asar.clean-backup`, създаден при първото прилагане. Regravity го използва за възстановяване на оригиналното приложение.

### Доставчици и модели

Отворете **Доставчици и модели** в Regravity и включете функцията за Antigravity 2.37.0 под Windows x64:

- **Google акаунти и абонамент за ChatGPT** — Влезте в Google в Antigravity и изберете **Запазване на текущия профил** в Regravity. Сменете запазения профил чрез **Превключване и рестартиране**. За ChatGPT влезте през браузъра по подразбиране или копирайте връзката в друг браузър на компютъра; всички Google акаунти споделят локалните проекти и историята на разговорите. Изберете модели на ChatGPT в **Модели** и приложете веднъж за смяна в чата. При достъп до Orchestrator можете да включите изпълнение с GPT (планиране с Neon, изпълнение с GPT). За да добавите друг акаунт в Google, изберете **Добавяне на акаунт в Google**, за да запазите текущия профил и да рестартирате Antigravity към екрана за вход, след което влезте там. Regravity запазва новия акаунт автоматично.
- **Персонализирани OpenAI-съвместими услуги** — В **Доставчици → Персонализирани услуги** въведете име и базов API URL, а ключ добавете само ако услугата изисква удостоверяване (оставете празно без удостоверяване), и изберете **Chat Completions** (по подразбиране) или **Responses** (локални шлюзове като Magpie поддържат напр. `http://127.0.0.1:3425/v1`). Извлечете списъка или добавете ID на модел; в **Настройки на модела** можете да тествате текст/инструменти и да зададете контекстен прозорец (8 192 токена по подразбиране). При достъп до Orchestrator можете отделно да разрешите и моделите от персонализирани услуги като изпълнители, като проверите контекстния прозорец в **Настройки на модела**.
- **Независими превключватели, бърз режим и поверителност** — ChatGPT и всяка персонализирана услуга имат отделни превключватели. Новодобавената услуга е изключена по подразбиране и при избор на първия ѝ модел се отбелязва като изчакваща: натиснете **Прилагане и рестартиране**, за да я активирате, или **Отмяна на промените**, за да отхвърлите изчакващите промени. Изключването скрива моделите, като запазва акаунти, ключове, избори и настройките за изпълнители на Orchestrator. За поддържани модели на ChatGPT светкавицата до името превключва **бързия режим** (изразходва повече от абонаментната квота; запазва се по акаунт и модел, независимо от нивото на разсъждение). В горната лента има опция за скриване на данните за акаунтите.
- **Предаване на данни, смяна на акаунт и почистване** — При използване на абонаментни модели или външни услуги историята, съответният код и резултатите от инструменти се изпращат към OpenAI или избраната услуга със съответния акаунт/ключ. Смяната на ChatGPT акаунт изисква потвърждение и влиза в сила без рестартиране (текущите резултати от инструменти се връщат на заявилия ги акаунт), докато смяната на Google акаунт става чрез **Смяна и рестартиране**. Изключването или възстановяването запазва локалните записи: премахнете ChatGPT в Regravity за прекъсване; Google акаунтът по подразбиране не може да бъде премахнат — в Regravity могат да се премахват само неактивни допълнителни Google профили след излизане в Antigravity и смяна на профила.

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Превключватели на доставчиците със скрити данни за акаунтите"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Избор на няколко модела за чат"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Меню за избор на модел в чата и плъзгач за нивото на разсъждение"></a><br>
        <sub>Меню за избор на модел в чата и плъзгач за нивото на разсъждение</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Подсказката за бързия режим на GPT-6.2 Sol посочва двойна скорост и по-голям разход на квота"></a><br>
        <sub>Подсказката за бързия режим на GPT-6.2 Sol посочва двойна скорост и по-голям разход на квота</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Настройки на Orchestrator: Gemini 4 Neon планира, а GPT-6.2 Sol изпълнява задачите"></a><br>
        <sub>Настройки на Orchestrator: Gemini 4 Neon планира, а GPT-6.2 Sol изпълнява задачите</sub>
      </p>
    </td>
  </tr>
</table>

## PowerShell

Изпълнете командите в папката с `regravity.exe`.

Командите за включване и изключване на доставчиците също превключват интерфейса на Antigravity на английски. За да запазите българския език, заменете `en` с `bg`.

```powershell
.\regravity.exe locales
.\regravity.exe apply --locale bg
.\regravity.exe apply --locale en --session-metrics
.\regravity.exe apply --locale en --effort-slider
.\regravity.exe apply --locale en --account-models
.\regravity.exe apply --locale en --account-models=false
.\regravity.exe doctor
.\regravity.exe status
.\regravity.exe restore
.\regravity.exe --help
```

За компилиране под Windows са нужни PowerShell 7, Go 1.26.3+ и Wails v2 CLI. Изпълнете `.\build.ps1 -Target gui` в папката на проекта. Резултатът е `build/bin/regravity.exe`. Ако липсва WebView2, инсталирайте [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) и отворете отново Regravity.

## Лиценз

Regravity е независим проект на общността. Няма официална връзка с Google или Antigravity и не е одобрен от тях. Google Antigravity и свързаните търговски марки принадлежат на съответните им собственици. Инструментът е предназначен за лична и образователна употреба при спазване на условията за ползване на съответния софтуер.

[Лиценз MIT](../../LICENSE)
