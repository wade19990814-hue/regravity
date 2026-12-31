<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity despega; Regravity lo trae de vuelta a tu idioma y bajo tu control.</em></p>
  <p><strong>Cambia de modelo en Google Antigravity, continúa el trabajo de Codex / Claude Code / Cursor / OpenCode y conserva las decisiones clave entre chats.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Descargar la última versión de Regravity para Windows x64"></a>
    <a href="#plugin-para-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Plugin multiplataforma sin parches para Antigravity"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versiones en GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Probado con Antigravity App 2.43.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licencia MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <strong>Español</strong> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Inicio rápido](#inicio-rápido) · [Controles del chat](#controles-del-chat) · [Cuentas y modelos](#cuentas-y-modelos) · [Sesiones y notas](#sesiones-y-red) · [Plugin](#plugin-para-antigravity) · [Restaurar](#actualizar-y-restaurar)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#cuentas-y-modelos">Elige Gemini, ChatGPT o Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Selector de modelos del chat y control del nivel de razonamiento"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#plugin-para-antigravity">Continúa una sesión de Codex en Antigravity</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Continúa una sesión de Codex en Antigravity con un resumen de traspaso"></a><br>
      <strong><a href="#controles-del-chat">Lleva solo tus pines a un chat nuevo</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Panel de pines de mensajes en chat con inyección Siempre/Siguiente 1x, pin personalizado y Nuevo chat con pines"></a>
    </td>
  </tr>
</table>

## Inicio rápido

Elige la configuración adecuada para tu plataforma — ambas comparten los mismos pines y notas locales, y funcionan juntas sin fricciones en Windows:

| Configuración | Plataforma | Ideal para |
| --- | --- | --- |
| **[Plugin sin parches](#plugin-para-antigravity)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Continuar sesiones de Codex / Claude Code / Cursor / OpenCode, explorar sesiones y notas locales, analizar uso, comprobar la red, hooks de memoria y seguridad, y herramientas en el chat — sobrevive a las actualizaciones sin parchear el cliente. |
| **[Aplicación de Windows (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 traducciones de interfaz, anillo de cuotas, control de nivel de razonamiento, pines de mensajes en chat, barra de estado flotante, cambio entre cuentas de Google, ChatGPT/proveedores personalizados y enrutamiento de modelos en vivo. |
| **Aplicación + Plugin complementario** *(Recomendado en Windows)* | Windows x64 | Todos los controles de escritorio en Windows más acceso directo por Skill + MCP a tus pines y notas desde el chat, con deduplicación automática de hooks. |

**En Windows (`regravity.exe`)**: [Descarga regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) y ejecútalo directamente:

1. **Comprueba la carpeta de instalación.** Si Antigravity está en una ruta personalizada, haz clic en **Cambiar ubicación**.
2. Abre **Funciones**. **Activar todo** solo afecta a **Modelos y sesiones**. En **Preferencias de interfaz**, elige un puntero o conserva el del sistema. Selecciona un idioma en **Traducción mejorada**. Para los 15 idiomas integrados, Regravity completa la traducción de menús, bandeja del sistema, diálogos y textos pendientes y mejora la redacción mientras el idioma coincida con el de Antigravity. Para `ar`, `bg`, `hu`, deja Antigravity en **English**. Los controles superpuestos siguen el idioma actual incluso con la traducción desactivada. Tus mensajes y el historial no cambian.
3. Cierra Antigravity por completo, incluida la bandeja del sistema, y pulsa **Aplicar y reiniciar**. Cuando vuelva a abrirse, puedes cerrar Regravity. Los ajustes de **Surte efecto al instante** no requieren reinicio.

**Continúa el trabajo desde otra herramienta de programación (todas las plataformas)**: Instala el [plugin sin parches](#plugin-para-antigravity), activa **Sesiones externas** en **Funciones** y abre **Externas** para explorar en solo lectura tus sesiones locales de Codex, Claude Code, Cursor u OpenCode. Haz clic en **Adjuntar al chat** (o abre **`•••`** para **Copiar para continuar** / **Nuevo chat** / **Exportar**; los entornos sin adjuntar muestran **Copiar para continuar** directamente) para traer un resumen limpio de traspaso a Antigravity.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Funciones agrupadas por necesidad de reinicio, traducción mejorada y puntero"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Panel de métricas de sesión y cuota restante sobre el anillo junto al selector de modelos"></a>
</p>

<p align="center"><sub>Configuración en Antigravity 2.43.0 · Métricas de sesión y anillo de cuotas de modelos</sub></p>

## Controles del chat

Mantén al alcance cuotas, nivel de razonamiento, decisiones críticas y tareas en segundo plano mientras chateas. Actívalos en **Funciones** dentro de `regravity.exe`:

| Función | Cómo usarla |
| --- | --- |
| **Métricas de sesión** | Pasa el cursor sobre el anillo junto al selector de modelos para ver cuotas de 5 horas/semanales, horas de reinicio, uso de contexto, velocidad y aciertos de caché. |
| **Control del nivel de razonamiento** | Abre el selector de modelos y arrastra el control deslizante para cambiar directamente entre los niveles de razonamiento compatibles. |
| **Pines de mensajes en chat** | Haz clic en el icono de pin en cualquier mensaje (o selecciona un fragmento) para fijarlo en la barra lateral; abre el panel de pines para saltar al párrafo exacto, pulsa `+` para crear un pin personalizado, haz clic en **Inyectar** una vez para **Siguiente 1×** o de nuevo para **Siempre**, o pulsa **Nuevo chat con pines** para llevar solo tus pines. |
| **Barra de estado flotante** | Mantén visible una barra compacta siempre encima mientras trabajas en otras ventanas; haz clic en cualquier tarea o aprobación pendiente para volver directo a ese chat. |
| **Apoyo de memoria poscompactación** | Funciona al instante sin reiniciar: cuando un chat largo se comprime, restaura automáticamente en el siguiente turno los objetivos recientes, pasos activos y reglas fijadas. |
| **Barreras de seguridad** | Funciona al instante sin reiniciar: pide confirmación antes de ejecutar comandos destructivos en el terminal o acceder a `.env` y claves privadas. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barra de estado flotante en modo claro con minicápsula contraída y en modo oscuro con panel de ajustes integrado"></a>

## Cuentas y modelos

Gestiona varias cuentas de Google, conecta suscripciones de ChatGPT o APIs compatibles con OpenAI/Anthropic y configura conmutación automática o enrutamiento económico desde un solo lugar.

> [!IMPORTANT]
> Las funciones que parchean el cliente (traducciones, controles del chat, cambio de cuenta y modelos externos) apuntan a una compilación verificada para Windows — actualmente **Antigravity 2.43.0**. Las vistas de solo lectura y el plugin siguen funcionando tras actualizar el cliente.

- **Cuentas de Google**: Inicia sesión dentro de Antigravity y haz clic en **Guardar cuenta actual** en **Cuentas de Google**. Guarda varias cuentas para comparar cuotas en vivo lado a lado y alterna con **Cambiar y reiniciar** sin perder proyectos locales ni historial.
- **ChatGPT y servicios personalizados**: En **Proveedores y modelos**, inicia sesión en ChatGPT, escanea pasarelas locales de modelos o añade endpoints compatibles con OpenAI / Anthropic. Selecciona modelos en línea, prueba conexiones, activa el **Modo rápido** y habilita opcionalmente la ejecución con Orchestrator.
- **Enrutamiento de modelos**: En **Enrutamiento**, activa el **Respaldo automático del chat principal** para cambiar automáticamente a modelos de reserva ante límites de tasa o errores, y el **Enrutamiento económico de subtareas** para enviar investigación de solo lectura o títulos/resúmenes a modelos más ligeros. Los cambios se aplican en vivo sin reiniciar Antigravity.
- **Máscara de privacidad**: Activa **Ocultar datos de cuenta** abajo a la izquierda antes de hacer capturas para ocultar rutas, cuentas, direcciones de servicios y registros.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Cuentas de Google guardadas con insignias ULTRA, PRO y FREE y anillos de cuota por grupo de modelos"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interruptores de proveedores y selección de modelos integrada con datos de cuenta ocultos"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Panel de enrutamiento de modelos con respaldo automático, subtareas y actividad en vivo"></a>
</p>

<p align="center"><sub>Enrutamiento de modelos: respaldo automático del chat principal y enrutamiento económico de subtareas (en vivo sin reiniciar)</sub></p>

<details>
<summary>Capturas del modo rápido y del selector de modelos de Orchestrator</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Descripción emergente del modo rápido para GPT-6.2 Sol: velocidad 2× y mayor consumo"></a><br>
        <sub>Descripción emergente del modo rápido para GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Ajustes de Orchestrator: Gemini 4 Neon planifica y GPT-6.2 Sol ejecuta"></a><br>
        <sub>Orchestrator: Gemini 4 Neon planifica, GPT-6.2 Sol ejecuta</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Sesiones y red

Estas herramientas funcionan sin parchear Antigravity — dentro de `regravity.exe` o directamente dentro de Antigravity mediante el plugin de abajo.

- **Sesiones**: Busca a texto completo en conversaciones locales, alterna bloques de pensamiento y herramientas, copia resúmenes de traspaso, exporta Markdown o mueve sesiones antiguas de forma segura a la Papelera del sistema.
- **Notas locales**: Cambia a la subpágina **Notas** para crear, buscar, editar y copiar notas Markdown reutilizables (con fecha y hora, sesión de origen y proyecto), convertir cualquier elemento fijado en una nota con un clic (**Guardar como nota**) y dejar que Antigravity lea o guarde notas en el chat mediante el Skill de Regravity.
- **Uso de sesiones**: Revisa totales de tokens, tasa de aciertos de caché, coste estimado de API, mapa de calor de actividad diaria, desglose por modelo o espacio de trabajo y alertas de salud de caché.
- **Prueba de red**: Comprueba las rutas de proxy/TUN, los datos de salida **IPv4 / IPv6** (región, proveedor, ASN) y el acceso a Antigravity y a los servicios de IA. Compara las salidas de ChatGPT, Claude y Cloudflare, comprueba bajo demanda si hay fugas en **UDP/STUN y DNS/ECS del resolutor ascendente**, mide la velocidad y copia un informe sin datos sensibles. Al especificar un proxy se omiten las pruebas de DNS del sistema y UDP. La prueba opcional de STUN por IPv4 puede revelar tu IP pública y no evalúa WebRTC del navegador. Si no hay respuesta, el resultado no es concluyente.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archivo de sesiones locales en modo oscuro con marcadores, pestaña Notas, bloque de razonamiento e interruptor de llamadas a herramientas"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Página local de Notas en modo oscuro con búsqueda, etiquetas de proyecto/sesión, Markdown y acciones de copia/salto"></a>
</p>

<p align="center"><sub>Archivo de sesiones y Notas locales independientes (conversión de pin a nota en un clic y acceso vía Skill)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Resumen de tokens, tendencia diaria y uso por modelo"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Comprobación de red con proxy y regiones de salida IPv4/IPv6 enmascaradas, prueba de velocidad y estado de servicios de IA"></a>
</p>

<p align="center"><sub>Análisis de uso de sesiones · Prueba de red y test de velocidad</sub></p>

## Plugin para Antigravity

- **En Windows con `regravity.exe`**: Es el puente **Skill + MCP** que permite a Antigravity buscar, leer y actualizar tus **pines de conversación** (incluidos los pines no inyectados) y **notas locales** directamente en el chat. Activa **Plugin complementario de Regravity (Skill + MCP)** en **Funciones** (o pulsa **Instalar Skill y MCP** en **Sesiones → Notas**). Los archivos sin modificar se mantienen sincronizados automáticamente cuando Regravity se actualiza, mientras que tus ediciones locales se conservan hasta que decidas sobrescribirlas (con copia de seguridad en la Papelera).
- **En macOS / Linux / instalaciones sin parches** (**Antigravity 2.39+** y **Node.js 22.5+**): [`plugins/regravity`](../../plugins/regravity/README.md) funciona de forma independiente como edición completa sin parches (barra lateral de 5 pestañas + hooks en segundo plano + Skill/MCP). Descarga `regravity-plugin-v<version>.zip` desde [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) y extráelo en tu carpeta de plugins de Antigravity, o pega este prompt en cualquier chat de Antigravity para instalarlo o actualizarlo automáticamente:

```text
Instala (o actualiza) el plugin Regravity por mí: comprueba que Node.js 22.5+ esté instalado, descarga únicamente el directorio plugins/regravity de https://github.com/wadewu-ml/regravity en mi carpeta global de plugins de Antigravity (~/.gemini/config/plugins/regravity en macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity en Windows), limpia los archivos temporales y no edites manualmente ~/.gemini/config/config.json. Confirma que el plugin y el servidor regravity_studio estén listos y dame el enlace [Regravity](customization://regravity).
```

Una vez activado, puedes pedirle directamente a Antigravity en el chat: *«Busca el diseño de autenticación en mis notas locales»*, *«Guarda esta decisión como nota local»*, *«Fija esta regla en la sesión actual»* o *«Comprueba mi conectividad de red de IA»*. Consulta la **[Guía del plugin](../../plugins/regravity/README.md)** para la instalación manual y la comparativa de funciones.

## Actualizar y restaurar

- **Actualizar**: Entra en **Ajustes** cuando aparezca el punto azul, o sustituye `regravity.exe`. Después de actualizar Antigravity, vuelve a abrir Regravity para restaurar tu idioma y funciones con un clic.
- **Restaurar**: Cierra Antigravity y elige **Ajustes → Restaurar original** (mantén `resources/app.asar.clean-backup` en su sitio). Los hooks instantáneos y el plugin complementario pueden desactivarse por separado en **Funciones**.

<details>
<summary>Comandos CLI, compilación desde el código fuente y solución de problemas</summary>

Omite `--locale` para conservar la traducción actual. Usa `--locale en` para seguir el idioma de Antigravity o elige un paquete de la lista de `.\regravity.exe locales`.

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
