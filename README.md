# 🌍 GeoRecherche – Plateforme Universitaire Géoscientifique

> **Plateforme universitaire moderne de ressources pédagogiques, scientifiques et documentaires dédiée à la géologie et aux géosciences pour les étudiants et chercheurs de Mauritanie.**

Développée avec **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (PostgreSQL + RLS + Storage)** et **shadcn/ui**.

---

## 🏛️ Contexte Académique et Institutionnel

- **Institution de rattachement** : Département Géologie – Faculté des Sciences et Techniques (FST), Université de Nouakchott, Mauritanie 🇲🇷
- **Partenaires industriels & géologiques documentés** : 
  - Société Nationale Industrielle et Minière (**SNIM** - Guelb El Rhein, Zouerate)
  - Mauritanian Copper Mines (**MCM** - Akjoujt)
  - Tasiast Mauritanie (**Kinross Gold** - Tasiast-Tirijit)
- **Public cible** : Étudiants en Licence L1-L3 (BG, Géologie, Géosciences, GéoMine), étudiants de Master (M1, M2), enseignants-chercheurs et ingénieurs des mines.
- **Bilinguisme intégral** : Français et Arabe avec support natif RTL (Right-to-Left) et sélecteur de langue interactif.

---

## ✨ Fonctionnalités Clés

### 🎓 Espace Public & Étudiant
- **Navigation hiérarchique LMD** : Cursus complet L1 à M2 avec arborescence dynamique par semestre (S1 à S6) et modules.
- **Catalogue documentaire exhaustif** : Plus de 234 documents réels issus du Reverse Engineering (cours magistraux, TD, annales d'examens, thèses de doctorat, mémoires d'ingénieurs PFE, rapports de stage minier).
- **Visionneuse interactive (`DocumentViewer`)** : Consultation intégrée des PDF, lecteur vidéo pour les 11 cours YouTube de formation SIG (QGIS, ArcGIS, ENVI), et visionneuse HD avec zoom jusqu'à 200% pour les cartes géologiques à 1/200 000 (Aleg et Akjoujt).
- **Téléchargement sécurisé** : Consultation publique libre des métadonnées, mais téléchargement conditionné à l'authentification avec génération d'URL temporaires signées (validité 1h) et incrémentation automatique des compteurs.
- **Espace personnel étudiant** : Gestion de profil, bibliothèque privée de favoris et historique complet des téléchargements récents.
- **Moteur de recherche avancé** : Recherche plein texte avec suggestions en temps réel, filtres par niveau, semestre, format et date, et protection contre les injections.
- **Module de signalement** : Possibilité pour les étudiants de signaler un document illisible, un lien brisé ou une erreur de classement.

### 🛡️ Espace Administrateur Centralisé
- **Tableau de bord dynamique** : Indicateurs clés (étudiants, documents, catégories, téléchargements) et graphiques analytiques Recharts.
- **Double mode d'importation de ressources** :
  - *Mode A (Local)* : Upload par glisser-déposer (Drag & Drop) multi-fichiers jusqu'à 100 Mo avec barre de progression et validation MIME.
  - *Mode B (Google Drive officiel)* : Connecteur OAuth2 avec explorateur de fichiers Drive, conversion automatique Google Docs/Slides en PDF/PPTX, et choix entre copie physique (Supabase Storage) ou référence externe vérifiée.
- **Gestion des ressources** : Tableau réactif (@tanstack/react-table) avec modale d'édition rapide (`QuickEditModal`), publication/dépublication en un clic.
- **Corbeille sécurisée (Soft Delete)** : Restauration immédiate des documents supprimés ou purge définitive avec modale de confirmation.
- **Gestion des utilisateurs & des annonces** : Suspension/réactivation de comptes étudiants, et éditeur d'actualités avec badges d'urgence.
- **Journal d'activité (Audit Trail)** : Traçabilité horodatée de toutes les opérations administratives.

---

## 🚀 Démarrage Rapide

### Prérequis
- Node.js 22.12+ ou 24
- pnpm (recommandé) ou npm
- Compte Supabase (pour PostgreSQL, Auth et Storage)
- Projet Google Cloud Console (pour Google OAuth & Drive API)

### 1. Installation des dépendances
```bash
pnpm install
```

### 2. Configuration des variables d'environnement
Copier [`.env.example`](.env.example) vers `.env.local`, puis renseigner vos identifiants.

### 3. Initialisation de la base de données
1. Rendez-vous dans le tableau de bord de votre projet Supabase.
2. Ouvrez l'éditeur SQL (**SQL Editor**).
3. Exécutez le script de schéma : [`supabase/schema.sql`](supabase/schema.sql) (création des 20 tables, index, triggers et politiques RLS).
4. Exécutez le script d'initialisation des données : [`supabase/seed.sql`](supabase/seed.sql) (injection des 13 catégories, cursus universitaires et des 234 documents réels inventoriés).

### 4. Lancement en un clic (Windows)

Vous disposez de scripts automatisés pour démarrer et arrêter la plateforme sans ligne de commande :

- **Pour démarrer l'application** :
  - **Option 1 (Double-clic)** : Double-cliquez sur [`start.bat`](start.bat).
  - **Option 2 (PowerShell)** : Exécutez `.\start.ps1`.
  *Le script détecte automatiquement votre gestionnaire (pnpm, npm, bun), lance le serveur en arrière-plan, vérifie la liaison sur le port 3000 et ouvre automatiquement votre navigateur sur `http://localhost:3000`.*

- **Pour arrêter l'application** :
  - **Option 1 (Double-clic)** : Double-cliquez sur [`stop.bat`](stop.bat).
  - **Option 2 (PowerShell)** : Exécutez `.\stop.ps1`.
  *Le script termine proprement le processus serveur et libère immédiatement le port 3000.*

- **Lancement classique en ligne de commande** :
```bash
pnpm dev
```
Ouvrez ensuite [http://localhost:3000](http://localhost:3000) dans votre navigateur.

---

## 🧪 Tests et vérifications

```bash
pnpm test        # tests automatiques (Vitest)
pnpm typecheck   # types TypeScript
pnpm lint        # règles ESLint
```

GitHub Actions lance ces trois commandes et le build à chaque *pull request* ([`ci.yml`](.github/workflows/ci.yml)).

- `tests/api-access.test.ts` : qui a le droit d'appeler chaque route de l'API. **Une nouvelle route doit y être déclarée**, sinon le test échoue.
- `tests/search.test.ts` : recherche sans accents, dans n'importe quel ordre, en français et en arabe.
- `tests/catalogue.test.ts`, `tests/seo.test.ts`, `tests/auth-context.test.ts` : catégories, adresses publiques, session.

Les anciens contrôles internes restent disponibles pour un administrateur via `GET /api/tests`.

## 🧭 Où écrire quoi

| Besoin | Fichier |
| --- | --- |
| Protéger une route API | `authorize('member' \| 'admin')` et `apiError()` dans `src/lib/api.ts` |
| Lire documents, catégories, statistiques | `src/lib/catalogue.ts` (routes API et pages) |
| Lire les données d'une page publique | `src/lib/public-data.ts` (sans cookie, donc page en cache) |
| Chercher dans un texte | `src/lib/search.ts` |
| Titre et description d'une page | `src/lib/seo.ts` |
| Ajouter une page protégée | `src/lib/routes.ts` (middleware et robots.txt) |

Les pages publiques sont gardées en cache 5 minutes. Une modification dans l'administration les actualise tout de suite.

---

## 📂 Structure du Projet

```
Georecherche/
├── src/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── (admin)/         # Espace Administrateur (Dashboard, Ressources, Drive, Catégories, Corbeille, Logs, Annonces)
│   │   │   ├── (auth)/          # Authentification (Connexion, Inscription, Google OAuth)
│   │   │   ├── (public)/        # Pages Publiques (Accueil, Formations, Livres, Cartes HD, Recherches, GeoFormation SIG)
│   │   │   ├── (student)/       # Espace Étudiant (Profil, Favoris, Historique)
│   │   │   ├── error.tsx        # Page d'erreur personnalisée
│   │   │   ├── not-found.tsx    # Page 404 bilingue
│   │   │   └── layout.tsx       # Layout racine avec bilinguisme FR/AR et thèmes
│   │   └── api/                 # Endpoints API sécurisés (Documents, Téléchargement signé, Recherche, Drive, Upload)
│   ├── components/
│   │   ├── admin/               # Composants d'administration (FileUploader, GoogleDriveImporter, QuickEditModal)
│   │   ├── documents/           # Fiches documentaires, DocumentCard, DocumentViewer, ReportDialog
│   │   ├── layout/              # Header bilingue/RTL, Footer académique, Navbars
│   │   ├── search/              # SearchBar avec autocomplétion et filtres
│   │   └── ui/                  # Primitives UI shadcn/ui (Button, Card, Dialog, Dropdown, Input, Tabs, Avatar)
│   ├── hooks/                   # Hooks React (useAuth, useCategories, useFavorites)
│   ├── lib/                     # Utilitaires, Auth, Supabase SSR, Client Google Drive, Tests
│   ├── messages/                # Dictionnaires bilingues i18n (fr.json, ar.json)
│   └── types/                   # Définitions TypeScript strictes (database.ts)
├── supabase/
│   ├── schema.sql               # Schéma PostgreSQL relationnel complet (20 tables + RLS + Triggers)
│   └── seed.sql                 # Données réelles migrées (234 documents, 13 catégories, 5 programmes)
├── tailwind.config.ts           # Palette de design géoscientifique GeoRecherche
└── package.json                 # Dépendances Next.js 15, Supabase, Tailwind, Recharts
```

---

## 📜 Licence & Droits

© 2025 **GeoRecherche** – Département Géologie, Faculté des Sciences et Techniques, Université de Nouakchott. Tous droits réservés.
