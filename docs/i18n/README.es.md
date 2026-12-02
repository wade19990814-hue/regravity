<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Icono de Regravity">
  <h1>Regravity</h1>
  <p><em>Antigravity despega; Regravity lo trae de vuelta a tu idioma y bajo tu control.</em></p>
  <p>La herramienta portátil Regravity amplía <strong>Google Antigravity</strong> en Windows con 18 paquetes de traducción, métricas de sesión y cuotas de modelos, control de nivel de razonamiento, cambio de cuentas de Google y modelos de ChatGPT o compatibles con OpenAI. La ventana de ajustes admite 19 idiomas.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Descargar la última versión de Regravity para Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="Versiones en GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.37.0_tested-18181B?style=flat" alt="Probado con Antigravity App 2.37.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="Licencia MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <strong>Español</strong> · <a href="./README.fr.md">Français</a> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

<br>

<p align="center">
  <a href="../images/language-settings.webp">
    <img src="../images/language-settings.webp" width="580" alt="Ventana de configuración con Antigravity v2.36.0, chino simplificado seleccionado y las opciones de métricas de sesión y control deslizante activadas">
  </a>
  <br>
  <sub>Ventana de configuración de Regravity con Antigravity 2.36.0.</sub>
</p>

## Qué incluye

- **18 paquetes de traducción, sin tocar tus chats** — Traduce ajustes, controles del chat, menús de modelos, menús nativos y avisos de salida (`zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg`) sin alterar tus entradas ni conversaciones.
- **Métricas de sesión y cuotas de modelo** *(opcional)* — Añade una cápsula adaptable junto al selector de modelos (muestra cuotas activas y velocidad de streaming en paneles anchos, o solo el anillo desde el botón del panel) con uso de contexto, velocidad de streaming y total, aciertos de caché, latencia del primer token y horas de reinicio.
- **Control de nivel de razonamiento** *(opcional)* — Integra un control deslizante tipo cápsula en el selector de modelos para modelos compatibles.
- **Recuperación de contexto tras compactación** *(opcional)* — Registra un hook nativo PreInvocation de Antigravity para restaurar objetivos clave y archivos activos tras la compactación de chats largos (efecto inmediato sin parchear el cliente).
- **Proveedores y modelos** *(opcional)* — Cambia entre cuentas de Google con historial local compartido, usa modelos de suscripción de ChatGPT (con modo rápido) o conecta servicios compatibles con OpenAI en el chat y como ejecutores de Orchestrator.
- **Modular y reversible byte a byte** — Cada mejora funciona por separado y también con la interfaz oficial en inglés. Restaura la versión oficial desde una copia limpia de la misma versión de Antigravity en cualquier momento.

## Inicio rápido

> [!TIP]
> Las etiquetas chinas entre paréntesis corresponden a la captura.

Puedes elegir el idioma de la herramienta arriba a la derecha.

### Aplicar ajustes

1. Abre `regravity.exe`. Si la ruta detectada no es correcta, pulsa **Cambiar ubicación** (`更改位置`) y selecciona la carpeta que contiene `Antigravity.exe`.
2. Elige un idioma en **Idioma de la interfaz** (`界面语言`), o deja **English** si solo quieres los controles opcionales.
3. Activa **Métricas de sesión** (`会话指标`) y/o **Control de nivel de razonamiento** (`思考强度滑块`) debajo de la lista de idiomas.
4. Guarda tu trabajo, cierra Antigravity y pulsa **Aplicar cambios** (`应用更改`) abajo a la derecha. Antigravity se reabrirá con tus ajustes (o ábrelo con **Abrir Antigravity** / `打开 Antigravity`), y podrás cerrar la herramienta.

> [!WARNING]
> Si aparece un aviso de que Antigravity sigue abierto, guarda tu trabajo y ciérralo normalmente. **Forzar el cierre y reintentar** (`强制退出并重试`) interrumpe sesiones activas y puede perder cambios sin guardar.

### Volver a aplicar o restaurar

- **Volver a aplicar** — Si una actualización de Regravity cambia las traducciones o las funciones adicionales, pulsa **Volver a aplicar** (`重新应用`) para usar los cambios.
- **Restaurar la versión oficial** — Cierra Antigravity, abre el menú superior derecho (`···`), pulsa **Restaurar la versión oficial** (`还原官方版本`) y confirma.

> [!IMPORTANT]
> La primera vez que aplicas los ajustes, la herramienta guarda una copia intacta en `resources/app.asar.clean-backup` dentro de la carpeta de instalación de Antigravity. Conserva ese archivo para poder restaurarlo.

## Controles opcionales

### Métricas de sesión y cuotas de modelos

- **Antes del primer mensaje** — Pasa el puntero sobre el anillo o el indicador expandido para ver las cuotas de Google por grupo de modelos y periodo. Pasa sobre un porcentaje para ver la hora local de restablecimiento.
- **Tras la primera llamada** — El indicador refleja el uso estimado del contexto. El panel también muestra la **Velocidad de transmisión**, la **Velocidad total** (incluidos los tokens de razonamiento), la tasa de aciertos de caché y el tiempo hasta el primer token. Haz clic en el indicador para fijar o cerrar el panel. El botón del encabezado alterna entre **Automático** y **Solo anillo**.
- **Precisión por panel** — Vistas divididas, chats laterales y subagentes leen la llamada más reciente con datos de su propia sesión local. Un `—` indica dato no disponible.

<p align="center">
  <a href="../images/session-quota-before-first-call.webp">
    <img src="../images/session-quota-before-first-call.webp" width="420" alt="Panel de métricas de sesión y cuota restante por modelo sobre el anillo junto al selector de modelo">
  </a>
  <br>
  <sub>Las cuotas están disponibles de inmediato; las métricas se rellenan tras la primera llamada al modelo.</sub>
</p>

### Control de nivel de razonamiento

Activa **Control de nivel de razonamiento** (`思考强度滑块`) y aplica los cambios. En el selector de modelos de Antigravity, los modelos compatibles muestran un control deslizante encima de la opción de uso: arrástralo para previsualizar y suéltalo para aplicarlo.

<p align="center">
  <a href="../images/thinking-effort-high.webp">
    <img src="../images/thinking-effort-high.webp" height="340" alt="Selector de modelos con el nivel de razonamiento en Alto">
  </a>
  &nbsp;&nbsp;
  <a href="../images/thinking-effort-max.webp">
    <img src="../images/thinking-effort-max.webp" height="340" alt="Selector de modelos con el nivel de razonamiento en Máximo">
  </a>
  <br>
  <sub>Nivel estándar (Alto) y nivel máximo destacado directamente en el menú de modelos.</sub>
</p>

### Recuperación de contexto tras compactación

Activa o desactiva **Recuperación de contexto tras compactación** en Regravity para que surta efecto de inmediato, sin pulsar **Aplicar cambios** ni reiniciar Antigravity:

- **Hook no invasivo y entorno automático** — Selecciona un entorno local disponible en el orden `Node.js → Python 3 → PowerShell`, crea el script auxiliar y añade la entrada `regravity-compact-rehydrate` (`PreInvocation`) a `~/.gemini/config/hooks.json` conservando intactos los demás hooks personalizados. Al desactivarlo se eliminan la entrada y el script (**Restaurar original** solo restaura el archivo del cliente y no modifica `hooks.json`).
- **Se inyecta una sola vez por nueva compactación** — En turnos normales devuelve `{}` al instante con impacto mínimo. Solo cuando aparece una nueva compactación en el registro de conversación inyecta una vez un resumen acotado (petición inicial y peticiones recientes, archivos modificados y consultados recientemente y acciones clave recientes), omitiendo compactaciones antiguas anteriores a la activación.
- **Anonimizado y opcional** — Oculta automáticamente credenciales habituales (tokens Bearer, claves API, claves privadas, etc.) antes de inyectar y limita el tamaño total (16 KB por defecto). Déjalo desactivado si la compactación nativa ya conserva suficiente contexto; actívalo si en chats largos se pierden restricciones iniciales o se vuelven a buscar archivos recién editados.

### Proveedores y modelos

Abre **Proveedores y modelos** en Regravity y actívalo para Antigravity 2.37.0 en Windows x64:

- **Cuentas de Google y suscripción de ChatGPT** — Inicia sesión en Google dentro de Antigravity y pulsa **Guardar cuenta actual** en Regravity. Para usar otra cuenta guardada, pulsa **Cambiar y reiniciar**. Para ChatGPT, inicia sesión en el navegador predeterminado o copia el enlace a otro navegador del equipo; todas las cuentas de Google comparten los proyectos y el historial local. En **Modelos**, selecciona los modelos de ChatGPT y aplícalos una vez para alternarlos en el chat. Para planificar con Neon y ejecutar con GPT, activa la opción de ejecutor Orchestrator antes de aplicar (requiere acceso a Orchestrator en tu cuenta de Google). Para añadir otra cuenta de Google, elige **Añadir cuenta de Google** para respaldar la cuenta actual y reiniciar Antigravity en su pantalla de inicio de sesión, e inicia sesión allí. Regravity guarda la cuenta nueva automáticamente.
- **Servicios personalizados compatibles con OpenAI** — En **Proveedores → Servicios personalizados**, introduce nombre y URL base API, y añade una clave API solo si el servicio requiere autenticación (déjala en blanco para servicios sin autenticación); elige **Chat Completions** (predeterminado) o **Responses** (las pasarelas locales como Magpie admiten URLs locales como `http://127.0.0.1:3425/v1`). En **Modelos** obtén la lista o añade un ID exacto y selecciona chips entre servicios; en **Ajustes del modelo** puedes probar texto y herramientas o definir la ventana de contexto (vacío usa el valor del proveedor; 8.192 tokens por defecto). Para usar también modelos de servicios personalizados como ejecutores de Orchestrator, activa **Permitir que Orchestrator use modelos de servicios personalizados como ejecutores** antes de aplicar y confirma la ventana de contexto en **Ajustes del modelo** (requiere acceso a Orchestrator en tu cuenta de Google).
- **Interruptores independientes, modo rápido y privacidad** — ChatGPT y cada servicio personalizado tienen interruptores separados; un servicio nuevo empieza desactivado y pasa a pendiente al elegir su primer modelo: pulsa **Aplicar y reiniciar** para activarlo o **Descartar cambios** para descartar los cambios pendientes. Al desactivarlo se ocultan sus modelos manteniendo cuentas, claves, selecciones y los ajustes de ejecutor de Orchestrator. En modelos ChatGPT compatibles, haz clic en el rayo junto al nombre para alternar el **modo rápido** (contorno = desactivado, sólido = activado; consume más cuota de suscripción; guardado por cuenta y modelo, independiente del nivel de razonamiento). También puedes ocultar datos de cuenta desde la cabecera.
- **Envío de datos, cambio de cuenta y limpieza** — Al usar modelos de suscripción o servicios personalizados, el historial, código relevante y resultados de herramientas se envían a OpenAI o al punto de conexión elegido con su propia cuenta o clave. Cambiar de cuenta de ChatGPT pide confirmación y se aplica sin reiniciar (los resultados de herramientas en curso vuelven a la cuenta que los solicitó), mientras que cambiar de cuenta de Google usa **Cambiar y reiniciar**. Desactivar o restaurar conserva las entradas locales: elimina ChatGPT en Regravity para desconectarlo. Eliminar una cuenta de Google guardada borra su copia en Regravity. Cierra sesión en Antigravity para terminar la sesión actual de Google.

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interruptores de proveedores con los datos de las cuentas ocultos"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Selección de varios modelos para el chat"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Selector de modelos del chat y control del esfuerzo de razonamiento"></a><br>
        <sub>Selector de modelos del chat y control del esfuerzo de razonamiento</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="El aviso del modo rápido de GPT-6.2 Sol indica el doble de velocidad y mayor consumo"></a><br>
        <sub>El aviso del modo rápido de GPT-6.2 Sol indica el doble de velocidad y mayor consumo</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator: Gemini 4 Neon planifica y GPT-6.2 Sol ejecuta"></a><br>
        <sub>Orchestrator: Gemini 4 Neon planifica y GPT-6.2 Sol ejecuta</sub>
      </p>
    </td>
  </tr>
</table>

## Actualizaciones y CLI

### Actualizaciones

- **Tras actualizar Antigravity** — Si desaparecen la traducción o los controles, comprueba la versión compatible arriba y vuelve a aplicar tus ajustes.
- **Actualizaciones automáticas** — Al abrirse, decide si consultar GitHub según el resultado anterior y espera al menos 24 horas tras una comprobación correcta. Un punto azul en el menú superior derecho (`···`) señala una nueva versión. Puedes desactivar la búsqueda automática en **Acerca de** (`关于`) o buscar manualmente (`检查更新`).

Si no puedes actualizar desde Regravity, descarga [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), cierra Regravity y sustituye el ejecutable anterior. Se conservarán tus ajustes.

### CLI de PowerShell

Ejecuta desde PowerShell en la carpeta que contiene `regravity.exe`:

Los comandos para activar o desactivar proveedores también cambian la interfaz de Antigravity a inglés. Para mantenerla en español, sustituye `en` por `es`.

| Acción | Comando |
| --- | --- |
| Listar códigos de idioma | `.\regravity.exe locales` |
| Aplicar español | `.\regravity.exe apply --locale es` |
| Inglés oficial + métricas | `.\regravity.exe apply --locale en --session-metrics` |
| Inglés oficial + control de razonamiento | `.\regravity.exe apply --locale en --effort-slider` |
| Activar proveedores y modelos | `.\regravity.exe apply --locale en --account-models` |
| Desactivar proveedores y modelos | `.\regravity.exe apply --locale en --account-models=false` |
| Activar recuperación de contexto tras compactación | `.\regravity.exe rehydrate --enable` |
| Desactivar recuperación de contexto tras compactación | `.\regravity.exe rehydrate --disable` |
| Mostrar diagnóstico anonimizado (JSON) | `.\regravity.exe doctor` |
| Ver configuración actual | `.\regravity.exe status` |
| Restaurar versión oficial | `.\regravity.exe restore` |
| Ver todas las opciones | `.\regravity.exe --help` |

### Compilar desde el código fuente

Requiere Windows, PowerShell 7, Go 1.26.3+ y la CLI de Wails v2:

```powershell
.\build.ps1 -Target gui
```

Genera `build/bin/regravity.exe`.

## Solución de problemas

- **Aviso de WebView2 faltante al iniciar** — Instala el [entorno de ejecución de Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) y vuelve a abrir `regravity.exe`.

---

## Descargo de responsabilidad

1. Este es un proyecto no oficial mantenido por la comunidad y no está afiliado, respaldado ni autorizado por Google o Antigravity.
2. Google Antigravity y las marcas comerciales relacionadas pertenecen a sus respectivos propietarios.
3. Esta herramienta se proporciona para uso personal y educativo. Asegúrese de cumplir con los términos de servicio de software relevantes.

[Licencia MIT](../../LICENSE)
