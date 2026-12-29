# Lancement des groupes locaux
Le portail https://karma-village.determinedyak2.chatgpt.site/ est accessible depuis l’accueil, les projets de départ et la navigation mobile. Les inscriptions aux groupes sont distinctes des profils publics de projets. Le code postal volontaire est transmis pour préremplir le formulaire. L’inscription est privée et la coordination confirme chaque volontaire. Les rapprochements au-delà d’un code postal restent manuels et soumis à l’accord des personnes.

La page /cagnotte présente une estimation sans encaissement. La page /partager fournit l’invitation, le QR et les canaux. Le formulaire de contact se trouve dans /confidentialite. Aucun compte de réseau social ne reçoit les coordonnées d’inscription depuis cette application.

Dans la PWA, les adhésions aux projets distants utilisent project_members et attendent une réponse. Les favoris, le jeu, les votes de démonstration et les commentaires locaux restent propres à l’appareil. Les profils et équipes du module historique sont publics. Ni leurs données ni leurs mots de passe ne sont réutilisés pour les groupes locaux. Ne pas publier de coordonnées sur les fiches publiques.

Tests locaux du portail sur base isolée et vérification d’une inscription temporaire puis retrait côté hébergé. Pour la PWA, lancer python3 tests/test_platform.py et node tests/test_collectif.cjs. Le second contrôle simule les réponses de la table des équipes. Il ne valide ni le fournisseur d’e-mail Supabase ni la création de deux comptes distants réels.
