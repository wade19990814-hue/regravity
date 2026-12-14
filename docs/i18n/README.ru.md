<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><strong>Переключайтесь между Gemini и ChatGPT в Google Antigravity и проверяйте остаток квоты прямо в чате.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Скачать последнюю версию Regravity для Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Выпуски на GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-26344D?style=for-the-badge" alt="Проверено с Antigravity App 2.40.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Лицензия MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <strong>Русский</strong> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Быстрый старт](#быстрый-старт) · [Управление в чате](#управление-в-чате) · [Модели](#аккаунты-и-модели) · [Сессии](#сессии-и-сеть) · [Восстановление](#обновление-и-восстановление) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Меню выбора моделей чата и ползунок уровня рассуждений"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Панель показателей сессии и остатка квот по моделям над кольцом рядом с переключателем модели"></a>
</p>

<p align="center"><sub>Меню выбора моделей чата и ползунок уровня рассуждений · Метрики сессии и квоты моделей</sub></p>

## Быстрый старт

[Скачайте regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) для **Windows x64** и запустите напрямую без установки. Окно настройки поддерживает 19 языков.

1. **Проверьте папку установки.** При необходимости нажмите **Изменить местоположение** и выберите папку с `Antigravity.exe`.
2. **Выберите параметры.** В разделе **Язык** выберите один из 18 переводов или оставьте английский. В разделе **Функции** включите только нужные элементы. Перевод не затрагивает ваши запросы и историю чатов.
3. **Сохраните работу** и закройте Antigravity. Нажмите **Применить изменения**. Когда Antigravity откроется снова, Regravity можно закрыть.

> [!WARNING]
> Если после закрытия окна Antigravity остаётся в системном трее, выйдите из него там. **Принудительно выйти и повторить попытку** прерывает активные сессии и может привести к потере несохранённых правок.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Окно настроек Regravity с Antigravity v2.40.0, боковой навигацией и выбранным упрощённым китайским"></a>
</p>

<p align="center"><sub>Настройка для Antigravity 2.40.0</sub></p>

## Управление в чате

| Включить в «Функции» | Где использовать |
| --- | --- |
| **Показатели сеанса** | Наведите указатель на кольцо рядом с выбором модели, чтобы увидеть 5-часовые и недельные квоты и время сброса. После вызова доступны расход контекста, скорость, попадания в кэш и задержка до первого токена. |
| **Ползунок уровня рассуждений** | Откройте меню выбора модели, перетащите ползунок на поддерживаемый уровень и отпустите для применения. |
| **Плавающая строка состояния** | Следите за фоновыми чатами и запросами подтверждения; нажмите на строку, чтобы вернуться в диалог. Панель можно свернуть или настроить в ней прозрачность и звук. |
| **Памятка после сжатия** | После сжатия длинного диалога следующий вызов один раз дополняется сводкой запросов, текущих шагов, недавних ошибок, файлов и доступного статуса Git. |

Памятка начинает работать сразу. Она регистрирует хук `PreInvocation` в `~/.gemini/config/hooks.json`, используя Node.js, Python 3 или PowerShell. Сводка фильтрует типовые секреты и по умолчанию ограничена 16 КиБ. Оставьте функцию выключенной, если не хотите передавать сведения о рабочем пространстве в контекст модели. На macOS, Linux или на Windows без патча клиента можно использовать отдельный плагин для Antigravity 2.39+ — [Regravity Memory Aid](../../plugins/regravity-memory-aid/README.md).

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Плавающая строка состояния в светлой теме со свёрнутой мини-капсулой и в тёмной теме со встроенной панелью настроек"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Меню выбора модели с высоким уровнем рассуждений"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Меню выбора модели с максимальным уровнем рассуждений"></a>
</p>

<p align="center"><sub>Сравнить высокий и максимальный уровни рассуждений</sub></p>

## Аккаунты и модели

> [!IMPORTANT]
> Переключение аккаунтов Google и подключение внешних моделей требуют проверенной сборки Antigravity (сейчас **2.40.0** для Windows x64). Если вы пользуетесь этими функциями, отложите обновление Antigravity до выхода совместимой версии Regravity.

- **Аккаунты Google**: Войдите в Antigravity, затем нажмите **Сохранить текущий аккаунт** в разделе **Аккаунты Google**. Нажмите **Добавить аккаунт Google**, чтобы добавить другие аккаунты с общими локальными проектами и историей, проверяйте тарифы `FREE`/`PRO`/`ULTRA` и квоты и переключайтесь через **Переключить и перезапустить**.
- **ChatGPT и пользовательские сервисы**: В разделе **Провайдеры и модели** войдите в ChatGPT или добавьте OpenAI-совместимые сервисы (**Chat Completions** или **Responses**, включая локальные loopback-шлюзы). Выберите модели, протестируйте их пакетом через **Проверить выбранные**, переключайте **Fast mode** (быстрый режим) для поддерживаемых моделей ChatGPT и при необходимости включайте выполнение в Orchestrator по типу провайдера.
- **Приватность и управление**: У каждого провайдера отдельный переключатель — отключение сохраняет ключи и выбранные модели. **Скрыть данные аккаунтов** маскирует пути, аккаунты, URL, IP-адреса и журналы во всём приложении.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Сохранённые аккаунты Google со значками ULTRA, PRO и FREE и кольцевыми индикаторами квот по группам моделей"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Переключатели провайдеров и встроенный выбор моделей со скрытыми данными аккаунтов"></a>
</p>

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

Эти инструменты работают прямо в Regravity без модификации Antigravity.

- **Расход сессий** показывает общее число токенов, попадания в кэш, активность по дням и распределение по моделям. Недавние чаты можно фильтровать по рабочему пространству или ключевому слову.
- **Сессии** выполняет поиск по локальной истории. Читайте диалоги в Markdown, сворачивайте рассуждения и вызовы инструментов, добавляйте закладки с заметками, экспортируйте в Markdown или перемещайте старые сессии в Корзину.
- **Проверка сети** сравнивает настройки прокси и регионы IPv4/IPv6. Проверяйте доступность ИИ-сервисов или добавляйте стриминговые сайты, измеряйте скорость и джиттер и копируйте обезличенный отчёт.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Панель расхода сессий со сводкой по токенам, тепловой картой активности и дневной динамикой"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Локальный архив сессий в тёмной теме с закладками, блоком рассуждений и переключателем вызовов инструментов"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Проверка сети со скрытым прокси и регионами выхода IPv4/IPv6, тестом скорости и доступностью ИИ-сервисов"></a>
</p>

## Обновление и восстановление

- **Обновление**: Откройте **Настройки**, когда появится синяя точка, или замените исполняемый файл. После обновления клиента или самой утилиты откройте Regravity и нажмите **Применить повторно**. Открытие окна настройки также обновляет скрипт включённой памятки.
- **Восстановление**: Сохраните работу, закройте Antigravity и выберите **Настройки → Восстановить оригинал**. Не удаляйте `resources/app.asar.clean-backup` из папки установки. Чтобы убрать памятку после сжатия, отключите её отдельно в разделе **Функции**.

## PowerShell

Вместо `en` можно указать любой код языка из `.\regravity.exe locales`.

| Действие | Команда |
| --- | --- |
| Список кодов языков | `.\regravity.exe locales` |
| Применить русский язык | `.\regravity.exe apply --locale ru` |
| Применить показатели / ползунок / панель | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Включить / отключить провайдеры | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Памятка после сжатия | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Статус / диагностика / возврат | `.\regravity.exe status` / `doctor` / `restore` |

- **Сборка из исходного кода** (Windows, PowerShell 7, Go 1.26.3+, Wails v2 CLI): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Устранение неполадок

- **Отсутствует WebView2 при запуске** — Установите [среду выполнения Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) и перезапустите `regravity.exe`.

---

## Отказ от ответственности

1. Это неофициальный проект, поддерживаемый сообществом, который не связан с Google или Antigravity, не одобрен и не авторизован ими.
2. Google Antigravity и связанные с ним товарные знаки принадлежат соответствующим правообладателям.
3. Этот инструмент предоставляется для личного и образовательного использования. Пожалуйста, соблюдайте условия использования соответствующего программного обеспечения.

[Лицензия MIT](../../LICENSE) · [Авторы переводов и лицензии](../../assets/patches/TRANSLATION-NOTICES.txt)
