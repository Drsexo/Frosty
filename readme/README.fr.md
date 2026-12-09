<div align="center">

# 🧊 FROSTY

### Congélateur GMS & Économiseur de Batterie

[![Magisk](https://img.shields.io/badge/Magisk-20.4%2B-00B0FF.svg)](https://github.com/topjohnwu/Magisk)
[![KernelSU](https://img.shields.io/badge/KernelSU-Supported-green.svg)](https://github.com/tiann/KernelSU)
[![APatch](https://img.shields.io/badge/APatch-Supported-orange.svg)](https://github.com/bmax121/APatch)
[![License](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](LICENSE)
![Downloads](https://img.shields.io/github/downloads/Drsexo/Frosty/total)

[Fonctionnalités](#fonctionnalités) • [Installation](#installation) • [Utilisation](#utilisation) • [Catégories](#catégories-gms) • [FAQ](#faq)

---

[🇬🇧 English](https://github.com/Drsexo/Frosty) • 🇫🇷 Français • [🇩🇪 Deutsch](README.de.md)  
[🇵🇱 Polski](README.pl.md) • [🇮🇹 Italiano](README.it.md) • [🇪🇸 Español](README.es.md)  
[🇧🇷 Português](README.pt-BR.md) • [🇹🇷 Türkçe](README.tr.md) • [🇮🇩 Indonesia](README.id.md)  
[🇷🇺 Русский](README.ru.md) • [🇺🇦 Українська](README.uk.md) • [🇨🇳 中文](README.zh-CN.md)  
[🇯🇵 日本語](README.ja.md) • [🇸🇦 العربية](README.ar.md)

</div>

## Vue d'ensemble

Frosty optimise la durée de vie de la batterie en gelant et en isolant les GMS, en appliquant des améliorations de Doze à l'échelle du système et en automatisant le comportement de l'écran éteint. Configurez tout via la WebUI.

## Fonctionnalités

- **Gel des GMS** : Désactivez les services GMS à travers 8 catégories.
- **Isolateur GMS** : Restreint uniquement les apps Google, en trois niveaux, pendant que l'appareil est verrouillé (Minimum / Modéré / Maximum)
- **App Doze** : Retirez n'importe quelle application de la liste d'exemption d'économie d'énergie Doze d'Android. Choisissez des apps, appuyez sur « Appliquer », redémarrez une fois. GMS est également sélectionnable ici.
- **Deep Doze** : Restrictions en arrière-plan pour toutes les applications pendant que l'appareil est verrouillé (Minimum / Modéré / Maximum)
- **Optimisation Écran Éteint** : Désactive les connexions sélectionnées (Wi-Fi, Bluetooth, données, NFC, localisation, capteurs, mode basse consommation du panneau) et exécute optionnellement le nettoyage RAM après que l'appareil est resté verrouillé pendant un délai configurable, restaure au déverrouillage
- **Désactiver le suivi Google** : Désactive les analyses GMS, la télémétrie Clearcut, le polling Phenotype et le suivi publicitaire.
- **Ajustements du Kernel** : Optimisations du planificateur, de la VM, du réseau et du débogage.
- **Optimiseur de RAM** : Réglage automatique ZRAM, seuils LMK/LMKD/PSI, désactivation de la récupération OEM, paramètres mémoire VM (Modéré / Maximum), Nettoyeur RAM configurable.
- **Props Système** : Désactivez les propriétés de débogage pour économiser la RAM et la batterie.
- **Arrêt des Logs** : Arrête les processus de journalisation (logs) et de débogage qui drainent la batterie.
- **Tuner Économiseur de Batterie** : Personnalisez ce que fait l'économiseur de batterie intégré à Android lorsqu'il est actif, y compris une option pour conserver le taux de rafraîchissement maximal pendant qu'il est actif.
- **Préréglages & Apparence** : préréglages Sûr / Modéré / Extrême / D'origine, 19 palettes de couleurs, styles de verre, noir AMOLED.

## Installation

**Prérequis :** Android 9+, Magisk 20.4+ / KernelSU / APatch, Services Google Play (GMS)

1. Téléchargez depuis [Releases](https://github.com/Drsexo/Frosty/releases).
2. Installez via votre gestionnaire root.
3. Redémarrez l'appareil.
4. Ouvrez la WebUI pour activer les fonctionnalités.

> [!NOTE]
> Les utilisateurs de Magisk peuvent utiliser [KsuWebUI](https://github.com/KOWX712/KsuWebUIStandalone/releases) / [WebUI-X](https://github.com/MMRLApp/WebUI-X-Portable/releases) pour accéder à la WebUI.

> [!NOTE]
> Sur KernelSU/APatch, Frosty demande une installation à chaud. Si votre gestionnaire le prend en charge, actualisez la WebUI après l'installation au lieu de redémarrer. Redémarrez si quelque chose semble anormal. Magisk nécessite toujours un redémarrage.

## Catégories GMS

#### Sûr à désactiver
| Catégorie | Impact |
|----------|--------|
| 📊 **Télémétrie** | Aucun. Arrête les publicités, les analyses, le suivi. |
| 🔄 **Arrière-plan** | Les mises à jour automatiques peuvent être retardées. |

#### Peut perturber des fonctionnalités
| Catégorie | Fonctionnalités perturbées |
|----------|-------------|
| 📍 **Localisation** | Maps, navigation, Localiser mon appareil, partage de position |
| 📡 **Connectivité** | Chromecast, Quick Share, Fast Pair |
| ☁️ **Cloud** | Connexion Google, Saisie automatique, mots de passe, sauvegardes |
| 💳 **Paiements** | Google Pay, paiement sans contact NFC |
| ⌚ **Appareils connectés** | Wear OS, Google Fit, suivi de la condition physique |
| 🎮 **Jeux** | Succès Play Jeux, classements, sauvegardes cloud |

## Isolateur GMS

Restreint uniquement les apps Google (Play Services, Play Store, Android Auto et autres). Tout est restauré au déverrouillage.

| Niveau | Ce qu'il fait |
|-------|--------------|
| **Minimum** | Garde les apps d'assistance Google au repos en permanence. Le push et le Play Store continuent de fonctionner. |
| **Modéré** | Laisse aussi les apps Google dormir en arrière-plan pendant que l'appareil est verrouillé depuis 5 minutes. |
| **Maximum** | Coupe aussi le réseau de Google pendant le verrouillage, donc le push attend jusqu'au déverrouillage. Les apps partageant une identité avec Play Services sont coupées aussi. |

## Niveaux de Deep Doze

Tous les niveaux réécrivent les constantes Doze et activent le flex-idle du JobScheduler sur Android 13+. Les restrictions suivent l'état de verrouillage, pas l'état de l'écran. Le déverrouillage restaure chaque modification.

- **Minimum** : délais Doze plus courts et le bucket de standby `frequent`.
- **Modéré** : après 5 minutes de verrouillage, un tueur de wakelocks s'exécute, IDLE est forcé et les applications passent au bucket `rare`.
- **Maximum** : idem avec le bucket `restricted`. Refuse en plus `WAKE_LOCK` pour les applications restreintes, bloque l'accès aux capteurs (y compris lever-pour-réveiller) pour toutes les applications sauf le dialer par défaut pendant le verrouillage avec l'écran éteint, et tue les wakelocks immédiatement lors de l'application.

## Optimiseur RAM

Réglage automatique de la compression ZRAM, des seuils LMK / LMKD / PSI, des nœuds de récupération OEM et des paramètres mémoire VM. Le niveau **Maximum** augmente les poids LMK d'environ 50-70 % et utilise des seuils LMKD/PSI plus proactifs. Le Profil multitâche (Performance / Équilibré / Économie d'énergie) contrôle séparément le nombre d'applications en arrière-plan que l'ActivityManager garde prêtes à reprendre instantanément.
## FAQ

**Q : Pourquoi mes notifications sont-elles retardées ?**  
R : App Doze et Deep Doze restreignent l'activité en arrière-plan. GMS/Firebase est lui-même sur liste blanche par défaut, donc la distribution des push reste intacte, mais les applications de messagerie tierces doivent toujours être ajoutées à la liste blanche de Deep Doze dans la WebUI. L'Isolateur GMS en Modéré ou Maximum peut aussi retarder le push pendant que l'appareil est verrouillé.


**Q : Que se passe-t-il si je désactive le module dans le gestionnaire au lieu d'éteindre les fonctionnalités ?**  
R : Frosty cesse de fonctionner au prochain redémarrage, mais les paramètres qu'il a déjà écrits (constantes Doze, buckets de standby, app ops, paramètres système) restent en place et ses moniteurs continuent de fonctionner jusqu'à ce que vous redémarriez. Éteignez d'abord les fonctionnalités dans la WebUI, puis désactivez le module. Supprimer le module exécute la réversion de désinstallation de Frosty au prochain redémarrage.

**Q : Où est passé GMS Doze ?**  
R : Il fait désormais partie de App Doze. Ouvrez le sélecteur d'App Doze et sélectionnez GMS.

**Q : Frosty fonctionne-t-il avec Device Health Services / Batterie adaptative ?**  
R : Oui. Pas besoin de désactiver Device Health Services ni de révoquer son accès aux usages. Android ne permet pas aux changements prédits d'écraser les buckets de standby définis depuis root, donc les deux ne se marchent pas dessus.

**Q : App Doze a-t-il besoin d'un méta-module sur KernelSU/APatch ?**  
R : Idéalement oui, pour moins de détections. Sans, Frosty effectue lui-même le bind mount de ses overlays XML.

**Q : Est-ce que cela fonctionne sans les Services Google Play ?**  
R : Les Ajustements du Kernel, les Props Système, la Désactivation du Flou, l'Arrêt des Logs, l'Optimiseur et Nettoyeur RAM, et Deep Doze fonctionnent tous. Les fonctionnalités GMS nécessitent GMS.

**Q : Est-ce que quelque chose est activé après l'installation ?**  
R : Non. Tout est désactivé par défaut. Activez uniquement ce dont vous avez besoin.

## Crédits

- **kaushikieeee** [GhostGMS](https://github.com/kaushikieeee/GhostGMS)
- **gloeyisk** [Universal GMS Doze](https://github.com/gloeyisk/universal-gms-doze)
- **Azyrn** [DeepDoze Enforcer](https://github.com/Azyrn/DeepDoze-Enforcer)
- **MoZoiD** [Script de désactivation des composants GMS](https://t.me/MoZoiDStack/137)
- **s1m** [SaverTuner](https://codeberg.org/s1m/savertuner)
- **Rama-X2** [GMS Breaker Miyabi Core](https://github.com/Rama-X2/gms-breaker-miyabi-core), l'inspiration de l'Isolateur GMS
- [xizt158](https://github.com/xizt159) pour de nombreuses contributions de qualité

## Licence

Sous licence **GPL v3**, voir [LICENSE](LICENSE).  
Le nom **Frosty** est réservé exclusivement aux versions officielles. Les forks doivent utiliser un nom différent et indiquer clairement qu'ils ne sont pas officiels. L'auteur original n'assume aucune responsabilité pour les dommages causés par des versions non officielles ou modifiées.
