<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Cambia de modelo en Google Antigravity, retoma el trabajo de otras herramientas y conserva las decisiones clave en un chat nuevo.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Descargar la última versión de Regravity para Windows x64"></a>
    <a href="#plugin-para-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versiones en GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Probado con Antigravity App 2.42.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licencia MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <strong>Español</strong> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Inicio rápido](#inicio-rápido) · [Controles del chat](#controles-del-chat) · [Modelos](#cuentas-y-modelos) · [Sesiones](#sesiones-y-red) · [Plugin](#plugin-para-antigravity) · [Restaurar](#actualizar-y-restaurar)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#cuentas-y-modelos">Elige Gemini, ChatGPT o Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Selector de modelos del chat y control del nivel de razonamiento"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#plugin-para-antigravity">Copia el resumen de Codex en un chat nuevo</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Copia el resumen de Codex en un chat nuevo"></a><br>
      <strong><a href="#controles-del-chat">Inicia un chat solo con lo que fijaste</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Panel de pines de mensajes en chat con inyección Siempre/Siguiente 1x, pin personalizado y Nuevo chat con pines"></a>
    </td>
  </tr>
</table>

## Inicio rápido

Regravity viene en dos formatos que funcionan por separado o juntos:
- **[Plugin para Antigravity](#plugin-para-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — se ejecuta dentro de Antigravity sin parchear el cliente, de modo que sigue funcionando tras las actualizaciones.
- **`regravity.exe` (Windows x64)** — ventana portable de configuración para traducciones de interfaz, controles superpuestos del chat, cambio de cuentas de Google, modelos externos y herramientas integradas de sesiones y red. Puedes cerrarla en cuanto apliques los cambios.

[Descarga regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) y ábrelo directamente (el menú inferior izquierdo ofrece 19 idiomas para la configuración):

1. **Confirma la carpeta de instalación.** Usa **Cambiar ubicación** si instalaste Antigravity en una ruta personalizada.
2. **Elige idioma y funciones.** Selecciona un idioma en **Idioma** (o mantén el inglés) y activa las opciones que quieras en **Funciones**. La traducción solo afecta a los textos de la interfaz y nunca toca tus mensajes ni tu historial.
3. **Cierra Antigravity y aplica.** Guarda tu trabajo, sal completamente de Antigravity y pulsa **Aplicar cambios**. Cuando Antigravity vuelva a abrirse, puedes cerrar Regravity.

> [!WARNING]
> Si Antigravity se minimiza a la bandeja del sistema al cerrarlo, sal primero desde la bandeja. **Forzar el cierre y volver a intentarlo** puede interrumpir sesiones activas y perder cambios sin guardar.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Ventana de configuración de Regravity con Antigravity v2.42.0, navegación lateral y chino simplificado seleccionado"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Panel de métricas de sesión y cuota restante sobre el anillo junto al selector de modelos"></a>
</p>

<p align="center"><sub>Configuración en Antigravity 2.42.0 · Métricas de sesión y cuotas de modelos</sub></p>

## Controles del chat

| Función | Qué hace |
| --- | --- |
| **Métricas de sesión** | Pasa el cursor sobre el anillo junto al selector de modelos para ver cuotas de 5 horas y semanales, horas de reinicio, uso de contexto, velocidad y aciertos de caché. |
| **Control del nivel de razonamiento** | Ajusta los niveles de razonamiento compatibles directamente desde el selector de modelos. |
| **Barra de estado flotante** | Supervisa tareas en segundo plano y aprobaciones pendientes desde una barra compacta siempre visible; haz clic en cualquier fila para volver de inmediato. |
| **Pines de mensajes en chat** | Fija mensajes, fragmentos seleccionados o pines personalizados en la barra lateral con salto exacto al párrafo; en el panel pulsa una vez el botón de inyección para el siguiente turno y otra vez para cada turno, o abre un chat nuevo solo con tus pines. |
| **Apoyo de memoria poscompactación** | Cuando se comprime una conversación larga, recupera automáticamente los objetivos recientes, pasos activos, reglas fijadas y contexto del espacio de trabajo en el siguiente turno. |
| **Barreras de seguridad** | Pide confirmación antes de ejecutar comandos destructivos en el terminal o acceder a archivos sensibles como `.env` y claves privadas. |

Las cuatro primeras funciones se aplican juntas al pulsar **Aplicar cambios**. **Apoyo de memoria poscompactación** y **Barreras de seguridad** entran en vigor al instante sin reiniciar y evitan ejecuciones duplicadas automáticamente si también activas el plugin de Antigravity.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barra de estado flotante en modo claro con minicápsula contraída y en modo oscuro con panel de ajustes integrado"></a>

## Cuentas y modelos

> [!IMPORTANT]
> Las funciones que parchean el cliente (traducciones, controles del chat, cambio de cuenta y modelos externos) dependen de una compilación verificada para Windows — actualmente **Antigravity 2.42.0**. Si dependes de ellas, espera a una versión compatible de Regravity antes de actualizar Antigravity. Las vistas de solo lectura y el plugin siguen funcionando tras actualizar el cliente.

- **Cuentas de Google**: Inicia sesión en Antigravity y pulsa **Guardar cuenta actual** en **Cuentas de Google** (`Google 账号`). Añade más cuentas para comparar cuotas en paralelo y alternar con **Cambiar y reiniciar** conservando proyectos e historial locales.
- **ChatGPT y servicios personalizados**: En **Proveedores y modelos** (`供应商和模型`), inicia sesión en ChatGPT, escanea pasarelas locales de modelos o añade endpoints compatibles con OpenAI y Anthropic. Elige modelos en línea, prueba conexiones, activa el **modo rápido** en modelos ChatGPT compatibles y permite opcionalmente la ejecución con Orchestrator.
- **Enrutamiento**: En **Enrutamiento** (`模型调度`), configura el **Respaldo automático del chat principal** para pasar automáticamente a modelos de reserva ante límites de uso o errores, y el **Enrutamiento económico de subtareas** para enviar consultas de investigación de solo lectura o títulos/resúmenes en segundo plano a modelos más ligeros sin interrumpir tu chat principal.
- **Interruptores y privacidad**: Puedes desactivar cualquier proveedor sin perder sus claves ni su selección de modelos. **Ocultar datos de cuenta** (`隐私打码`) enmascara rutas, cuentas, direcciones y registros antes de hacer capturas de pantalla.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Cuentas de Google guardadas con insignias ULTRA, PRO y FREE y anillos de cuota por grupo de modelos"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interruptores de proveedores y selección de modelos integrada con datos de cuenta ocultos"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Panel de enrutamiento de modelos con respaldo automático, subtareas y actividad en vivo"></a>
</p>

<p align="center"><sub>Enrutamiento de modelos: respaldo automático y subtareas (sin reiniciar)</sub></p>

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

Estas herramientas son de solo lectura y funcionan dentro de `regravity.exe` sin parchear Antigravity — o directamente dentro de Antigravity con el plugin de abajo.

- **Uso de sesiones**: Revisa totales de tokens, tasa de aciertos de caché, coste estimado de API, actividad diaria, desglose por modelo o espacio de trabajo y alertas de salud de caché.
- **Sesiones y Notas locales**: Busca conversaciones locales, salta entre coincidencias, alterna bloques de pensamiento y herramientas, exporta Markdown o envía sesiones antiguas a la Papelera. La subpágina **Notas** permite crear, buscar, copiar (con fecha, ID/título de sesión y proyecto) y convertir pines en notas con un clic, accesibles desde Antigravity mediante Regravity Skill y MCP.
- **Prueba de red**: Revisa el enrutamiento proxy/TUN y las regiones de salida IPv4/IPv6, comprueba la disponibilidad de servicios de IA, ejecuta una prueba de velocidad bajo demanda y copia un informe de diagnóstico censurado.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archivo de sesiones locales en modo oscuro con marcadores, bloque de razonamiento e interruptor de llamadas a herramientas"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Página local de Notas en modo oscuro con búsqueda, etiquetas de proyecto/sesión, Markdown y acciones de copia/salto"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Panel de uso de sesiones con resumen de tokens, mapa de calor de actividad y tendencia diaria"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Comprobación de red con proxy y regiones de salida IPv4/IPv6 enmascaradas, prueba de velocidad y estado de servicios de IA"></a>
</p>

## Plugin para Antigravity

Para **Windows, macOS y Linux** (**Antigravity 2.39+** y **Node.js 22.5+**), [`plugins/regravity`](../../plugins/regravity/README.md) lleva **Sesiones y notas**, **Sesiones externas** (Codex, Claude Code, Cursor, OpenCode), **Uso de sesiones**, **Prueba de red**, **Funciones** y herramientas accesibles desde el chat (incluida la lectura y guardado de pines de conversación y notas) directamente a la barra lateral y al panel auxiliar de Antigravity sin modificar el cliente.

- **En Windows con `regravity.exe`**: Puedes activar **Plugin complementario y Skill** directamente en **Funciones** (es opcional, conserva siempre tus ediciones locales y permite elegir si actualizar automáticamente los archivos sin modificar).
- **Independiente / macOS / Linux**: Descarga `regravity-plugin-v<version>.zip` desde [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) y extráelo en tu carpeta de plugins de Antigravity, o pega el siguiente mensaje en cualquier chat de Antigravity para instalarlo o actualizarlo automáticamente:

```text
Instala (o actualiza) el plugin Regravity por mí: comprueba que Node.js 22.5+ esté instalado, descarga únicamente el directorio plugins/regravity de https://github.com/wadewu-ml/regravity en mi carpeta global de plugins de Antigravity (~/.gemini/config/plugins/regravity en macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity en Windows), limpia los archivos temporales y no edites manualmente ~/.gemini/config/config.json. Confirma que el plugin y el servidor regravity_studio estén listos y dame el enlace [Regravity](customization://regravity).
```

Consulta la **[Guía del plugin Regravity](../../plugins/regravity/README.md)** para ver la instalación manual y la comparativa con `regravity.exe`.

## Actualizar y restaurar

- **Actualizar**: Entra en **Ajustes** cuando aparezca el punto azul, o sustituye `regravity.exe`. Después de actualizar Antigravity, vuelve a abrir Regravity para recuperar en un clic tu configuración anterior de idioma y funciones.
- **Restaurar**: Guarda tu trabajo, cierra Antigravity y elige **Ajustes → Restaurar original**. Mantén `resources/app.asar.clean-backup` en su sitio. Los hooks instantáneos y el plugin complementario pueden desactivarse de forma independiente en **Funciones**.

<details>
<summary>Comandos de PowerShell, compilación desde el código fuente y solución de problemas</summary>

Sustituye `en` por cualquier código de idioma que muestre `.\regravity.exe locales`.

| Tarea | Comando |
| --- | --- |
| Listar idiomas | `.\regravity.exe locales` |
| Aplicar español | `.\regravity.exe apply --locale es` |
| Aplicar controles del chat | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Activar / desactivar modelos | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hook de apoyo de memoria | `.\regravity.exe rehydrate --enable` / `--disable` |
| Plugin complementario | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| Estado / diagnóstico / restaurar | `.\regravity.exe status` / `doctor` / `restore` |

- **Compilar desde el código fuente** (Windows, PowerShell 7, Go 1.26.3+, CLI de Wails v2): `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

- **Falta WebView2 al iniciar**: Instala el [entorno de ejecución de Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) y vuelve a abrir `regravity.exe`.

</details>

---

## Descargo de responsabilidad

1. Este es un proyecto no oficial mantenido por la comunidad y no está afiliado, respaldado ni autorizado por Google o Antigravity.
2. Google Antigravity y las marcas comerciales relacionadas pertenecen a sus respectivos propietarios.
3. Esta herramienta se proporciona para uso personal y educativo. Asegúrese de cumplir con los términos de servicio de software relevantes.

[Licencia MIT](../../LICENSE) · [Créditos y licencias de traducción](../../assets/patches/TRANSLATION-NOTICES.txt)
