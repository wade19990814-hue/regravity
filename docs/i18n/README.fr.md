<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><strong>Changez de modèle dans Google Antigravity, reprenez le travail commencé ailleurs et gardez vos décisions clés dans une nouvelle conversation.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Télécharger la dernière version de Regravity pour Windows x64"></a>
    <a href="#plugin-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Cross-platform zero-patch Antigravity plugin"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versions sur GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.42.0_tested-26344D?style=for-the-badge" alt="Testé avec Antigravity App 2.42.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licence MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <strong>Français</strong> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Démarrage rapide](#démarrage-rapide) · [Commandes du chat](#commandes-du-chat) · [Modèles](#comptes-et-modèles) · [Sessions](#sessions-et-réseau) · [Plugin](#plugin-antigravity) · [Restauration](#mise-à-jour-et-restauration)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#comptes-et-modèles">Choisir Gemini, ChatGPT ou Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Sélecteur de modèle du chat et curseur d’effort de raisonnement"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#plugin-antigravity">Copier le résumé de Codex dans une nouvelle conversation</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Copier le résumé de Codex dans une nouvelle conversation"></a><br>
      <strong><a href="#commandes-du-chat">Démarrer avec les seuls éléments épinglés</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Fenêtre des épingles de messages avec injection Toujours/Suivant 1x, épingle personnalisée et Nouveau chat avec épingles"></a>
    </td>
  </tr>
</table>

## Démarrage rapide

Regravity existe sous deux formes qui fonctionnent séparément ou côte à côte :
- **[Plugin Antigravity](#plugin-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — fonctionne directement dans Antigravity sans modifier le client et reste actif après les mises à jour.
- **`regravity.exe` (Windows x64)** — fenêtre de configuration portable pour les traductions d’interface, les contrôles du chat, le changement de compte Google, les modèles externes et les outils intégrés de sessions et de réseau. Fermez-la une fois vos réglages appliqués.

[Téléchargez regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) et lancez-le directement (19 langues de configuration sont disponibles dans le menu en bas à gauche) :

1. **Vérifiez le dossier d’installation.** Utilisez **Changer d'emplacement** si Antigravity est installé dans un dossier personnalisé.
2. **Choisissez la langue et les fonctions.** Sélectionnez une langue dans **Langue** (ou gardez l’anglais) et activez les options souhaitées dans **Fonctions**. La traduction ne couvre que les textes de l’interface et ne touche jamais à vos prompts ni à votre historique.
3. **Quittez Antigravity et appliquez.** Enregistrez votre travail, fermez complètement Antigravity puis cliquez sur **Appliquer les modifications**. Dès qu’Antigravity redémarre, vous pouvez fermer Regravity.

> [!WARNING]
> Si Antigravity se réduit dans la zone de notification à la fermeture, quittez-le d’abord depuis l’icône de la barre. **Forcer à quitter et réessayer** peut interrompre des sessions actives et faire perdre des modifications non enregistrées.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Fenêtre de configuration de Regravity affichant Antigravity v2.42.0, la navigation latérale et le chinois simplifié sélectionné"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Panneau des métriques de session et des quotas restants au-dessus de l’anneau à côté du sélecteur de modèle"></a>
</p>

<p align="center"><sub>Configuration sur Antigravity 2.42.0 · Métriques de session et quotas de modèles</sub></p>

## Commandes du chat

| Fonction | Rôle |
| --- | --- |
| **Métriques de session** | Survolez l’anneau à côté du sélecteur de modèle pour afficher les quotas sur 5 heures et hebdomadaires, les heures de réinitialisation, le contexte utilisé, le débit et le cache. |
| **Curseur d’effort de raisonnement** | Réglez les niveaux de réflexion pris en charge directement dans le sélecteur de modèle. |
| **Barre d’état flottante** | Suivez les tâches en arrière-plan et les approbations en attente depuis une barre compacte toujours visible ; cliquez sur une ligne pour revenir directement à la conversation. |
| **Épingles de messages** | Épinglez messages, extraits sélectionnés ou épingles personnalisées sur la barre de navigation avec saut précis au paragraphe ; dans le panneau, cliquez une fois sur le bouton d’injection pour le tour suivant puis de nouveau pour chaque tour, ou lancez un nouveau chat avec uniquement vos épingles. |
| **Aide-mémoire après compactage** | Après la compression d’une longue conversation, rétablit automatiquement au tour suivant les objectifs récents, les étapes en cours, les règles épinglées et le contexte de l’espace de travail. |
| **Garde-fous de sécurité** | Demande confirmation avant d’exécuter une commande terminal destructive ou d’accéder à des fichiers sensibles tels que `.env` et les clés privées. |

Les quatre premières fonctions s’appliquent ensemble lorsque vous cliquez sur **Appliquer les modifications**. **Aide-mémoire après compactage** et **Garde-fous de sécurité** prennent effet immédiatement sans redémarrage et évitent automatiquement les doublons si le plugin Antigravity est également activé.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barre d’état flottante en mode clair avec mini-pilule réduite et en mode sombre avec tiroir de réglages intégré"></a>

## Comptes et modèles

> [!IMPORTANT]
> Les fonctions qui patchent le client (traductions, contrôles du chat, changement de compte et modèles externes) ciblent une version Windows vérifiée — actuellement **Antigravity 2.42.0**. Si vous en dépendez, attendez une version compatible de Regravity avant de mettre à jour Antigravity. Les vues en lecture seule et le plugin continuent de fonctionner après les mises à jour du client.

- **Comptes Google** : Connectez-vous dans Antigravity, puis cliquez sur **Enregistrer le compte actuel** sous **Comptes Google** (`Google 账号`). Ajoutez d’autres comptes pour comparer les quotas côte à côte et basculer via **Changer et redémarrer** tout en gardant vos projets locaux et votre historique intacts.
- **ChatGPT et services personnalisés** : Sous **Fournisseurs et modèles** (`供应商和模型`), connectez-vous à ChatGPT, scannez les passerelles locales ou ajoutez des points de terminaison compatibles OpenAI et Anthropic. Sélectionnez vos modèles en ligne, testez les connexions, activez le **mode rapide** sur les modèles ChatGPT compatibles et autorisez en option l’exécution Orchestrator.
- **Routage** : Sous **Routage** (`模型调度`), configurez la **Bascule auto du chat principal** pour passer automatiquement sur des modèles de secours en cas de limite ou d’erreur, ainsi que le **Routage économique des sous-tâches** pour confier la recherche en lecture seule et les titres/résumés en arrière-plan à des modèles plus légers sans perturber la conversation principale.
- **Interrupteurs et confidentialité** : Chaque fournisseur peut être désactivé sans perdre ses clés ni ses choix de modèles. **Masquer les infos des comptes** (`隐私打码`) masque chemins, comptes, adresses et journaux avant de faire une capture d’écran.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Comptes Google enregistrés avec badges ULTRA, PRO et FREE et anneaux de quota par groupe de modèles"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interrupteurs de fournisseurs et sélection de modèles intégrée avec détails de compte masqués"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Panneau de routage de modèles avec bascule automatique, sous-tâches et activité en direct"></a>
</p>

<p align="center"><sub>Routage de modèles : bascule automatique et sous-tâches (sans redémarrage)</sub></p>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Infobulle du mode rapide pour GPT-6.2 Sol : vitesse 2× et consommation accrue"></a><br>
        <sub>Infobulle du mode rapide pour GPT-6.2 Sol : vitesse 2× et consommation accrue</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Réglages Orchestrator : Gemini 4 Neon planifie et GPT-6.2 Sol exécute"></a><br>
        <sub>Réglages Orchestrator : Gemini 4 Neon planifie et GPT-6.2 Sol exécute</sub>
      </p>
    </td>
  </tr>
</table>

## Sessions et réseau

Ces outils en lecture seule fonctionnent dans `regravity.exe` sans modifier Antigravity — ou directement dans Antigravity via le plugin ci-dessous.

- **Utilisation des sessions** : Consultez le total de jetons, le taux de cache, le coût API estimé, l’activité quotidienne, la répartition par modèle ou espace de travail et les alertes de santé du cache.
- **Sessions et Notes locales** : Recherchez dans les conversations locales, naviguez entre les résultats, masquez/affichez la réflexion et les outils, exportez en Markdown ou recyclez d’anciennes sessions. La sous-page dédiée **Notes** permet de créer, rechercher, copier (avec horodatage, ID/titre de session et projet) et convertir une épingle en note en un clic, accessible dans Antigravity via le Skill et MCP Regravity.
- **Diagnostic réseau** : Vérifiez le routage proxy/TUN et les régions de sortie IPv4/IPv6, contrôlez l’accessibilité des services IA, lancez un test de débit à la demande et copiez un rapport de diagnostic masqué.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archive locale des sessions en mode sombre avec favoris, bloc de réflexion et affichage des appels d’outils"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Page Notes locales en mode sombre avec recherche, étiquettes de projet/session, Markdown et actions copier/ouvrir"></a>
</p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Tableau de bord d’utilisation des sessions avec résumé des jetons, carte thermique d’activité et tendance quotidienne"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Diagnostic réseau affichant proxy et régions de sortie IPv4/IPv6 masqués, test de débit et disponibilité des services d’IA"></a>
</p>

## Plugin Antigravity

Pour **Windows, macOS et Linux** (**Antigravity 2.39+** et **Node.js 22.5+**), [`plugins/regravity`](../../plugins/regravity/README.md) intègre **Sessions et notes**, **Sessions externes** (Codex, Claude Code, Cursor, OpenCode), **Utilisation des sessions**, **Diagnostic réseau**, **Fonctions** et des outils appelables depuis le chat (notamment la lecture et l’enregistrement d’épingles et de notes) directement dans la barre latérale et le volet auxiliaire d’Antigravity, sans toucher au client.

- **Sous Windows avec `regravity.exe`** : Vous pouvez activer **Plugin compagnon et Skill** directement dans **Fonctions** (sur activation volontaire ; vos modifications locales sont toujours préservées et la mise à jour automatique des fichiers non modifiés reste optionnelle).
- **Autonome / macOS / Linux** : Téléchargez `regravity-plugin-v<version>.zip` depuis [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) et extrayez-le dans votre dossier de plugins Antigravity, ou collez l’invite ci-dessous dans n’importe quel chat Antigravity pour l’installer ou le mettre à jour automatiquement :

```text
Installe (ou mets à jour) le plugin Regravity : vérifie que Node.js 22.5+ est présent, récupère uniquement le dossier plugins/regravity depuis https://github.com/wadewu-ml/regravity vers mon dossier global de plugins Antigravity (~/.gemini/config/plugins/regravity sur macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity sur Windows), supprime les fichiers temporaires et ne modifie pas manuellement ~/.gemini/config/config.json. Confirme que le plugin et le serveur regravity_studio sont prêts, puis donne-moi le lien [Regravity](customization://regravity).
```

Consultez le **[Guide du plugin Regravity](../../plugins/regravity/README.md)** pour l’installation manuelle et la comparaison avec `regravity.exe`.

## Mise à jour et restauration

- **Mettre à jour** : Ouvrez **Paramètres** dès que le point bleu apparaît, ou remplacez `regravity.exe`. Après une mise à jour d’Antigravity, rouvrez Regravity pour restaurer en un clic votre configuration précédente de langue et de fonctions.
- **Restaurer** : Enregistrez votre travail, quittez Antigravity puis choisissez **Paramètres → Restaurer l'original**. Conservez `resources/app.asar.clean-backup` à son emplacement. Les hooks instantanés et le plugin compagnon peuvent être désactivés séparément dans **Fonctions**.

<details>
<summary>Commandes PowerShell, compilation depuis les sources et dépannage</summary>

Remplacez `en` par n’importe quel code de langue affiché par `.\regravity.exe locales`.

| Tâche | Commande |
| --- | --- |
| Lister les langues | `.\regravity.exe locales` |
| Appliquer le français | `.\regravity.exe apply --locale fr` |
| Appliquer les contrôles du chat | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud --message-pins` |
| Activer / désactiver les modèles | `.\regravity.exe apply --locale en --account-models` / `--account-models=false` |
| Hook aide-mémoire | `.\regravity.exe rehydrate --enable` / `--disable` |
| Plugin compagnon | `.\regravity.exe plugin --install` / `--update` / `--remove` |
| État / diagnostic / restauration | `.\regravity.exe status` / `doctor` / `restore` |

- **Compiler depuis les sources** (Windows, PowerShell 7, Go 1.26.3+, CLI Wails v2) : `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

- **WebView2 manquant au démarrage** : Installez le [runtime Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) puis relancez `regravity.exe`.

</details>

---

## Clause de non-responsabilité

1. Il s'agit d'un projet non officiel maintenu par la communauté et n'est ni affilié, ni approuvé ni autorisé par Google ou Antigravity.
2. Google Antigravity et les marques associées appartiennent à leurs propriétaires respectifs.
3. Cet outil est fourni pour un usage personnel et éducatif. Veuillez vous assurer du respect des conditions de service du logiciel concerné.

[Licence MIT](../../LICENSE) · [Crédits et licences de traduction](../../assets/patches/TRANSLATION-NOTICES.txt)
