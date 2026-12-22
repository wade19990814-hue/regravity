<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Меняйте модели в Google Antigravity, продолжайте работу из других инструментов и переносите важные решения в новый чат.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Скачать последнюю версию Regravity для Windows x64"></a>
    <a href="#плагин-для-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Выпуски на GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Проверено с Antigravity App 2.42.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Лицензия MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <strong>Русский</strong> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Быстрый старт](#быстрый-старт) · [Управление в чате](#управление-в-чате) · [Модели](#аккаунты-и-модели) · [Сессии](#сессии-и-сеть) · [Плагин](#плагин-для-antigravity) · [Восстановление](#обновление-и-восстановление)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#аккаунты-и-модели">Выберите Gemini, ChatGPT или Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Меню выбора моделей чата и ползунок уровня рассуждений"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#плагин-для-antigravity">Скопируйте сводку из Codex в новый чат</a></strong><br>
      <sub>Плагин · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Скопируйте сводку из Codex в новый чат"></a><br>
      <strong><a href="#управление-в-чате">Начните чат только с закреплёнными фрагментами</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Панель закреплений сообщений с режимами Всегда/Следующий 1x, своим пином и Новым чатом с пинами"></a>
    </td>
  </tr>
</table>

## Быстрый старт

Regravity доступен в двух форматах, которые работают по отдельности или вместе:
- **[Плагин для Antigravity](#плагин-для-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — работает прямо внутри Antigravity без модификации клиента, поэтому продолжает работать после обновлений.
- **`regravity.exe` (Windows x64)** — портативное окно настройки для перевода интерфейса, элементов управления в чате, смены аккаунтов Google, внешних моделей и встроенных инструментов сессий и сети. После применения настроек его можно закрыть.

[Скачайте regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) и запустите напрямую (19 языков окна настройки доступны в меню слева внизу):

1. **Проверьте папку установки.** Нажмите **Изменить местоположение**, если Antigravity установлен в нестандартную папку.
2. **Выберите язык и функции.** В разделе **Язык** выберите нужный перевод (или оставьте английский), а в разделе **Функции** включите нужные опции. Перевод затрагивает только текст интерфейса и никогда не касается ваших запросов и истории диалогов.
3. **Закройте Antigravity и примените изменения.** Сохраните работу, полностью выйдите из Antigravity и нажмите **Применить изменения**. Как только Antigravity откроется снова, Regravity можно закрыть.

> [!WARNING]
> Если при закрытии Antigravity сворачивается в системный трей, сначала выйдите из него в трее. **Принудительно выйти и повторить попытку** может прервать активные сессии и привести к потере несохранённых правок.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Окно настроек Regravity с Antigravity v2.42.0, боковой навигацией и выбранным упрощённым китайским"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Панель показателей сессии и остатка квот по моделям над кольцом рядом с переключателем модели"></a>
</p>

<p align="center"><sub>Настройка для Antigravity 2.42.0 · Метрики сессии и квоты моделей</sub></p>

## Управление в чате

| Функция | Что делает |
| --- | --- |
| **Показатели сеанса** | Наведите указатель на кольцо рядом с выбором модели, чтобы увидеть 5-часовые и недельные квоты, время сброса, расход контекста, скорость и попадания в кэш. |
| **Ползунок уровня рассуждений** | Настраивайте поддерживаемые уровни рассуждений прямо внутри меню выбора модели. |
| **Плавающая строка состояния** | Отслеживайте фоновые задачи и запросы подтверждения в компактной панели поверх всех окон; нажмите на любую строку, чтобы сразу вернуться к диалогу. |
| **Закрепления сообщений в чате** | Закрепляйте сообщения, выделенные фрагменты или свои заметки-пины на боковой панели с точным переходом к абзацу; в панели нажмите кнопку инъекции один раз для следующего хода и ещё раз для каждого хода, или начните новый чат только с закреплениями. |
| **Памятка после сжатия** | После сжатия длинного диалога автоматически восстанавливает недавние цели, активные шаги, закреплённые правила и контекст рабочего пространства на следующем шаге. |
| **Защитные барьеры** | Запрашивает подтверждение перед запуском разрушительных команд в терминале или обращением к конфиденциальным файлам вроде `.env` и закрытых ключей. |

Первые четыре функции применяются вместе по нажатию **Применить изменения**. **Памятка после сжатия** и **Защитные барьеры** начинают работать сразу без перезапуска и автоматически не дублируются, если у вас также включён плагин для Antigravity.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Плавающая строка состояния в светлой теме со свёрнутой мини-капсулой и в тёмной теме со встроенной панелью настроек"></a>

## Аккаунты и модели

> [!IMPORTANT]
> Функции с модификацией клиента (переводы, элементы в чате, переключение аккаунтов и внешние модели) рассчитаны на проверенную сборку для Windows — сейчас это **Antigravity 2.42.0**. Если вы полагаетесь на них, дождитесь совместимого выпуска Regravity перед обновлением Antigravity. Инструменты только для чтения и плагин продолжают работать при обновлениях клиента.

- **Аккаунты Google**: Войдите в Antigravity и нажмите **Сохранить текущий аккаунт** в разделе **Аккаунты Google**. Добавьте другие аккаунты, чтобы сравнивать квоты рядом, и переключайтесь кнопкой **Переключить и перезапустить**, не затрагивая локальные проекты и историю.
- **ChatGPT и пользовательские сервисы**: В разделе **Провайдеры и модели** войдите в ChatGPT, найдите локальные шлюзы моделей или добавьте конечные точки с поддержкой OpenAI и Anthropic. Выбирайте модели прямо в списке, проверяйте подключения, включайте **Fast mode** для поддерживаемых моделей ChatGPT и при необходимости разрешайте выполнение в Orchestrator.
- **Маршрутизация моделей**: В разделе **Маршрутизация** настройте **Автопереключение основного чата**, чтобы автоматически переходить на резервные модели при ограничениях или ошибках, и **Экономную маршрутизацию подзадач**, чтобы направлять фоновые заголовки, сводки и задачи поиска только для чтения более лёгким моделям, не мешая основному диалогу.
- **Переключатели и приватность**: Любого провайдера можно отключить без потери ключей и выбранных моделей. **Скрыть данные аккаунтов** маскирует пути, аккаунты, адреса и журналы перед снятием скриншотов.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Сохранённые аккаунты Google со значками ULTRA, PRO и FREE и кольцевыми индикаторами квот по группам моделей"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Переключатели провайдеров и встроенный выбор моделей со скрытыми данными аккаунтов"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Маршрутизация моделей: авто-фоллбэк, экономия на подзадачах и живая активность"></a>
</p>

<p align="center"><sub>Маршрутизация моделей: авто-фоллбэк и распределение подзадач (без перезапуска)</sub></p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Подсказка быстрого режима для GPT-6.2 Sol: скорость 2× и повышенный расход"></a><br>
        <sub>Подсказка быстрого режима для GPT-6.2 Sol: скорость 2× и повышенный расход</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Настройки Orchestrator: Gemini 4 Neon планирует, GPT-6.2 Sol выполняет"></a><br>
        <sub>Настройки Orchestrator: Gemini 4 Neon планирует, GPT-6.2 Sol выполняет</sub>
      </p>
    </td>
  </tr>
</table>

## Сессии и сеть

Эти инструменты работают в режиме только для чтения внутри `regravity.exe` без модификации Antigravity — или прямо в самом Antigravity через плагин ниже.

- **Расход сессий**: Просматривайте общую сумму токенов, долю попаданий в кэш, ориентировочную стоимость API, ежедневную активность, разбивку по моделям и рабочим пространствам, а также предупреждения о состоянии кэша.
- **Сессии и локальные заметки**: полнотекстовый поиск по локальным диалогам, переключение блоков размышлений и инструментов, экспорт в Markdown и очистка в Корзину. Отдельная вкладка **Заметки** хранит локальные заметки (время, ID/название сессии и проект), конвертирует пины в заметки в один клик и позволяет Antigravity читать и сохранять их через Skill и MCP Regravity.
- **Проверка сети**: Проверяйте маршрутизацию через прокси/TUN и регионы выхода IPv4/IPv6, доступность ИИ-сервисов, запускайте тест скорости по запросу и копируйте обезличенный диагностический отчёт.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Локальный архив сессий в тёмной теме с закладками, блоком рассуждений и переключателем вызовов инструментов"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Страница локальных заметок в тёмной теме с поиском, тегами проекта/сессии, Markdown и действиями копирования/перехода"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Панель расхода сессий со сводкой по токенам, тепловой картой активности и дневной динамикой"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Проверка сети со скрытым прокси и регионами выхода IPv4/IPv6, тестом скорости и доступностью ИИ-сервисов"></a>
</p>

## Плагин для Antigravity

Для **Windows, macOS и Linux** (**Antigravity 2.39+** и **Node.js 22.5+**) [`plugins/regravity`](../../plugins/regravity/README.md) добавляет **Сессии и заметки**, **Внешние сессии** (Codex, Claude Code, Cursor, OpenCode), **Расход**, **Проверку сети**, **Функции** и доступные в чате инструменты (включая чтение и сохранение закреплённых сообщений и заметок) прямо в боковую и дополнительную панели Antigravity без изменения клиента.

- **В Windows с `regravity.exe`**: Включайте **Сопутствующий плагин и Skill** прямо в разделе **Функции** (только по вашему выбору; локальные правки всегда сохраняются, а автообновление неизменённых файлов включается отдельно).
- **Автономно / macOS / Linux**: Скачайте `regravity-plugin-v<version>.zip` со страницы [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) и распакуйте в папку плагинов Antigravity, либо вставьте запрос ниже в любой чат Antigravity для автоматической установки или обновления:

```text
Установи (или обнови) плагин Regravity: проверь наличие Node.js 22.5+, загрузи только каталог plugins/regravity из https://github.com/wadewu-ml/regravity в глобальную папку плагинов Antigravity (~/.gemini/config/plugins/regravity на macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity на Windows), удали временные файлы и не редактируй вручную ~/.gemini/config/config.json. Убедись, что плагин и сервер regravity_studio готовы, и дай ссылку [Regravity](customization://regravity).
```

Подробности ручной установки и сравнение с `regravity.exe` смотрите в **[Руководстве по плагину Regravity](../../plugins/regravity/README.md)**.

## Обновление и восстановление

- **Обновление**: Проверьте **Настройки**, когда появится синяя точка, или замените `regravity.exe`. После обновления Antigravity просто снова откройте Regravity, чтобы в один клик восстановить прежний язык и набор функций.
- **Восстановление**: Сохраните работу, закройте Antigravity и выберите **Настройки → Восстановить оригинал**. Не удаляйте `resources/app.asar.clean-backup`. Мгновенные хуки и сопутствующий плагин можно отключать по отдельности в разделе **Функции**.

<details>
<summary>Команды PowerShell, сборка из исходников и устранение неполадок</summary>

Замените `en` на любой код языка из списка `.\regravity.exe locales`.

| Действие | Команда |
| --- | --- |
| Список языков | `.\regravity.exe locales` |
| Применить русский язык | `.\regravity.exe apply --locale ru` |
| Применить элементы чата | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Включить / отключить модели | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Хук памятки после сжатия | `.\regravity.exe rehydrate --enable` / `--disable` |
| Сопутствующий плагин | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Статус / диагностика / возврат | `.\regravity.exe status` / `doctor` / `restore` |

- **Сборка из исходного кода** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

- **Отсутствует WebView2 при запуске**: Установите [среду выполнения Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) и перезапустите `regravity.exe`.

</details>

---

## Отказ от ответственности

1. Это неофициальный проект, поддерживаемый сообществом, который не связан с Google или Antigravity, не одобрен и не авторизован ими.
2. Google Antigravity и связанные с ним товарные знаки принадлежат соответствующим правообладателям.
3. Этот инструмент предоставляется для личного и образовательного использования. Пожалуйста, соблюдайте условия использования соответствующего программного обеспечения.

[Лицензия MIT](../../LICENSE) · [Авторы переводов и лицензии](../../assets/patches/TRANSLATION-NOTICES.txt)
