<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity despega; Regravity lo trae de vuelta a tu idioma y bajo tu control.</em></p>
  <p>Suite de mejoras para <strong>Google Antigravity</strong>: herramienta de escritorio para Windows con 18 traducciones de interfaz, cuotas en el chat, control de esfuerzo de razonamiento, barra flotante, cambio de cuentas y modelos externos/enrutamiento — más un plugin multiplataforma sin parches para sesiones, uso, prueba de red y barreras de seguridad.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Descargar la última versión de Regravity para Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versiones en GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Probado con Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licencia MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <strong>Español</strong> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Inicio rápido](#inicio-rápido) · [Controles del chat](#controles-del-chat) · [Modelos](#cuentas-y-modelos) · [Sesiones](#sesiones-y-red) · [Plugin](#plugin-para-antigravity) · [Restaurar](#actualizar-y-restaurar) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Selector de modelos del chat y control del nivel de razonamiento"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Panel de métricas de sesión y cuota restante sobre el anillo junto al selector de modelos"></a>
</p>

<p align="center"><sub>Selector de modelos del chat y control del nivel de razonamiento · Métricas de sesión y cuotas de modelos</sub></p>

## Inicio rápido

> [!TIP]
> **Dos formas de usar Regravity (por separado o juntas sin conflictos):**
> - **Herramienta de escritorio `regravity.exe` (Windows x64, abajo)** — aplica mejoras al cliente una sola vez (18 traducciones de interfaz, anillo de cuota en el chat, nivel de razonamiento, barra flotante, cambio de cuenta de Google y modelos externos con enrutamiento), además de vistas propias de sesiones y red. Puedes cerrar `regravity.exe` tras aplicar.
> - **[Plugin Regravity](#plugin-para-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — complemento sin parches integrado en la barra lateral y el panel auxiliar de Antigravity (Sesiones, Uso y salud de caché, Prueba de red y velocidad, herramientas del Agente, memoria poscompactación y barreras de seguridad); se mantiene tras actualizar Antigravity.

[Descarga regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) para **Windows x64** y ábrelo directamente. La configuración admite 19 idiomas.

1. **Comprueba la carpeta.** Usa **Cambiar ubicación** para seleccionar la carpeta que contiene `Antigravity.exe` si hace falta.
2. **Elige tus opciones.** Selecciona una de las 18 traducciones en **Idioma** o mantén el inglés. En **Funciones**, activa solo los controles que necesites. La traducción no modifica tus mensajes ni el historial del chat.
3. **Guarda tu trabajo** y cierra Antigravity. Pulsa **Aplicar cambios**. Cuando Antigravity vuelva a abrirse, puedes cerrar Regravity.

> [!WARNING]
> Si Antigravity sigue activo en la bandeja del sistema, ciérralo desde allí. **Forzar el cierre y volver a intentarlo** puede interrumpir sesiones activas y descartar cambios sin guardar.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Ventana de configuración de Regravity con Antigravity v2.40.0, navegación lateral y chino simplificado seleccionado"></a>
</p>

<p align="center"><sub>Configuración en Antigravity 2.40.0</sub></p>

## Controles del chat

| Activar en Funciones | Dónde usarlo |
| --- | --- |
| **Métricas de sesión** | Pasa el cursor sobre el anillo junto al selector de modelos para ver las cuotas de 5 horas y semanales con sus horas de reinicio. Tras una llamada, consulta uso de contexto, velocidad, aciertos de caché y tiempo hasta el primer token. |
| **Control del nivel de razonamiento** | Abre el selector de modelos, arrastra hasta un nivel compatible y suelta para aplicarlo. |
| **Barra de estado flotante** | Sigue chats en segundo plano, detecta solicitudes de aprobación y haz clic en una fila para volver. Contrae la barra o ajusta la opacidad y el sonido desde su panel. |
| **Apoyo de memoria poscompactación** | Tras compactarse un chat largo, la siguiente invocación recibe un resumen único con peticiones, pasos activos, errores recientes, archivos y estado de Git disponible. |

Los tres primeros controles modifican `app.asar` al pulsar **Aplicar cambios**. **Apoyo de memoria poscompactación** actúa al instante sin reiniciar: registra un hook `PreInvocation` en `~/.gemini/config/hooks.json` (con Node.js, Python 3 o PowerShell), filtra secretos habituales y limita el resumen a 16 KiB (déjalo apagado si no deseas incluir datos del espacio de trabajo). Si también instalas el [Plugin Regravity](#plugin-para-antigravity), ambos comparten estado y evitan duplicados automáticamente.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barra de estado flotante en modo claro con minicápsula contraída y en modo oscuro con panel de ajustes integrado"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Selector de modelos con el nivel de razonamiento en Alto"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Selector de modelos con el nivel de razonamiento en Máximo"></a>
</p>

<p align="center"><sub>Comparar nivel de razonamiento Alto y Máximo</sub></p>

## Cuentas y modelos

> [!IMPORTANT]
> Las funciones que parchean el cliente (traducción, controles en el chat, cambio de cuenta de Google y modelos externos) requieren una versión verificada de Antigravity (actualmente **2.41.1** en Windows x64). Espera a una versión compatible de Regravity antes de actualizar si dependes de modelos externos o cambio de cuentas; las herramientas sin parches (Sesiones, Uso, Red, Apoyo de memoria y el [Plugin Regravity](#plugin-para-antigravity)) siguen funcionando tras actualizar el cliente.

- **Cuentas de Google**: Inicia sesión en Antigravity y pulsa **Guardar cuenta actual** en **Cuentas de Google** (`Google 账号`). Usa **Añadir cuenta de Google** para agregar más cuentas compartiendo proyectos e historial locales, consultar los niveles `FREE`/`PRO`/`ULTRA` y sus cuotas, y alternar con **Cambiar y reiniciar**.
- **ChatGPT y servicios personalizados**: En **Proveedores y modelos** (`供应商和模型`), inicia sesión en ChatGPT, usa **Escanear local** (`扫描本机`) para detectar servidores locales o añade servicios personalizados (**Chat Completions**, **Responses** o **Anthropic Messages**). Elige modelos, pruébalos en lote con **Probar seleccionados**, activa el **modo rápido** en modelos ChatGPT compatibles y habilita opcionalmente la ejecución en Orchestrator.
- **Enrutamiento de modelos**: En **Enrutamiento de modelos** (`模型调度`), el **respaldo automático del chat principal** (ante 429/cuota/5xx, con rotación opcional de cuentas ChatGPT, cadenas por modelo y enfriamiento) y el **enrutamiento económico de subtareas** (subagentes de investigación de solo lectura y títulos/resúmenes en segundo plano, con esfuerzo de razonamiento propio y retorno automático al modelo original) funcionan de forma independiente.
- **Privacidad e interruptores**: Cada proveedor tiene un interruptor independiente; al desactivarlo se conservan las claves y selecciones guardadas. **Ocultar datos de cuenta** (`隐私打码`) enmascara rutas, cuentas, URL, direcciones IP y registros en toda la aplicación.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Cuentas de Google guardadas con insignias ULTRA, PRO y FREE y anillos de cuota por grupo de modelos"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interruptores de proveedores y selección de modelos integrada con datos de cuenta ocultos"></a>
</p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Descripción emergente del modo rápido para GPT-6.2 Sol: velocidad 2× y mayor consumo"></a><br>
        <sub>Descripción emergente del modo rápido para GPT-6.2 Sol: velocidad 2× y mayor consumo</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Ajustes de Orchestrator: Gemini 4 Neon planifica y GPT-6.2 Sol ejecuta"></a><br>
        <sub>Ajustes de Orchestrator: Gemini 4 Neon planifica y GPT-6.2 Sol ejecuta</sub>
      </p>
    </td>
  </tr>
</table>

## Sesiones y red

Estas herramientas de solo lectura funcionan directamente en la ventana de `regravity.exe` sin modificar Antigravity, o de forma nativa dentro de Antigravity mediante el [Plugin Regravity](#plugin-para-antigravity).

- **Uso de sesiones** muestra totales de tokens, aciertos de caché, actividad diaria y uso por modelo. Filtra chats recientes por espacio de trabajo o palabra clave.
- **Sesiones** busca en el historial local. Lee en Markdown, pliega razonamientos y llamadas a herramientas, guarda marcadores con notas, exporta a Markdown o envía sesiones antiguas a la Papelera de reciclaje.
- **Prueba de red** compara la configuración de proxy y las regiones IPv4/IPv6. Ejecuta pruebas de servicios de IA o incluye sitios de streaming, mide velocidad y jitter, y copia un informe censurado.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Panel de uso de sesiones con resumen de tokens, mapa de calor de actividad y tendencia diaria"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archivo de sesiones locales en modo oscuro con marcadores, bloque de razonamiento e interruptor de llamadas a herramientas"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Comprobación de red con proxy y regiones de salida IPv4/IPv6 enmascaradas, prueba de velocidad y estado de servicios de IA"></a>
</p>

## Plugin para Antigravity

En **Windows, macOS y Linux** (**Antigravity 2.39+** con **Node.js 22.5+**), el plugin sin parches de [`plugins/regravity`](../../plugins/regravity/README.md) se abre directamente desde la barra lateral izquierda o el panel auxiliar (`+`) de Antigravity sin modificar `app.asar`:

- **Espacio de 4 pestañas y herramientas del Agente**: Explora **Sesiones** locales (notas en marcadores, adjuntar cápsula de traspaso al chat, exportar `.md` a `~/Downloads`), revisa **Uso y salud de caché**, ejecuta **Prueba de red y velocidad Cloudflare** o pídeselo directamente al Agente en el chat (`~115 tokens` en reposo).
- **Hooks instantáneos**: Activa o pausa **Apoyo de memoria poscompactación** (activo por defecto), **Aviso al finalizar tareas largas** y **Confirmación de comandos destructivos / archivos sensibles** sin reiniciar (`0 ms` de sobrecarga cuando están desactivados).

**Instalación o actualización en un clic con el Agente (pega este mensaje en el chat de Antigravity):**

```text
Instala (o actualiza) el plugin Regravity por mí: comprueba que Node.js 22.5+ esté instalado, descarga únicamente el directorio plugins/regravity de https://github.com/wadewu-ml/regravity en mi carpeta global de plugins de Antigravity (~/.gemini/config/plugins/regravity en macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity en Windows), limpia los archivos temporales y no edites manualmente ~/.gemini/config/config.json. Confirma que el plugin y el servidor regravity_studio estén listos y dame el enlace [Regravity](customization://regravity).
```

Consulta la **[Guía del plugin Regravity](../../plugins/regravity/README.md)** para la instalación manual y la comparativa completa con `regravity.exe`.

## Actualizar y restaurar

- **Actualizar** desde **Ajustes** cuando aparezca el punto azul, o sustituyendo el ejecutable. Vuelve a abrir Regravity y pulsa **Volver a aplicar** tras actualizar el cliente o la herramienta. Al abrir la ventana también se actualiza el apoyo de memoria si está activado.
- **Restaurar** guardando tu trabajo, cerrando Antigravity y eligiendo **Ajustes → Restaurar original**. Conserva `resources/app.asar.clean-backup` en su sitio. Para quitar el apoyo de memoria, desactívalo por separado en **Funciones**.

## PowerShell

Sustituye `en` por cualquier código de idioma listado en `.\regravity.exe locales`.

| Tarea | Comando |
| --- | --- |
| Listar códigos de idioma | `.\regravity.exe locales` |
| Aplicar español | `.\regravity.exe apply --locale es` |
| Aplicar métricas / control / barra | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Activar / desactivar proveedores | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Apoyo de memoria poscompactación | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| Estado / diagnóstico / restaurar | `.\regravity.exe status` / `doctor` / `restore` |

- **Compilar desde el código fuente** (Windows, PowerShell 7, Go 1.26.3+, CLI de Wails v2): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Solución de problemas

- **Falta WebView2 al iniciar** — Instala el [entorno de ejecución de Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) y vuelve a ejecutar `regravity.exe`.

---

## Descargo de responsabilidad

1. Este es un proyecto no oficial mantenido por la comunidad y no está afiliado, respaldado ni autorizado por Google o Antigravity.
2. Google Antigravity y las marcas comerciales relacionadas pertenecen a sus respectivos propietarios.
3. Esta herramienta se proporciona para uso personal y educativo. Asegúrese de cumplir con los términos de servicio de software relevantes.

[Licencia MIT](../../LICENSE) · [Créditos y licencias de traducción](../../assets/patches/TRANSLATION-NOTICES.txt)
