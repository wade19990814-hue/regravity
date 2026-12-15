<div align="center">
  <h1><img src="../images/regravity.svg" width="100%" alt="Regravity · Google Antigravity · Windows x64"></h1>
  <p><em>Antigravity décolle ; Regravity le ramène dans votre langue et sous votre contrôle.</em></p>
  <p>Suite d’extensions pour <strong>Google Antigravity</strong> : outil Windows pour 18 traductions d’interface, quotas intégrés, curseur d’effort de réflexion, barre flottante, changement de compte et modèles externes/routage — plus un plugin multiplateforme sans patch pour les sessions, l’usage, le diagnostic réseau et les garde-fous.</p>
  <p>
    <a href="https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe"><img src="https://img.shields.io/badge/Download-Latest_(Windows_x64)-087F68?style=for-the-badge" alt="Télécharger la dernière version de Regravity pour Windows x64"></a>
    <a href="https://github.com/wadewu-ml/regravity/releases"><img src="https://img.shields.io/badge/Releases-GitHub-26344D?style=for-the-badge&logo=github" alt="Versions sur GitHub"></a>
    <img src="https://img.shields.io/badge/Antigravity-2.41.1_tested-26344D?style=for-the-badge" alt="Testé avec Antigravity App 2.41.1">
    <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-26344D?style=for-the-badge" alt="Licence MIT"></a>
  </p>
  <p>
    <sub>
      <a href="./README.zh-CN.md">简体中文</a> · <a href="../../README.md">English</a> · <a href="./README.zh-Hant.md">繁體中文</a> · <a href="./README.ja.md">日本語</a> · <a href="./README.ko.md">한국어</a> · <a href="./README.de.md">Deutsch</a> · <a href="./README.es.md">Español</a> · <strong>Français</strong> · <a href="./README.pt-BR.md">Português (Brasil)</a> · <a href="./README.ru.md">Русский</a> · <a href="./README.tr.md">Türkçe</a> · <a href="./README.vi.md">Tiếng Việt</a> · <a href="./README.it.md">Italiano</a> · <a href="./README.ar.md">العربية</a> · <a href="./README.id.md">Bahasa Indonesia</a> · <a href="./README.pl.md">Polski</a> · <a href="./README.cs.md">Čeština</a> · <a href="./README.hu.md">Magyar</a> · <a href="./README.bg.md">Български</a>
    </sub>
  </p>
</div>

[Démarrage rapide](#démarrage-rapide) · [Commandes du chat](#commandes-du-chat) · [Modèles](#comptes-et-modèles) · [Sessions](#sessions-et-réseau) · [Plugin](#plugin-antigravity) · [Restauration](#mise-à-jour-et-restauration) · [CLI](#powershell)

<p align="center">
  <a href="../images/chat-model-menu.webp"><img src="../images/chat-model-menu.webp" width="34%" alt="Sélecteur de modèle du chat et curseur d’effort de raisonnement"></a>
  <a href="../images/session-quota-before-first-call.webp"><img src="../images/session-quota-before-first-call.webp" width="36%" alt="Panneau des métriques de session et des quotas restants au-dessus de l’anneau à côté du sélecteur de modèle"></a>
</p>

<p align="center"><sub>Sélecteur de modèle du chat et curseur d’effort de raisonnement · Métriques de session et quotas de modèles</sub></p>

## Démarrage rapide

> [!TIP]
> **Deux façons d’utiliser Regravity (séparément ou ensemble sans conflit) :**
> - **Outil de configuration `regravity.exe` (Windows x64, ci-dessous)** — applique une fois les améliorations client (18 traductions de l’interface, anneau de quota dans le chat, curseur de raisonnement, barre flottante, bascule multi-comptes Google, modèles externes et routage), avec des vues autonomes pour les sessions et le réseau. Vous pouvez fermer `regravity.exe` après application.
> - **[Plugin Regravity](#plugin-antigravity) (Windows / macOS / Linux, Antigravity 2.39+)** — extension sans patch intégrée à la barre latérale et au volet auxiliaire d’Antigravity (Sessions, Utilisation et santé du cache, Diagnostic réseau et débit, outils Agent, aide-mémoire après compactage et garde-fous de sécurité) ; conservée automatiquement lors des mises à jour du client.

[Téléchargez regravity.exe](https://github.com/wadewu-ml/regravity/releases/latest/download/regravity.exe) pour **Windows x64** et lancez-le directement. La fenêtre de configuration prend en charge 19 langues.

1. **Vérifiez le dossier.** Utilisez **Changer d'emplacement** pour sélectionner le dossier contenant `Antigravity.exe` si nécessaire.
2. **Choisissez vos options.** Sélectionnez l’une des 18 traductions dans **Langue**, ou conservez l’anglais. Dans **Fonctions**, activez uniquement les outils souhaités. La traduction ne modifie ni vos requêtes ni l’historique des conversations.
3. **Enregistrez votre travail** et quittez Antigravity. Cliquez sur **Appliquer les modifications**. Une fois Antigravity rouvert, vous pouvez fermer Regravity.

> [!WARNING]
> Si Antigravity reste actif dans la zone de notification, quittez-le depuis son icône. **Forcer à quitter et réessayer** peut interrompre des sessions en cours et faire perdre des modifications non enregistrées.

<p align="center">
  <a href="../images/language-settings.webp"><img src="../images/language-settings.webp" width="63%" alt="Fenêtre de configuration de Regravity affichant Antigravity v2.40.0, la navigation latérale et le chinois simplifié sélectionné"></a>
</p>

<p align="center"><sub>Configuration sur Antigravity 2.40.0</sub></p>

## Commandes du chat

| Activer dans Fonctions | Utilisation |
| --- | --- |
| **Métriques de session** | Survolez l’anneau à côté du sélecteur de modèle pour voir les quotas sur 5 heures et hebdomadaires ainsi que les heures de réinitialisation. Après un appel, consultez le contexte utilisé, le débit, le cache et le délai avant le premier jeton. |
| **Curseur d’effort de raisonnement** | Ouvrez le sélecteur de modèle, faites glisser le curseur sur un niveau pris en charge et relâchez pour appliquer. |
| **Barre d’état flottante** | Suivez les conversations en arrière-plan, repérez les demandes d’approbation et cliquez sur une ligne pour y revenir. Réduisez la barre ou réglez l’opacité et le son dans son tiroir. |
| **Aide-mémoire après compactage** | Après la compression d’une longue conversation, l’appel suivant reçoit un rappel unique des demandes, étapes actives, erreurs récentes, fichiers et état Git disponible. |

Les trois premières options modifient `app.asar` lorsque vous cliquez sur **Appliquer les modifications**. **Aide-mémoire après compactage** agit immédiatement sans redémarrage : elle enregistre un hook `PreInvocation` dans `~/.gemini/config/hooks.json` (via Node.js, Python 3 ou PowerShell), filtre les secrets courants et limite le rappel à 16 Kio (laissez-la désactivée pour ne pas inclure les détails de l’espace de travail). Si vous installez aussi le [Plugin Regravity](#plugin-antigravity), les deux partagent leur état sans double injection.

<a href="../images/floating-hud.webp"><img src="../images/floating-hud.webp" width="100%" alt="Barre d’état flottante en mode clair avec mini-pilule réduite et en mode sombre avec tiroir de réglages intégré"></a>

<p align="center">
  <a href="../images/thinking-effort-high.webp"><img src="../images/thinking-effort-high.webp" width="45%" alt="Sélecteur de modèle avec effort de raisonnement réglé sur Élevé"></a>
  <a href="../images/thinking-effort-max.webp"><img src="../images/thinking-effort-max.webp" width="45%" alt="Sélecteur de modèle avec effort de raisonnement réglé sur Maximal"></a>
</p>

<p align="center"><sub>Comparer les niveaux de raisonnement Élevé et Maximal</sub></p>

## Comptes et modèles

> [!IMPORTANT]
> Les fonctions qui patchent le client (traduction, contrôles intégrés au chat, changement de compte Google et modèles externes) nécessitent une version vérifiée d’Antigravity (actuellement **2.41.1** sous Windows x64). Différez la mise à jour si vous dépendez des modèles externes ou du changement de compte ; les outils sans patch (Sessions, Utilisation, Réseau, Aide-mémoire et le [Plugin Regravity](#plugin-antigravity)) continuent de fonctionner après les mises à jour du client.

- **Comptes Google** : Connectez-vous dans Antigravity, puis cliquez sur **Enregistrer le compte actuel** dans **Comptes Google** (`Google 账号`). Utilisez **Ajouter un compte Google** pour ajouter d’autres comptes partageant les projets et l’historique locaux, consulter les niveaux `FREE`/`PRO`/`ULTRA` et leurs quotas, puis basculer via **Changer et redémarrer**.
- **ChatGPT et services personnalisés** : Dans **Fournisseurs et modèles** (`供应商和模型`), connectez-vous à ChatGPT, cliquez sur **Scanner en local** (`扫描本机`) pour détecter les passerelles locales ou ajoutez des services personnalisés (**Chat Completions**, **Responses** ou **Anthropic Messages**). Sélectionnez vos modèles, testez-les en lot avec **Tester la sélection**, activez le **mode rapide** sur les modèles ChatGPT compatibles et autorisez éventuellement l’exécution Orchestrator.
- **Routage des modèles** : Dans **Routage des modèles** (`模型调度`), la **bascule auto du chat principal** (429/quota/5xx, rotation optionnelle de comptes ChatGPT, chaînes par modèle et pause) et le **routage économique des sous-tâches** (sous-agents de recherche en lecture seule et titres/résumés en arrière-plan, avec effort de réflexion dédié et retour automatique au modèle d’origine) fonctionnent indépendamment.
- **Confidentialité et interrupteurs** : Chaque fournisseur dispose d’un interrupteur indépendant ; le désactiver conserve les clés et sélections enregistrées. **Masquer les infos des comptes** (`隐私打码`) masque les chemins, comptes, URL, adresses IP et journaux dans toute l’application.

<p align="center">
  <a href="../images/google-accounts.webp"><img src="../images/google-accounts.webp" width="49%" alt="Comptes Google enregistrés avec badges ULTRA, PRO et FREE et anneaux de quota par groupe de modèles"></a>
  <a href="../images/providers.webp"><img src="../images/providers.webp" width="49%" alt="Interrupteurs de fournisseurs et sélection de modèles intégrée avec détails de compte masqués"></a>
</p>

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

Ces outils en lecture seule fonctionnent directement dans la fenêtre `regravity.exe` sans modifier Antigravity, ou nativement au sein d’Antigravity grâce au [Plugin Regravity](#plugin-antigravity).

- **Utilisation des sessions** affiche les totaux de jetons, le taux de cache, l’activité par jour et la répartition par modèle. Filtrez les conversations récentes par espace de travail ou mot-clé.
- **Sessions** effectue des recherches dans l’historique local. Lisez en Markdown, repliez les réflexions et appels d’outils, ajoutez des favoris annotés, exportez en Markdown ou déplacez les anciennes sessions vers la Corbeille.
- **Diagnostic réseau** compare la configuration proxy et les régions IPv4/IPv6. Testez les services IA ou incluez les sites de streaming, mesurez le débit et la gigue, puis copiez un rapport masqué.

<p align="center">
  <a href="../images/session-usage.webp"><img src="../images/session-usage.webp" width="49%" alt="Tableau de bord d’utilisation des sessions avec résumé des jetons, carte thermique d’activité et tendance quotidienne"></a>
  <a href="../images/sessions-archive.webp"><img src="../images/sessions-archive.webp" width="49%" alt="Archive locale des sessions en mode sombre avec favoris, bloc de réflexion et affichage des appels d’outils"></a>
</p>

<p align="center">
  <a href="../images/network-check.webp"><img src="../images/network-check.webp" width="58%" alt="Diagnostic réseau affichant proxy et régions de sortie IPv4/IPv6 masqués, test de débit et disponibilité des services d’IA"></a>
</p>

## Plugin Antigravity

Sous **Windows, macOS et Linux** (**Antigravity 2.39+** avec **Node.js 22.5+**), le plugin sans patch [`plugins/regravity`](../../plugins/regravity/README.md) s’ouvre depuis la barre latérale gauche ou le volet latéral (`+`) d’Antigravity sans toucher à `app.asar` :

- **Espace à 4 onglets et outils Agent** : Parcourez vos **Sessions** locales (notes de favoris, ajout d’une capsule de reprise au chat, export `.md` vers `~/Downloads`), inspectez l’**Utilisation** et la santé du cache, lancez un **Diagnostic réseau** avec test de débit Cloudflare ou interrogez directement l’Agent dans le chat (`~115 jetons` au repos).
- **Hooks instantanés** : Activez ou suspendez l’**Aide-mémoire après compactage** (activée par défaut), le **Rappel de fin de tâche longue** et la **Confirmation des commandes risquées / fichiers sensibles** sans redémarrer (`0 ms` de surcoût lorsqu’ils sont coupés).

**Installation ou mise à jour en un clic par l’Agent (collez cette invite dans le chat Antigravity) :**

```text
Installe (ou mets à jour) le plugin Regravity : vérifie que Node.js 22.5+ est présent, récupère uniquement le dossier plugins/regravity depuis https://github.com/wadewu-ml/regravity vers mon dossier global de plugins Antigravity (~/.gemini/config/plugins/regravity sur macOS/Linux, %USERPROFILE%\.gemini\config\plugins\regravity sur Windows), supprime les fichiers temporaires et ne modifie pas manuellement ~/.gemini/config/config.json. Confirme que le plugin et le serveur regravity_studio sont prêts, puis donne-moi le lien [Regravity](customization://regravity).
```

Consultez le **[Guide du plugin Regravity](../../plugins/regravity/README.md)** pour l’installation manuelle et le comparatif avec `regravity.exe`.

## Mise à jour et restauration

- **Mettre à jour** depuis **Paramètres** lorsqu’un point bleu apparaît, ou en remplaçant l’exécutable. Rouvrez Regravity et cliquez sur **Réappliquer** après une mise à jour du client ou de l’outil. L’ouverture de la fenêtre actualise aussi l’aide-mémoire s’il est activé.
- **Restaurer** en enregistrant votre travail, en quittant Antigravity puis en choisissant **Paramètres → Restaurer l'original**. Conservez `resources/app.asar.clean-backup` à son emplacement. Pour retirer l’aide-mémoire, désactivez-le séparément dans **Fonctions**.

## PowerShell

Remplacez `en` par n’importe quel code de langue renvoyé par `.\regravity.exe locales`.

| Tâche | Commande |
| --- | --- |
| Lister les codes de langue | `.\regravity.exe locales` |
| Appliquer le français | `.\regravity.exe apply --locale fr` |
| Activer métriques / curseur / barre | `.\regravity.exe apply --locale en --session-metrics --effort-slider --floating-hud` |
| Activer / désactiver les fournisseurs | `.\regravity.exe apply --locale en --account-models` / `.\regravity.exe apply --locale en --account-models=false` |
| Aide-mémoire après compactage | `.\regravity.exe rehydrate --enable` / `.\regravity.exe rehydrate --disable` |
| État / diagnostic / restauration | `.\regravity.exe status` / `doctor` / `restore` |

- **Compiler depuis les sources** (Windows, PowerShell 7, Go 1.26.3+, CLI Wails v2) : `.\build.ps1 -Target gui` → `build/bin/regravity.exe`.

## Dépannage

- **WebView2 manquant au démarrage** — Installez le [runtime Microsoft Edge WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download) puis relancez `regravity.exe`.

---

## Clause de non-responsabilité

1. Il s'agit d'un projet non officiel maintenu par la communauté et n'est ni affilié, ni approuvé ni autorisé par Google ou Antigravity.
2. Google Antigravity et les marques associées appartiennent à leurs propriétaires respectifs.
3. Cet outil est fourni pour un usage personnel et éducatif. Veuillez vous assurer du respect des conditions de service du logiciel concerné.

[Licence MIT](../../LICENSE) · [Crédits et licences de traduction](../../assets/patches/TRANSLATION-NOTICES.txt)
