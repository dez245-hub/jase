<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/scarabee-sceau-or.svg">
    <img src="images/scarabee-sceau-noir.svg" alt="Sceau du scarabée" width="128">
  </picture>
</p>

# Jase

Dictée québécoise pour Android. Tu pèses, tu parles, tu arrêtes : c'est nettoyé, ponctué et déjà dans le presse-papier.
Logiciel libre (GPL-3.0), gratuit, sans pub, sans compte, environ 100 Ko.

> **Version d'essai (0.3.1).** Jase est en test : ça peut se tromper ou planter. Trois choses à savoir :
> - La voix est reconnue par Google. En ligne, elle passe par les serveurs de Google.
> - Android peut bloquer l'envoi de textos par une app installée hors du Play Store. Voir l'étape 3 de l'installation.
> - Android 8 ou plus seulement. Ne s'installe pas sur iPhone.

## Quatre formats

| Format | Ce que ça fait | Le bouton |
|---|---|---|
| Note | Texte propre | Partager |
| Liste | « du lait des œufs trois pains » devient un article par ligne | Keep |
| Texto | Choisis un contact et ça part de l'app, avec 3 s pour annuler | Envoyer |
| Courriel | Salutation et formule de fin sur leurs lignes; dis « objet » pour le sujet | Courriel (ouvre Gmail, déjà rempli) |

Dans Keep : ouvre la note, puis « Cases à cocher » pour transformer les lignes en liste à cocher.

## Ce qui est nettoyé

Les « euh », les « tsé », les « là » qui traînent (pas « chu là » ni « mets ça là »), les mots répétés, les faux départs,
et les corrections : « on se voit mardi, je veux dire mercredi » donne « On se voit mercredi ».
Ce sont des règles, pas une intelligence artificielle : ça se trompe des fois. Le bouton Annuler défait la dernière phrase.

## Le bouton à crans

| Cran | Exemple |
|---|---|
| Propre | Je ne suis pas là |
| Relax | Je suis pas là |
| Joual | Chu pas là |
| Magané | J'pas là |
| Charrue | Ch'pas là |

Il se tourne avant, pendant ou après la dictée, et revient en arrière. Chaque format garde son cran. Il est absent des listes.

## Installation

1. Ouvre `jase-0.3.1.apk` sur le téléphone et accepte la source. Sur Samsung, désactive « Blocage auto » s'il refuse.
2. Premier tap sur le micro : accepte la permission Micro.
3. Premier texto : accepte la permission SMS. Si c'est grisé : infos de l'app, menu ⋮, « Autoriser les paramètres restreints », puis Autorisations, SMS.
4. Pour dicter d'un seul tap : ajoute le widget Jase à l'écran d'accueil.

L'app Google doit être installée et avoir accès au micro. Android 8 ou plus. La ponctuation automatique et les sacres au complet demandent Android 13 ou plus.

## Vie privée

Jase n'a pas la permission Internet : tout reste sur le téléphone. La reconnaissance est faite par le service vocal choisi (Google par défaut);
en ligne, la voix passe par ses serveurs. « Hors ligne si possible » demande la reconnaissance sur l'appareil.

## Compiler

    sudo apt install default-jdk-headless aapt apksigner zipalign dalvik-exchange libandroid-23-java nodejs
    ./tester.sh && ./compiler.sh

`compiler.sh` signe avec `cle/jase.jks` (il en crée une si elle manque). Garde ta clé et ne la publie jamais : sans elle, une mise à jour ne s'installe pas par-dessus.

| Fichier | Rôle |
|---|---|
| `assets/texte.js` | Tout le traitement du texte : commandes, nettoyage, joual, listes, courriels |
| `assets/app.js`, `index.html` | L'interface |
| `src/.../Dictee.java` | La dictée continue |
| `src/.../Texto.java` | L'envoi des textos |
| `src/.../Widget.java` | Le widget |
| `src/.../Principale.java` | Le pont avec Android |

Police : Bricolage Grotesque (OFL, voir `docs/`).

## Licence

Copyright (C) 2026 DEZ245. Logiciel libre sous **GNU GPL version 3** : tu peux l'utiliser, l'étudier, le modifier et le redistribuer, à condition de garder la même licence. Aucune garantie. Texte complet : [LICENSE](LICENSE). La 0.3.1 affiche encore l'ancien nom d'auteur « Atelier DIY Dez » dans ses réglages.
