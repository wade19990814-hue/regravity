<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Icône Regravity">
  <h1>Regravity</h1>
  <p><em>Antigravity décolle ; Regravity le ramène dans votre langue et sous votre contrôle.</em></p>
  <p>L’outil portable Regravity enrichit <strong>Google Antigravity</strong> sous Windows avec 18 packs de traduction, métriques de session et quotas, curseur d’effort de raisonnement, changement de compte Google et modèles ChatGPT ou compatibles OpenAI. La fenêtre de configuration prend en charge 19 langues.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Télécharger la dernière version de Regravity pour Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="Versions sur GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.37.0_tested-18181B?style=flat" alt="Testé avec Antigravity App 2.37.0">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181B?style=flat" alt="Licence MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <strong>Français</strong> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

<br>

<p align="center">
  <a href="../images/language-settings.webp">
    <img src="../images/language-settings.webp" width="580" alt="Fenêtre de configuration affichant Antigravity v2.36.0, le chinois simplifié sélectionné ainsi que les métriques de session et le curseur activés">
  </a>
  <br>
  <sub>Fenêtre de configuration de Regravity avec Antigravity 2.36.0.</sub>
</p>

## Ce que propose l’outil

- **18 packs de traduction, sans toucher à vos chats** — Traduit réglages, commandes du chat, menus de modèles, menus natifs et confirmations de fermeture (`zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg`) sans modifier vos messages ni vos saisies.
- **Métriques de session et quotas de modèles** *(facultatif)* — Ajoute une pilule adaptative à côté du sélecteur de modèle (affiche quotas actifs et vitesse de streaming sur écran large, ou anneau seul via le bouton du panneau) avec contexte utilisé, vitesse de streaming et globale, taux de cache, temps jusqu’au premier token et heures de réinitialisation.
- **Curseur d’effort de raisonnement** *(facultatif)* — Intègre un curseur capsule dans le sélecteur de modèles pour les modèles compatibles.
- **Récupération du contexte après compactage** *(facultatif)* — Enregistre un hook natif PreInvocation d’Antigravity pour restaurer les objectifs clés et fichiers actifs après le compactage d’une longue conversation (actif immédiatement sans patcher le client).
- **Fournisseurs et modèles** *(facultatif)* — Changement de compte Google avec historique local partagé, modèles d’abonnement ChatGPT (mode rapide inclus) ou services personnalisés compatibles OpenAI dans le chat et comme exécuteurs Orchestrator.
- **Modulaire et réversible à l’octet près** — Chaque option fonctionne indépendamment et avec l’interface anglaise d’origine. Restaurez la version officielle depuis une sauvegarde intacte de la même version d’Antigravity à tout moment.

## Démarrage rapide

> [!TIP]
> Les libellés chinois entre parenthèses correspondent à la capture.

Choisissez la langue de l’outil en haut à droite.

### Appliquer les réglages

1. Lancez `regravity.exe`. Si le dossier détecté n’est pas le bon, cliquez sur **Changer d’emplacement** (`更改位置`) et choisissez le dossier contenant `Antigravity.exe`.
2. Sélectionnez une langue dans **Langue de l’interface** (`界面语言`), ou gardez **English** pour n’utiliser que les options facultatives.
3. Activez **Métriques de session** (`会话指标`) et/ou **Curseur d’effort de raisonnement** (`思考强度滑块`) sous la liste des langues.
4. Enregistrez votre travail, quittez Antigravity puis cliquez sur **Appliquer les modifications** (`应用更改`) en bas à droite. Antigravity redémarre avec vos réglages (ou cliquez sur **Ouvrir Antigravity** / `打开 Antigravity`), et vous pouvez fermer l’outil.

> [!WARNING]
> Si l’outil indique qu’Antigravity est encore ouvert, enregistrez votre travail et fermez-le normalement. **Forcer la fermeture et réessayer** (`强制退出并重试`) interrompt les sessions actives et peut faire perdre des modifications non enregistrées.

### Réappliquer ou restaurer

- **Réappliquer** — Si une mise à jour de Regravity modifie les traductions ou les fonctionnalités, cliquez sur **Réappliquer** (`重新应用`) pour en profiter.
- **Restaurer la version officielle** — Quittez Antigravity, ouvrez le menu en haut à droite (`···`), cliquez sur **Restaurer la version officielle** (`还原官方版本`) puis confirmez.

> [!IMPORTANT]
> Lors de la première application, l’outil sauvegarde le fichier original sous `resources/app.asar.clean-backup` dans le dossier d’installation d’Antigravity. Conservez ce fichier pour pouvoir restaurer.

## Options facultatives

### Métriques de session et quotas de modèles

- **Avant le premier message** — Survolez l’anneau ou l’indicateur déployé pour consulter les quotas Google restants par groupe de modèles et par période. Survolez un pourcentage pour connaître l’heure locale de réinitialisation.
- **Après un appel au modèle** — L’indicateur affiche l’utilisation estimée du contexte. Le panneau présente aussi le **Débit en continu**, le **Débit global** (jetons de raisonnement inclus), le taux de réussite du cache et le délai avant le premier jeton. Cliquez sur l’indicateur pour épingler ou fermer le panneau. Le bouton de l’en-tête permet de passer de **Auto** à **Anneau seul**, et inversement.
- **Suivi par panneau** — En vue partagée, conversations latérales et sous-agents, chaque panneau lit le dernier appel avec données de sa propre session locale. Un `—` indique une valeur indisponible.

<p align="center">
  <a href="../images/session-quota-before-first-call.webp">
    <img src="../images/session-quota-before-first-call.webp" width="420" alt="Panneau des métriques de session et des quotas restants par modèle au-dessus de l’anneau">
  </a>
  <br>
  <sub>Les quotas s’affichent immédiatement ; les métriques se remplissent après le premier appel au modèle.</sub>
</p>

### Curseur d’effort de raisonnement

Activez **Curseur d’effort de raisonnement** (`思考强度滑块`) et appliquez les changements. Dans le sélecteur de modèles d’Antigravity, les modèles compatibles affichent un curseur au-dessus de l’option d’utilisation : faites-le glisser pour prévisualiser et relâchez pour l’appliquer.

<p align="center">
  <a href="../images/thinking-effort-high.webp">
    <img src="../images/thinking-effort-high.webp" height="340" alt="Sélecteur de modèles avec effort de raisonnement élevé">
  </a>
  &nbsp;&nbsp;
  <a href="../images/thinking-effort-max.webp">
    <img src="../images/thinking-effort-max.webp" height="340" alt="Sélecteur de modèles avec effort de raisonnement maximal">
  </a>
  <br>
  <sub>Palier standard (Élevé) et niveau maximal mis en évidence directement dans le menu des modèles.</sub>
</p>

### Restauration du contexte après compaction

Activez ou désactivez **Restauration du contexte après compaction** dans Regravity pour une prise d’effet immédiate — sans cliquer sur **Appliquer les modifications** ni redémarrer Antigravity :

- **Hook non invasif et moteur automatique** — Choisit automatiquement un moteur local disponible dans l’ordre `Node.js → Python 3 → PowerShell`, écrit le script auxiliaire et fusionne l’entrée `regravity-compact-rehydrate` (`PreInvocation`) dans `~/.gemini/config/hooks.json` tout en préservant vos autres hooks personnalisés. La désactivation supprime l’entrée et le script (**Restaurer l’original** ne restaure que l’archive du client et ne touche pas à `hooks.json`).
- **Déclenchement unique par nouvelle compaction** — Les tours normaux renvoient immédiatement `{}` avec un surcoût négligeable. Ce n’est qu’en présence d’une nouvelle compaction dans la transcription qu’un résumé concis est injecté une fois (demande initiale et demandes récentes, fichiers récemment modifiés ou consultés, actions clés récentes), en ignorant les anciennes compactions antérieures à l’activation.
- **Masquage des secrets et option facultative** — Les jetons et secrets courants (Bearer, clés API, clés privées, etc.) sont masqués avant injection et la taille est plafonnée (16 Ko par défaut). Laissez l’option désactivée si la compaction native vous suffit ; activez-la si les longues conversations ont tendance à oublier les consignes initiales ou à rechercher de nouveau des fichiers récents.

### Fournisseurs et modèles

Ouvrez **Fournisseurs et modèles** dans Regravity et activez la fonction pour Antigravity 2.37.0 sous Windows x64 :

- **Comptes Google et abonnement ChatGPT** — Connectez-vous à Google dans Antigravity, puis cliquez sur **Enregistrer le compte actuel** dans Regravity. Pour changer de compte enregistré, choisissez **Changer et redémarrer**. Pour ChatGPT, connectez-vous via le navigateur par défaut ou copiez le lien vers un autre navigateur de cet ordinateur ; tous les comptes Google partagent les projets et l’historique locaux. Dans **Modèles**, cochez les modèles ChatGPT souhaités et appliquez une fois pour les choisir dans le chat. Pour planifier avec Neon et exécuter avec GPT, activez l’option d’exécuteur Orchestrator avant d’appliquer (nécessite l’accès Orchestrator sur votre compte Google). Pour ajouter un autre compte Google, cliquez sur **Ajouter un compte Google** afin de sauvegarder le compte actuel et redémarrer Antigravity sur son écran de connexion, puis connectez-vous. Regravity enregistre automatiquement le nouveau compte.
- **Services personnalisés compatibles OpenAI** — Dans **Fournisseurs → Services personnalisés**, saisissez le nom et l’URL de base API, ainsi qu’une clé API uniquement si le service exige une authentification (laissez vide sans authentification), puis choisissez **Chat Completions** (par défaut) ou **Responses** (les passerelles locales comme Magpie acceptent une URL locale telle que `http://127.0.0.1:3425/v1`). Dans **Modèles**, récupérez la liste ou ajoutez un ID exact ; dans **Réglages du modèle**, testez le texte et les outils ou définissez la fenêtre de contexte (vide = valeur du fournisseur, 8 192 jetons par défaut). Pour utiliser aussi des modèles de services personnalisés comme exécuteurs Orchestrator, activez **Autoriser Orchestrator à utiliser les modèles des services personnalisés comme exécuteurs** avant d’appliquer et vérifiez la fenêtre de contexte dans **Réglages du modèle** (nécessite l’accès Orchestrator sur votre compte Google).
- **Interrupteurs indépendants, mode rapide et confidentialité** — ChatGPT et chaque service personnalisé disposent d’interrupteurs séparés ; un nouveau service est désactivé par défaut et passe en attente dès le premier modèle sélectionné : cliquez sur **Appliquer et redémarrer** pour activer les changements ou sur **Annuler les modifications** pour les abandonner. La désactivation masque les modèles tout en conservant comptes, clés, sélections et réglages d’exécuteur Orchestrator. Pour les modèles ChatGPT compatibles, cliquez sur l’éclair à côté du nom pour activer le **mode rapide** (contour = inactif, plein = actif ; consomme davantage de quota d’abonnement ; mémorisé par compte et modèle, indépendant de l’effort de raisonnement). Le masquage des informations de compte est disponible dans l’en-tête.
- **Données, changement de compte et nettoyage** — L’utilisation de modèles d’abonnement ou de services personnalisés envoie l’historique, le code pertinent et les résultats d’outils à OpenAI ou au point de terminaison choisi avec son propre compte/clé. Changer de compte ChatGPT demande confirmation et s’applique sans redémarrer (les résultats d’outils en cours retournent au compte demandeur), tandis que changer de compte Google passe par **Changer et redémarrer**. La désactivation ou la restauration conserve les entrées locales : supprimez ChatGPT dans Regravity pour le déconnecter. Supprimer un compte Google enregistré efface sa copie dans Regravity. Déconnectez-vous dans Antigravity pour mettre fin à la session Google en cours.

<p align="center">
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interrupteurs des fournisseurs avec les informations des comptes masquées"></a>
  <a href="../images/model-selection.webp"><img src="../images/model-selection-preview.webp" width="49%" alt="Sélection de plusieurs modèles pour le chat"></a>
</p>

<table>
  <tr>
    <td width="35%" valign="top">
      <p align="center">
        <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="305" alt="Sélection du modèle de chat et réglage de l’effort de raisonnement"></a><br>
        <sub>Sélection du modèle de chat et réglage de l’effort de raisonnement</sub>
      </p>
    </td>
    <td width="65%" valign="middle">
      <p align="center">
        <a href="../images/chat-fast-mode.webp"><img src="../images/chat-fast-mode.webp" width="360" alt="L’infobulle du mode rapide de GPT-6.2 Sol indique une vitesse doublée et une consommation accrue"></a><br>
        <sub>L’infobulle du mode rapide de GPT-6.2 Sol indique une vitesse doublée et une consommation accrue</sub>
      </p>
      <p align="center">
        <a href="../images/orchestrator-models.webp"><img src="../images/orchestrator-models.webp" width="570" alt="Orchestrator : Gemini 4 Neon planifie, GPT-6.2 Sol exécute"></a><br>
        <sub>Orchestrator : Gemini 4 Neon planifie, GPT-6.2 Sol exécute</sub>
      </p>
    </td>
  </tr>
</table>

## Mises à jour et CLI

### Mises à jour

- **Après une mise à jour d’Antigravity** — Si la traduction ou les options disparaissent, vérifiez la version prise en charge en haut de cette page puis réappliquez vos réglages.
- **Mises à jour automatiques** — Au démarrage, l’outil s’appuie sur la vérification précédente pour décider de contacter GitHub et attend au moins 24 heures après un succès. Un point bleu sur le menu en haut à droite (`···`) signale une nouvelle version. Désactivable dans **À propos** (`关于`), avec vérification manuelle (`检查更新`) toujours disponible.

Si la mise à jour intégrée est indisponible, téléchargez [`regravity.exe`](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe), quittez Regravity et remplacez l’ancien exécutable. Vos réglages seront conservés.

### CLI PowerShell

Ouvrez PowerShell dans le dossier contenant `regravity.exe` :

Les commandes qui activent ou désactivent les fournisseurs règlent aussi l’interface d’Antigravity sur l’anglais. Pour garder le français, remplacez `en` par `fr`.

| Action | Commande |
| --- | --- |
| Lister les codes de langue | `.\regravity.exe locales` |
| Appliquer le français | `.\regravity.exe apply --locale fr` |
| Anglais officiel + métriques | `.\regravity.exe apply --locale en --session-metrics` |
| Anglais officiel + curseur de raisonnement | `.\regravity.exe apply --locale en --effort-slider` |
| Activer les fournisseurs et les modèles | `.\regravity.exe apply --locale en --account-models` |
| Désactiver les fournisseurs et les modèles | `.\regravity.exe apply --locale en --account-models=false` |
| Activer la restauration du contexte après compaction | `.\regravity.exe rehydrate --enable` |
| Désactiver la restauration du contexte après compaction | `.\regravity.exe rehydrate --disable` |
| Afficher le diagnostic anonymisé (JSON) | `.\regravity.exe doctor` |
| Voir les réglages actuels | `.\regravity.exe status` |
| Restaurer la version officielle | `.\regravity.exe restore` |
| Voir toutes les options | `.\regravity.exe --help` |

### Compiler depuis les sources

Nécessite Windows, PowerShell 7, Go 1.26.3+ et la CLI Wails v2 :

```powershell
.\build.ps1 -Target gui
```

Génère `build/bin/regravity.exe`.

## Dépannage

- **WebView2 manquant au démarrage** — Installez le [runtime Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) puis relancez `regravity.exe`.

---

## Clause de non-responsabilité

1. Il s'agit d'un projet non officiel maintenu par la communauté et n'est ni affilié, ni approuvé ni autorisé par Google ou Antigravity.
2. Google Antigravity et les marques associées appartiennent à leurs propriétaires respectifs.
3. Cet outil est fourni pour un usage personnel et éducatif. Veuillez vous assurer du respect des conditions de service du logiciel concerné.

[Licence MIT](../../LICENSE)
