# KARMA VILLAGE — Plateforme citoyenne participative

Plateforme **gratuite, indépendante et non partisane** pour réunir les citoyens français
souhaitant contribuer librement à la construction d'un modèle économique plus équitable.

**Budget de lancement : 0 €** — GitHub Pages (hébergement) + Supabase (base de données et comptes, offre gratuite).

## Fonctionnalités
- Inscription et profils citoyens (ville, compétences, projet personnel)
- Partage des compétences et connaissances (annuaire cherchable)
- Proposition d'idées et de projets, constitution d'équipes, soutiens
- Discussions participatives avec synthèse IA
- Décisions participatives : votes publics, une personne = une voix
- Entraide : offres et demandes d'aide de proximité
- Coordination par IA : compétences détectées, citoyens compatibles, plan d'action
- PWA installable sur Android (et iPhone), utilisable hors-ligne
- Modules KARMA intégrés progressivement : **WORK AI** (coordination), **MONEY AI**
  (budget participatif), **CONNECT** (annuaire et villages), **UNIVERSALIS XIII** (socle de sagesse)

## Deux modes de fonctionnement
1. **Mode local** (par défaut) : tout fonctionne immédiatement sur l'appareil du visiteur.
2. **Mode Supabase** : comptes et données partagés entre tous les citoyens.
   Activation en 3 étapes : voir [DEPLOIEMENT.md](DEPLOIEMENT.md).

## Développement
Aucun outil de build : HTML/CSS/JS natifs. Tests : `python3 tests/test_platform.py`.
Chaque push sur `main` lance les tests puis déploie automatiquement sur GitHub Pages.
