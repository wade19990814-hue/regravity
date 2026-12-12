<div align="center">
  <img src="../../frontend/dist/appicon.png" width="68" height="68" alt="Icône Regravity">
  <h1>Regravity</h1>
  <p><em>Antigravity décolle ; Regravity le ramène dans votre langue et sous votre contrôle.</em></p>
  <p>L’outil portable Regravity enrichit <strong>Google Antigravity</strong> sous Windows avec 18 packs de traduction, métriques de session et quotas, curseur d’effort de raisonnement, barre d’état flottante, gestion locale de l’utilisation et de l’archive des sessions, changement de compte Google et modèles ChatGPT ou compatibles OpenAI. La fenêtre de configuration prend en charge 19 langues.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-0F9D58?style=flat&logo=windows&logoColor=white" alt="Télécharger la dernière version de Regravity pour Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-18181B?style=flat&logo=github" alt="Versions sur GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.40.0_tested-18181B?style=flat" alt="Testé avec Antigravity App 2.40.0">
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
    <img src="../images/language-settings.webp" width="580" alt="Fenêtre de configuration de Regravity affichant Antigravity v2.37.0, la navigation latérale et le chinois simplifié sélectionné">
  </a>
  <br>
  <sub>Fenêtre de configuration de Regravity avec Antigravity 2.37.0.</sub>
</p>

## Ce que propose l’outil

- **18 packs de traduction, sans toucher à vos chats** — Traduit réglages, commandes du chat, menus de modèles, menus natifs et confirmations de fermeture (`zh-CN`, `zh-Hant`, `ja`, `ko`, `de`, `es`, `fr`, `pt-BR`, `ru`, `tr`, `vi`, `it`, `ar`, `id`, `pl`, `cs`, `hu`, `bg`) sans modifier vos messages ni vos saisies.
- **Métriques de session et quotas de modèles** *(facultatif)* — Ajoute une pilule adaptative à côté du sélecteur de modèle (affiche quotas actifs et vitesse de streaming sur écran large, ou anneau seul via le bouton du panneau) avec contexte utilisé, vitesse de streaming et globale, taux de cache, temps jusqu’au premier token et heures de réinitialisation.
- **Curseur d’effort de raisonnement** *(facultatif)* — Intègre un curseur capsule dans le sélecteur de modèles pour les modèles compatibles.
- **Barre d’état flottante** *(facultatif)* — Affiche une barre compacte toujours au premier plan lorsque Antigravity est en arrière-plan, pour les conversations en cours, en attente d’approbation, terminées ou en erreur. Cliquez sur une ligne pour revenir directement à cette conversation, réduisez-la en mini-pilule ou réglez directement l’opacité, l’épinglage, l’affichage au premier plan et le son de notification.
- **Restauration du contexte après compaction** *(facultatif)* — Enregistre un hook natif `PreInvocation` d’Antigravity pour restaurer les objectifs clés et fichiers actifs après le compactage d’une longue conversation (actif immédiatement sans patcher le client).
- **Utilisation des sessions et archive locale des sessions** *(intégré, lecture seule)* — Consultez les totaux de jetons, taux de réussite du cache, carte thermique d’activité et tendances quotidiennes dans **Utilisation des sessions**, ou recherchez, regroupez par projet, lisez (avec blocs de réflexion repliables et masquage des outils en un clic), ajoutez des favoris avec notes, exportez en Markdown et nettoyez les anciens chats vers la Corbeille dans **Sessions**.
- **Fournisseurs et modèles** *(facultatif)* — Changement de compte Google avec historique local partagé, niveaux d’abonnement (`FREE` / `PRO` / `ULTRA`) et quotas restants par compte directement dans Regravity ; modèles d’abonnement ChatGPT (mode rapide inclus) ou services personnalisés compatibles OpenAI dans le chat et comme exécuteurs Orchestrator.
- **Diagnostic réseau** *(intégré, à la demande)* — Détecte les proxies système/env et adaptateurs TUN, vérifie les sorties IPv4/IPv6 et conflits de région, teste les services IA (Google, Antigravity API, Gemini, ChatGPT, Claude, Grok, Meta AI, Perplexity, GitHub et services personnalisés) ou un test complet avec streaming, plus un test de débit et un rapport masqué.
- **Modulaire et réversible à l’octet près** — Chaque option fonctionne indépendamment et avec l’interface anglaise d’origine. Restaurez la version officielle depuis une sauvegarde intacte de la même version d’Antigravity à tout moment.

## Démarrage rapide

> [!TIP]
> Les libellés chinois entre parenthèses correspondent à la capture.

Choisissez la langue de l’outil en bas à gauche de la barre latérale ; l’interrupteur **Masquer les infos des comptes** (`隐私打码`) juste au-dessus masque les données sensibles dans toutes les vues pour les captures d’écran, et **Paramètres** (`设置`) permet de basculer l’**Apparence** (`外观主题`) entre **Système**, **Clair** et **Sombre**.

### Appliquer les réglages

1. Lancez `regravity.exe`. Si le dossier détecté n’est pas le bon, cliquez sur **Changer d’emplacement** (`更改位置`) et choisissez le dossier contenant `Antigravity.exe`.
2. Sélectionnez une langue dans **Langue** (`界面语言`), ou gardez **English** pour n’utiliser que les options facultatives.
3. Ouvrez **Fonctions** (`功能增强`) dans la barre latérale gauche pour activer **Métriques de session** (`会话指标`), **Curseur d’effort de raisonnement** (`思考强度滑块`), **Barre d’état flottante** (`悬浮状态条`) ou **Restauration du contexte après compaction** (`上下文压缩后自动恢复`).
4. Enregistrez votre travail, quittez Antigravity puis cliquez sur **Appliquer les modifications** (`应用更改`) en bas à droite. Antigravity redémarre avec vos réglages (ou cliquez sur **Ouvrir Antigravity** / `打开 Antigravity`), et vous pouvez fermer l’outil.

> [!WARNING]
> Si l’outil indique qu’Antigravity est encore ouvert, enregistrez votre travail et fermez-le normalement. **Forcer la fermeture et réessayer** (`强制退出并重试`) interrompt les sessions actives et peut faire perdre des modifications non enregistrées.

### Réappliquer ou restaurer

- **Réappliquer** — Si une mise à jour de Regravity modifie les traductions ou les fonctionnalités, cliquez sur **Réappliquer** (`重新应用`) pour en profiter.
- **Restaurer l’original** — Quittez Antigravity, ouvrez **Paramètres** (`设置`) dans la barre latérale gauche, cliquez sur **Restaurer l’original** (`还原官方版本`) puis confirmez. La restauration supprime la traduction et les améliorations facultatives de cette installation.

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

### Barre d’état flottante

Activez **Barre d’état flottante** (`悬浮状态条`) dans **Fonctions** (`功能增强`) et appliquez vos modifications :

- **Activité en arrière-plan d’un coup d’œil** — Lorsque Antigravity n’est pas au premier plan, une fenêtre flottante compacte liste les conversations en cours, en attente d’approbation, terminées et en erreur sur deux lignes avec icônes d’état, compteurs de temps écoulé et balises d’espace de travail. Cliquez sur une ligne pour réafficher Antigravity et ouvrir directement cette conversation.
- **Mini-pilule, nettoyage et masquage intelligent** — Réduisez la barre en une fine mini-pilule indiquant le nombre de conversations par état, faites-la glisser pour la déplacer (le redimensionnement reste ancré au bord d’écran le plus proche) et fermez les lignes terminées une par une ou toutes en un clic. Une fois fermée, la barre reste masquée jusqu’à ce qu’une autre conversation demande une approbation, se termine ou échoue.
- **Tiroir de réglages intégré** — Cliquez sur l’icône d’engrenage de la barre pour régler **Opacité** (55 %–100 %, repasse à 100 % au survol lorsque le panneau est fermé), **Toujours au premier plan**, **Afficher quand Antigravity est actif** et **Son de notification**.

<p align="center">
  <a href="../images/floating-hud.webp">
    <img src="../images/floating-hud.webp" width="600" alt="Barre d’état flottante en mode clair avec mini-pilule réduite et en mode sombre avec le tiroir de réglages intégré">
  </a>
  <br>
  <sub>Barre d’état flottante en mode clair (carte déployée et mini-pilule) et en mode sombre avec le tiroir de réglages intégré ouvert.</sub>
</p>

### Restauration du contexte après compaction

Activez ou désactivez **Restauration du contexte après compaction** (`上下文压缩后自动恢复`) dans Regravity pour une prise d’effet immédiate — sans cliquer sur **Appliquer les modifications** ni redémarrer Antigravity :

- **Hook non invasif et moteur automatique** — Choisit automatiquement un moteur local disponible dans l’ordre `Node.js → Python 3 → PowerShell`, écrit le script auxiliaire et fusionne l’entrée `regravity-compact-rehydrate` (`PreInvocation`) dans `~/.gemini/config/hooks.json` tout en préservant vos autres hooks personnalisés. La désactivation supprime l’entrée et le script (**Restaurer l’original** ne restaure que l’archive du client et ne touche pas à `hooks.json`).
- **Déclenchement unique par nouvelle compaction** — Les tours normaux renvoient immédiatement `{}` avec un surcoût négligeable. Ce n’est qu’en présence d’une nouvelle compaction dans la transcription qu’un résumé concis est injecté une fois (demande initiale et demandes récentes, fichiers récemment modifiés ou consultés, actions clés récentes), en ignorant les anciennes compactions antérieures à l’activation.
- **Masquage des secrets et option facultative** — Les jetons et secrets courants (Bearer, clés API, clés privées, etc.) sont masqués avant injection et la taille est plafonnée (16 Ko par défaut). Laissez l’option désactivée si la compaction native vous suffit ; activez-la si les longues conversations ont tendance à oublier les consignes initiales ou à rechercher de nouveau des fichiers récents.

### Fournisseurs et modèles

> [!IMPORTANT]
> Le **changement de compte Google** et l’**intégration de modèles externes** nécessitent une version vérifiée d’Antigravity (actuellement **2.40.0** sous Windows x64). Après une nouvelle mise à jour d’Antigravity, ces deux fonctions peuvent être temporairement indisponibles jusqu’à la sortie d’une version compatible de Regravity (les traductions et autres améliorations ne sont généralement pas affectées). Si vous en dépendez, différez la mise à jour d’Antigravity jusqu’à ce que Regravity prenne en charge la nouvelle version.

Ouvrez **Comptes Google** (`Google 账号`) ou **Fournisseurs et modèles** (`供应商和模型`) dans la barre latérale gauche pour activer la fonction pour Antigravity 2.40.0 sous Windows x64 :

- **Comptes Google et abonnement ChatGPT** — Connectez-vous à Google dans Antigravity, puis cliquez sur **Enregistrer le compte actuel** dans Regravity. Pour ajouter un autre compte Google, cliquez sur **Ajouter un compte Google** afin de sauvegarder le compte actuel et redémarrer Antigravity sur son écran de connexion, puis connectez-vous. Regravity enregistre automatiquement le nouveau compte. Les comptes enregistrés affichent des badges de niveau d’abonnement (`FREE`, `PRO`, `ULTRA`) ainsi que les quotas restants par groupe de modèles avec les heures de réinitialisation, vous permettant de vérifier la disponibilité avant de cliquer sur **Changer et redémarrer**. Pour ChatGPT, connectez-vous via le navigateur par défaut ou copiez le lien vers un autre navigateur de cet ordinateur ; tous les comptes Google partagent les projets et l’historique locaux. Dans **Modèles**, cochez les modèles ChatGPT souhaités et appliquez une fois pour les choisir dans le chat. Pour planifier avec Neon et exécuter avec GPT, activez l’option d’exécuteur Orchestrator avant d’appliquer (nécessite l’accès Orchestrator sur votre compte Google).
- **Services personnalisés compatibles OpenAI** — Dans **Fournisseurs → Services personnalisés**, saisissez le nom et l’URL de base API, ainsi qu’une clé API uniquement si le service exige une authentification (laissez vide sans authentification), puis choisissez **Chat Completions** (par défaut) ou **Responses** (les passerelles locales comme Magpie acceptent une URL locale telle que `http://127.0.0.1:3425/v1`). Dans **Modèles**, récupérez la liste ou ajoutez un ID exact, sélectionnez des puces de modèles parmi vos services, cliquez sur **Tester la sélection** pour tester en lot le chat et les appels d’outils, puis appliquez une fois ; dans **Réglages du modèle**, modifiez les noms affichés, testez un modèle individuel ou définissez la fenêtre de contexte (vide = valeur du fournisseur, 8 192 jetons par défaut). Pour utiliser aussi des modèles de services personnalisés comme exécuteurs Orchestrator, activez **Autoriser Orchestrator à utiliser les modèles des services personnalisés comme exécuteurs** avant d’appliquer et vérifiez la fenêtre de contexte dans **Réglages du modèle** (nécessite l’accès Orchestrator sur votre compte Google).
- **Interrupteurs indépendants, mode rapide et confidentialité** — ChatGPT et chaque service personnalisé disposent d’interrupteurs séparés ; un nouveau service est désactivé par défaut et passe en attente dès le premier modèle sélectionné : cliquez sur **Appliquer et redémarrer** pour activer les changements ou sur **Annuler les modifications** pour les abandonner. La désactivation masque les modèles tout en conservant comptes, clés, sélections et réglages d’exécuteur Orchestrator. Pour les modèles ChatGPT compatibles, cliquez sur l’éclair à côté du nom pour activer le **mode rapide** (contour = inactif, plein = actif ; consomme davantage de quota d’abonnement ; mémorisé par compte et modèle, indépendant de l’effort de raisonnement). Utilisez **Masquer les infos des comptes** (`隐私打码`) en bas de la barre latérale gauche pour masquer les chemins d’installation, comptes, URL de services, utilisation des sessions, sessions et journaux dans toute l’application.
- **Données, changement de compte et nettoyage** — L’utilisation de modèles d’abonnement ou de services personnalisés envoie l’historique, le code pertinent et les résultats d’outils à OpenAI ou au point de terminaison choisi avec son propre compte/clé. Changer de compte ChatGPT demande confirmation et s’applique sans redémarrer (les résultats d’outils en cours retournent au compte demandeur), tandis que changer de compte Google passe par **Changer et redémarrer**. La désactivation ou la restauration conserve les entrées locales : supprimez ChatGPT dans Regravity pour le déconnecter. Supprimer un compte Google enregistré efface sa copie dans Regravity. Déconnectez-vous dans Antigravity pour mettre fin à la session Google en cours.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="580" alt="Comptes Google enregistrés avec badges de niveau ULTRA, PRO et FREE et barres de quotas par groupe de modèles"></a>
  <br>
  <sub>Comptes Google enregistrés avec badges de niveau d’abonnement et aperçu des quotas par groupe de modèles (masquage de confidentialité activé).</sub>
</p>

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

### Utilisation des sessions et archive locale des sessions

Les deux vues sont intégrées directement dans Regravity et lisent les données locales d’Antigravity en lecture seule — aucun patch du client ni redémarrage n’est nécessaire :

- **Utilisation des sessions** (`会话用量`) — Analyse les bases de données locales de conversations pour récapituler le total de jetons, le taux de réussite du cache, une carte thermique d’activité, les tendances quotidiennes ainsi que la répartition par modèle et par espace de travail.
- **Sessions** (`会话管理`) — Recherche plein texte dans les titres, messages et extraits de code ; filtrage par espace de travail et tri (plus récentes, plus anciennes, regroupées par projet, taille, nombre de messages) ; lecteur de conversations avec blocs de réflexion repliables, étapes d’outils consécutives regroupées et bouton **Afficher les outils** (également respecté lors de la copie ou de l’export `.md`) ; favoris par message ou par session complète avec notes recherchables ; et nettoyage individuel ou par lot vers la Corbeille Windows.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Tableau de bord d’utilisation des sessions avec résumé des jetons, carte thermique d’activité et tendance quotidienne"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archive locale des sessions en mode sombre avec favoris, bloc de réflexion et bouton d’affichage des outils"></a>
  <br>
  <sub>Tableau de bord d’utilisation des sessions (mode clair) et lecteur d’archive locale des sessions (mode sombre).</sub>
</p>

## Mises à jour et CLI

### Mises à jour

- **Après une mise à jour d’Antigravity** — Si la traduction ou les options disparaissent, vérifiez la version prise en charge en haut de cette page puis réappliquez vos réglages. Notez que le changement de compte Google et les modèles externes peuvent rester indisponibles sur une version plus récente d’Antigravity jusqu’à la sortie d’une mise à jour compatible de Regravity — différez la mise à jour d’Antigravity si vous en dépendez.
- **Mises à jour automatiques** — Au démarrage, l’outil s’appuie sur la vérification précédente pour décider de contacter GitHub et attend au moins 6 heures après un succès. Un point bleu sur **Paramètres** (`设置`) dans la barre latérale gauche signale une nouvelle version ; ouvrez cette vue pour consulter les notes de version et mettre à jour sur place. Les vérifications automatiques peuvent être activées ou désactivées dans **Paramètres** (`设置`), tandis que **Vérifier les mises à jour** (`检查更新`) reste toujours accessible manuellement.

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
| Anglais officiel + barre d’état flottante | `.\regravity.exe apply --locale en --floating-hud` |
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
