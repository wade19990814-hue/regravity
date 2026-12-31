<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity"></h1>
  <p><em>Antigravity décolle ; Regravity le ramène dans votre langue et sous votre contrôle.</em></p>
  <p><strong>Changez de modèle dans Google Antigravity, reprenez le travail depuis Codex / Claude Code / Cursor / OpenCode et conservez vos décisions clés d’une conversation à l’autre.</strong></p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Windows_x64-087F68?style=for-the-badge" alt="Télécharger la dernière version de Regravity pour Windows x64"></a>
    <a href="#plugin-antigravity"><img src="https://img.shields.io/badge/Plugin-Zero--Patch_(Win%2FmacOS%2FLinux)-1E66F5?style=for-the-badge" alt="Plugin Antigravity multiplateforme sans patch"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versions sur GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.43.0_tested-26344D?style=for-the-badge" alt="Testé avec Antigravity App 2.43.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licence MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <strong>Français</strong> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Démarrage rapide](#démarrage-rapide) · [Commandes du chat](#commandes-du-chat) · [Comptes et modèles](#comptes-et-modèles) · [Sessions et notes](#sessions-et-réseau) · [Plugin](#plugin-antigravity) · [Restauration](#mise-à-jour-et-restauration)

<table>
  <tr>
    <td width="45%" align="center" valign="top">
      <strong><a href="#comptes-et-modèles">Choisir Gemini, ChatGPT ou Claude</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="100%" alt="Sélecteur de modèle du chat et curseur d’effort de raisonnement"></a>
    </td>
    <td width="55%" align="center" valign="top">
      <strong><a href="#plugin-antigravity">Continuer une session Codex dans Antigravity</a></strong><br>
      <sub>Plugin · Windows / macOS / Linux</sub><br>
      <a href="../images/handoff-en.webp"><img src="../images/handoff-en.webp" width="100%" alt="Continuer une session Codex dans Antigravity avec un résumé de passation"></a><br>
      <strong><a href="#commandes-du-chat">Emporter uniquement vos épingles dans un nouveau chat</a></strong><br>
      <sub>Windows · regravity.exe</sub><br>
      <a href="../images/message-pins.webp"><img src="../images/message-pins.webp" width="100%" alt="Fenêtre des épingles de messages avec injection Toujours/Suivant 1x, épingle personnalisée et Nouveau chat avec épingles"></a>
    </td>
  </tr>
</table>

## Démarrage rapide

Choisissez la formule adaptée à votre plateforme — les deux partagent les mêmes épingles et notes locales et fonctionnent ensemble sans accroc sous Windows :

| Formule | Plateforme | Idéal pour |
| --- | --- | --- |
| **[Plugin sans patch](#plugin-antigravity)** | Windows / macOS / Linux (`Antigravity 2.39+`) | Reprendre des sessions Codex / Claude Code / Cursor / OpenCode, parcourir sessions et notes locales, analyser l’utilisation, tester le réseau, hooks aide-mémoire et sécurité, et outils de chat — résiste aux mises à jour sans patcher le client. |
| **[Application Windows (`regravity.exe`)](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe)** | Windows x64 (`Antigravity 2.43.0`) | 18 traductions d’interface, anneau de quotas, curseur d’effort de raisonnement, épingles de messages, barre d’état flottante, changement de comptes Google, ChatGPT/fournisseurs personnalisés et routage de modèles en direct. |
| **Application + Plugin compagnon** *(Recommandé sous Windows)* | Windows x64 | Tous les contrôles Windows plus l’accès direct Skill + MCP à vos épingles et notes dans le chat, avec déduplication automatique des hooks. |

**Sous Windows (`regravity.exe`)** : [Téléchargez regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) et lancez-le directement :

1. **Vérifiez le dossier d’installation.** Si Antigravity se trouve dans un chemin personnalisé, cliquez sur **Changer d'emplacement**.
2. Ouvrez **Fonctions**. Le bouton **Tout activer** ne concerne que **Modèles et sessions**. Dans **Préférences d’interface**, choisissez un pointeur ou gardez celui du système. Sélectionnez une langue dans **Traduction améliorée**. Pour les 15 langues intégrées, Regravity complète la traduction des menus, de la zone de notification, des boîtes de dialogue et des textes manquants et améliore les formulations tant que la langue correspond à celle d’Antigravity. Pour `ar`, `bg`, `hu`, laissez Antigravity en **English**. Les éléments superposés suivent la langue active même si la traduction est désactivée. Vos messages et l’historique restent intacts.
3. Quittez complètement Antigravity, y compris dans la zone de notification, puis cliquez sur **Appliquer et redémarrer**. Une fois Antigravity relancé, vous pouvez fermer Regravity. Les réglages sous **Effet immédiat** ne nécessitent aucun redémarrage.

**Reprendre un travail depuis un autre outil de code (toutes plateformes)** : Installez le [plugin sans patch](#plugin-antigravity), activez **Sessions externes** dans **Fonctions**, puis ouvrez **Externes** pour parcourir en lecture seule vos sessions locales Codex, Claude Code, Cursor ou OpenCode. Cliquez sur **Joindre au chat** (ou ouvrez **`•••`** pour **Copier pour continuer** / **Nouveau chat** / **Exporter** ; les hôtes sans pièce jointe affichent directement **Copier pour continuer**) afin d’importer un résumé de passation propre dans Antigravity.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Regravity · Antigravity 2.43.0 · Fonctions regroupées selon le redémarrage requis, traduction améliorée et pointeur"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="35%" alt="Panneau des métriques de session et des quotas restants au-dessus de l’anneau à côté du sélecteur de modèle"></a>
</p>

<p align="center"><sub>Configuration sur Antigravity 2.43.0 · Métriques de session &amp; anneau de quotas de modèles</sub></p>

## Commandes du chat

Gardez quotas, effort de raisonnement, décisions clés et tâches en arrière-plan à portée de main pendant vos échanges. Activez ces options sous **Fonctions** dans `regravity.exe` :

| Fonction | Utilisation |
| --- | --- |
| **Métriques de session** | Survolez l’anneau à côté du sélecteur de modèle pour consulter les quotas sur 5 heures/hebdomadaires, les heures de réinitialisation, l’utilisation du contexte, la vitesse et les succès de cache. |
| **Curseur d’effort de raisonnement** | Ouvrez le sélecteur de modèle et faites glisser le curseur pour basculer directement entre les niveaux de réflexion pris en charge. |
| **Épingles de messages** | Cliquez sur l’icône d’épingle d’un message (ou surlignez un extrait) pour l’épingler à la barre de navigation gauche ; ouvrez le panneau d’épingles pour sauter au paragraphe exact, cliquez sur `+` pour une épingle personnalisée, sur **Injecter** une fois pour **Suivant 1×** ou une deuxième fois pour **Toujours**, ou sur **Nouveau chat avec épingles** pour n’emporter que vos épingles. |
| **Barre d’état flottante** | Gardez une barre compacte toujours visible au premier plan lorsque vous travaillez dans d’autres fenêtres ; cliquez sur une tâche ou une approbation en attente pour revenir directement à la conversation. |
| **Aide-mémoire après compactage** | Fonctionne immédiatement sans redémarrage : après la compression d’une longue conversation, rétablit automatiquement au tour suivant les objectifs récents, les étapes actives et les règles épinglées. |
| **Garde-fous de sécurité** | Fonctionne immédiatement sans redémarrage : demande confirmation avant toute commande terminal destructive ou tout accès à `.env` ou aux clés privées. |

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barre d’état flottante en mode clair avec mini-pilule réduite et en mode sombre avec tiroir de réglages intégré"></a>

## Comptes et modèles

Gérez plusieurs comptes Google, connectez des abonnements ChatGPT ou des API compatibles OpenAI/Anthropic, et configurez la bascule automatique ou le routage économique depuis un seul espace.

> [!IMPORTANT]
> Les fonctions qui patchent le client (traductions, contrôles du chat, changement de compte et modèles externes) ciblent une version Windows vérifiée — actuellement **Antigravity 2.43.0**. Les vues en lecture seule et le plugin continuent de fonctionner après les mises à jour du client.

- **Comptes Google** : Connectez-vous dans Antigravity, puis cliquez sur **Enregistrer le compte actuel** sous **Comptes Google**. Enregistrez plusieurs comptes pour comparer les quotas en direct côte à côte et basculez avec **Changer et redémarrer** sans perdre vos projets locaux ni votre historique.
- **ChatGPT et services personnalisés** : Sous **Fournisseurs et modèles**, connectez-vous à ChatGPT, scannez les passerelles locales ou ajoutez des points de terminaison compatibles OpenAI / Anthropic. Sélectionnez vos modèles en ligne, testez les connexions, activez le **mode rapide** et, en option, l’exécution Orchestrator.
- **Routage des modèles** : Sous **Routage**, activez la **Bascule auto du chat principal** pour passer automatiquement sur des modèles de secours en cas de limite ou d’erreur, et le **Routage économique des sous-tâches** pour confier la recherche en lecture seule ou les titres/résumés à des modèles plus légers. Les modifications s’appliquent à chaud sans redémarrer Antigravity.
- **Masquage de confidentialité** : Activez **Masquer les infos des comptes** en bas à gauche avant vos captures d’écran pour masquer chemins, comptes, adresses de services et journaux.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Comptes Google enregistrés avec badges ULTRA, PRO et FREE et anneaux de quota par groupe de modèles"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interrupteurs de fournisseurs et sélection de modèles intégrée avec détails de compte masqués"></a>
</p>

<p align="center">
  <a href="../images/model-routing.webp"><img src="../images/model-routing.webp" width="64%" alt="Panneau de routage de modèles avec bascule automatique, sous-tâches et activité en direct"></a>
</p>

<p align="center"><sub>Routage des modèles : bascule automatique du chat principal &amp; routage économique des sous-tâches (en direct sans redémarrage)</sub></p>

<details>
<summary>Captures du mode rapide et du sélecteur de modèles Orchestrator</summary>

<table>
  <tr>
    <td width="40%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="Infobulle du mode rapide pour GPT-6.2 Sol : vitesse 2× et consommation accrue"></a><br>
        <sub>Infobulle du mode rapide pour GPT-6.2 Sol</sub>
      </p>
    </td>
    <td width="60%" valign="middle">
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Réglages Orchestrator : Gemini 4 Neon planifie et GPT-6.2 Sol exécute"></a><br>
        <sub>Orchestrator : Gemini 4 Neon planifie, GPT-6.2 Sol exécute</sub>
      </p>
    </td>
  </tr>
</table>

</details>

## Sessions et réseau

Ces outils fonctionnent sans patcher Antigravity — dans `regravity.exe` ou directement dans Antigravity via le plugin ci-dessous.

- **Sessions** : Effectuez une recherche plein texte dans les conversations locales, affichez ou masquez les blocs de réflexion et d’outils, copiez des résumés de passation, exportez en Markdown ou déplacez en toute sécurité les anciennes sessions vers la Corbeille du système.
- **Notes locales** : Passez à la sous-page **Notes** pour créer, rechercher, modifier et copier des notes Markdown réutilisables (avec horodatage, session source et projet), convertir n’importe quelle épingle en note en un clic (**Enregistrer comme note**) et laisser Antigravity lire ou enregistrer des notes dans le chat via le Skill Regravity.
- **Utilisation des sessions** : Consultez le total de jetons, le taux de cache, le coût API estimé, la carte thermique d’activité quotidienne, la répartition par modèle ou espace de travail et les alertes de santé du cache.
- **Diagnostic réseau** : Vérifiez le routage proxy/TUN, les sorties **IPv4 / IPv6** (région, fournisseur, ASN) et l’accès à Antigravity et aux services d’IA. Comparez les sorties de ChatGPT, Claude et Cloudflare, recherchez à la demande les fuites **UDP/STUN et DNS/ECS en amont**, mesurez le débit et copiez un rapport expurgé des données sensibles. Si vous spécifiez un proxy, les tests du DNS système et d’UDP sont ignorés. Le test STUN facultatif sur IPv4 peut révéler votre adresse IP publique et ne vérifie pas WebRTC dans le navigateur. En l’absence de réponse, le résultat reste indéterminé.

<p align="center">
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archive locale des sessions en mode sombre avec favoris, onglet Notes, bloc de réflexion et affichage des appels d’outils"></a>
  <a href="../images/sessions-notes.webp"><img src="../images/sessions-notes.webp" width="49%" alt="Page Notes locales en mode sombre avec recherche, étiquettes de projet/session, Markdown et actions copier/ouvrir"></a>
</p>

<p align="center"><sub>Archive des sessions &amp; Notes locales dédiées (conversion d’épingle en note en un clic et accès via Skill)</sub></p>

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Résumé des jetons, évolution quotidienne et utilisation par modèle"></a>
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="49%" alt="Diagnostic réseau affichant proxy et régions de sortie IPv4/IPv6 masqués, test de débit et disponibilité des services d’IA"></a>
</p>

<p align="center"><sub>Analyse d’utilisation des sessions · Diagnostic réseau &amp; test de débit</sub></p>

## Plugin Antigravity

- **Sous Windows avec `regravity.exe`** : C’est le pont **Skill + MCP** qui permet à Antigravity de rechercher, lire et mettre à jour vos **épingles de conversation** (y compris les épingles non injectées) et vos **notes locales** directement dans le chat. Activez **Plugin compagnon Regravity (Skill + MCP)** sous **Fonctions** (ou cliquez sur **Installer Skill et MCP** dans **Sessions → Notes**). Les fichiers non modifiés restent automatiquement synchronisés lors des mises à jour de Regravity, tandis que vos modifications locales sont préservées jusqu’à ce que vous choisissiez de les écraser (avec sauvegarde dans la Corbeille).
- **Sous macOS / Linux / configurations sans patch** (**Antigravity 2.39+** et **Node.js 22.5+**) : [`plugins/regravity`](../../plugins/regravity/README.md) fonctionne en autonomie comme édition complète sans patch (barre latérale à 5 onglets + hooks d’arrière-plan + Skill/MCP). Téléchargez `regravity-plugin-v<version>.zip` depuis [GitHub Releases](https://github.com/wadewu-ml/regravity/releases) et extrayez-le dans votre dossier de plugins Antigravity, ou collez l’invite ci-dessous dans n’importe quel chat Antigravity pour l’installer ou le mettre à jour automatiquement :

```text
Installe (ou mets à jour) le plugin Regravity : vérifie que Node.js 22.5+ est présent, récupère uniquement le dossier plugins/regravity depuis https://github.com/wadewu-ml/regravity vers mon dossier global de plugins Antigravity (~/.gemini/config/plugins/regravity sur macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity sur Windows), supprime les fichiers temporaires et ne modifie pas manuellement ~/.gemini/config/config.json. Confirme que le plugin et le serveur regravity_studio sont prêts, puis donne-moi le lien [Regravity](customization://regravity).
```

Une fois activé, vous pouvez demander directement à Antigravity dans le chat : *« Recherche la conception d’authentification dans mes notes locales »*, *« Enregistre cette décision comme note locale »*, *« Épingle cette règle à la session en cours »* ou *« Vérifie ma connectivité réseau IA »*. Consultez le **[Guide du plugin](../../plugins/regravity/README.md)** pour l’installation manuelle et le comparatif des fonctionnalités.

## Mise à jour et restauration

- **Mettre à jour** : Ouvrez **Paramètres** dès que le point bleu apparaît, ou remplacez `regravity.exe`. Après une mise à jour d’Antigravity, rouvrez Regravity pour restaurer en un clic votre langue et vos fonctions.
- **Restaurer** : Quittez Antigravity et choisissez **Paramètres → Restaurer l'original** (laissez `resources/app.asar.clean-backup` en place). Les hooks instantanés et le plugin compagnon peuvent être désactivés séparément sous **Fonctions**.

<details>
<summary>Commandes CLI, compilation depuis les sources &amp; dépannage</summary>

Omettez `--locale` pour conserver le réglage actuel. Utilisez `--locale en` pour suivre la langue d’Antigravity ou choisissez un pack dans la liste fournie par `.\regravity.exe locales`.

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
