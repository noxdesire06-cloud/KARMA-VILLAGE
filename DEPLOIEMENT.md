# Déploiement KARMA VILLAGE (0 €)

## 1. Site public — automatique
Le dépôt est hébergé gratuitement sur GitHub Pages. Chaque modification poussée sur
la branche `main` déclenche les tests automatisés puis la mise en ligne
(voir `.github/workflows/deploy.yml`). Adresse publique :
`https://noxdesire06-cloud.github.io/KARMA-VILLAGE/`

## 2. Comptes partagés entre citoyens — Supabase gratuit (à faire une fois, ~5 minutes)
1. Aller sur https://supabase.com → **Start your project** → créer un compte (gratuit, sans carte bancaire).
2. **New project** : nom `karma-village`, mot de passe de base de données au choix, région `West EU (Paris)` si proposée.
3. Menu **SQL Editor** → coller tout le contenu de `supabase/schema.sql` → **Run**.
4. Menu **Project Settings > API** : copier **Project URL** et la clé **anon public**.
5. Les coller dans `config.js` (`supabaseUrl`, `supabaseAnonKey`), pousser sur GitHub :
   le site se redéploie tout seul et les inscriptions deviennent partagées entre tous.
6. Optionnel : **Authentication > Providers > Email** — désactiver "Confirm email"
   pour une inscription immédiate des premiers citoyens.

La clé `anon` est publique par conception : la sécurité repose sur les règles
Row Level Security du schéma (chacun ne modifie que ses propres données).

## 3. PWA Android
Ouvrir l'adresse publique dans Chrome sur Android → menu ⋮ → **Installer l'application**
(ou le bouton "Installer l'app" sur le site). Icône sur l'écran d'accueil, plein écran, hors-ligne.

## Limites de l'offre gratuite Supabase (à surveiller)
Base 500 Mo, 50 000 utilisateurs actifs mensuels, projet mis en pause après
1 semaine sans activité (réactivation en un clic). Largement suffisant pour le lancement.
