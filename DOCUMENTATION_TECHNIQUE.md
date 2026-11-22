# 🛠️ DOCUMENTATION TECHNIQUE – GEORECHERCHE
> **Architecture logicielle, modèle de données PostgreSQL, sécurité, APIs et guide de déploiement.**

---

## 1. Vue d'Ensemble de l'Architecture Technique

GeoRecherche est conçue selon une architecture moderne **Jamstack Full-Stack** avec rendu hybride (Server-Side Rendering + Static Site Generation + Client-Side Interactivity) :

| Couche | Technologie | Rôle |
|---|---|---|
| **Framework Web** | Next.js 14 (App Router) | Routage serveur/client, Server Actions, streaming, optimisation SEO |
| **Langage** | TypeScript 5+ | Typage statique strict de bout en bout (front, back, API, DB) |
| **Style & UI** | Tailwind CSS 3.4 + Radix UI | Système de design accessible, responsive mobile-first et thème bilingue RTL |
| **Internationalisation** | `next-intl` | Gestion bilingue dynamique (Français et Arabe) avec préfixage d'URL propre |
| **Base de Données** | PostgreSQL (Supabase) | Base relationnelle avec Row Level Security (RLS), index et triggers |
| **Authentification** | Supabase Auth + Google OAuth | Sessions chiffrées par cookies HttpOnly, OAuth2 PKCE |
| **Stockage Fichiers** | Supabase Storage + Google Drive API | Stockage S3 compatible avec URLs signées temporaires (validité 3600s) |
| **Visualisation Données** | Recharts | Graphiques d'administration vectoriels SVG dynamiques |

---

## 2. Modèle de Données PostgreSQL Relationnel

Le schéma de base de données relationnelle est défini dans [`supabase/schema.sql`](supabase/schema.sql) et comprend **20 tables relationnelles** :

### Tables Principales :
1. `profiles` : Profils utilisateurs liés à `auth.users` (id UUID, full_name, role 'student'/'admin', avatar_url, university, is_active, created_at, updated_at).
2. `categories` : 13 catégories racines et sous-catégories (id UUID, name, name_ar, slug, description, icon, parent_id, sort_order, is_active).
3. `programs` : Cursus universitaires LMD (id, name, name_ar, slug, level 'L1'/'L2'/'L3'/'Master1'/'Master2', category_id).
4. `semesters` : Semestres académiques (id, program_id, name, number 1 à 6).
5. `modules` : Modules d'enseignement (id, semester_id, name, name_ar, code).
6. `documents` : Table centrale des ressources documentaires (id, title, title_ar, description, category_id, program_id, semester_id, module_id, author, keywords[], cover_url, file_path, file_name, file_size, mime_type, source 'local'/'gdrive'/'external', gdrive_id, external_url, status 'published'/'draft'/'archived', download_count, view_count, is_deleted, deleted_at, uploaded_by).
7. `downloads` : Traçabilité des téléchargements (id, user_id, document_id, created_at, ip_address).
8. `favorites` : Bibliothèque de favoris par étudiant (id, user_id, document_id, created_at) avec contrainte `UNIQUE(user_id, document_id)`.
9. `announcements` : Actualités et annonces bilingues (id, title, title_ar, content, content_ar, priority 'info'/'warning'/'urgent', is_published, published_at).
10. `activity_logs` : Journal d'audit d'administration (id, user_id, action, resource_type, resource_id, details JSONB, ip_address, created_at).
11. `reports` : Signalements de documents (id, user_id, document_id, reason, description, status 'pending'/'reviewed'/'resolved', resolution_notes).
12. `document_imports` : Journal des opérations d'importation (id, document_id, source, import_status, gdrive_file_id, original_name).
13. `external_document_links` : Registre des liens externes vérifiés (id, document_id, url, is_verified, last_checked_at).
14. `google_drive_tokens` : Stockage chiffré des jetons OAuth administrateur (id, user_id, access_token, refresh_token, expiry_date).

### Triggers et Fonctions Automatiques :
- `update_updated_at_column()` : Met à jour automatiquement le champ `updated_at` sur `profiles`, `documents`, `announcements`.
- `handle_new_user()` : Déclenché sur `auth.users` lors de l'inscription pour insérer automatiquement un enregistrement correspondant dans `public.profiles` avec le rôle `student`.
- `increment_document_download_count()` : Déclenché lors de l'insertion dans `public.downloads` pour incrémenter de façon atomique `documents.download_count`.

---

## 3. Sécurité et Politiques RLS (Row Level Security)

La sécurité est appliquée au niveau du moteur de base de données PostgreSQL via les politiques RLS :

```sql
-- Exemple de politique pour les documents
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- 1. Les visiteurs et étudiants ne peuvent lire que les documents publiés et non supprimés
CREATE POLICY "Public Read Published Documents" ON documents
  FOR SELECT USING (status = 'published' AND is_deleted = false);

-- 2. Seul un utilisateur avec le rôle 'admin' dans public.profiles peut créer, modifier ou supprimer
CREATE POLICY "Admin Full Access Documents" ON documents
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 3. Les favoris sont strictement privés par étudiant
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Student Own Favorites" ON favorites
  FOR ALL USING (auth.uid() = user_id);
```

### Protection des Téléchargements :
1. Le fichier physique stocké dans Supabase Storage est configuré en mode **privé** (`public: false`).
2. Aucun lien direct vers le fichier de stockage n'est exposé dans le code HTML côté client.
3. Le téléchargement passe impérativement par la route serveur `GET /api/download/[id]` :
   - Vérification de la session active de l'étudiant via les cookies chiffrés.
   - Enregistrement immédiat dans `downloads`.
   - Génération d'une URL signée temporaire via `supabase.storage.createSignedUrl(path, 3600)`.
   - Redirection HTTP 302 vers l'URL signée ou renvoi du flux binaire.

---

## 4. Intégration Google Drive API

L'intégration est encapsulée dans `src/lib/gdrive.ts` et utilise les endpoints d'administration :
- `GET /api/admin/gdrive/auth` : Démarre le flux OAuth2 avec les scopes `https://www.googleapis.com/auth/drive.readonly`.
- `GET /api/admin/gdrive/callback` : Réception du code d'échange, obtention des jetons d'accès et de rafraîchissement, stockage dans la table `google_drive_tokens`.
- `GET /api/admin/gdrive/files` : Exploration récursive des dossiers et fichiers du Drive avec filtrage par type MIME.
- `POST /api/admin/gdrive/import` :
  - **Mode Copie** : Les fichiers Google Workspace (Docs, Sheets, Slides) sont exportés au format standardisé (PDF / PPTX / XLSX) via `drive.files.export`, puis téléversés sous forme de stream dans Supabase Storage (`documents/gdrive_imports/...`).
  - **Mode Externe** : Enregistrement de l'identifiant Drive et du lien de visualisation officiel avec vérification des permissions.

---

## 5. Endpoints de l'API RESTful

| Méthode | Route | Rôle / Accès | Description |
|---|---|---|---|
| `GET` | `/api/documents` | Public | Liste paginée avec filtres catégorie, programme, semestre, format et tri |
| `POST` | `/api/documents` | Admin | Création d'une nouvelle ressource documentaire avec métadonnées |
| `GET` | `/api/documents/[id]` | Public | Détails d'un document, métadonnées et ressources similaires |
| `PUT` | `/api/documents/[id]` | Admin | Mise à jour des métadonnées d'une ressource |
| `DELETE` | `/api/documents/[id]` | Admin | Suppression réversible (soft-delete) ou purge définitive |
| `GET` | `/api/download/[id]` | Authentifié | Validation des droits et fourniture de l'URL signée temporaire |
| `GET` | `/api/categories` | Public | Arborescence complète des catégories et compteurs réels de documents |
| `GET` | `/api/search` | Public | Moteur de recherche plein texte multi-facettes avec logs analytiques |
| `POST` | `/api/admin/upload` | Admin | Upload physique local multi-fichiers avec vérification de taille et MIME |
| `GET` | `/api/admin/stats` | Admin | Statistiques d'audience et de consultation pour le Dashboard |
| `GET` | `/api/admin/users` | Admin | Liste des comptes étudiants, pagination et gestion des statuts |
| `GET` | `/api/favorites` | Authentifié | Consultation des favoris de l'utilisateur connecté |
| `POST` | `/api/favorites` | Authentifié | Ajout d'une ressource dans sa bibliothèque personnelle |
| `DELETE` | `/api/favorites` | Authentifié | Retrait d'une ressource des favoris |
| `POST` | `/api/reports` | Public | Signalement d'un lien cassé ou document illisible |
| `GET` | `/api/announcements` | Public | Consultation des annonces actives de la plateforme |
| `GET` | `/api/tests` | Admin / Dev | Exécution automatisée des suites de tests de sécurité et fonctionnels |

---

## 6. Guide de Déploiement en Production

### Hébergement Recommandé :
- **Frontend / Backend** : Vercel ou serveur Node.js avec Docker.
- **Base de Données & Storage** : Supabase Cloud (Région Europe-West ou la plus proche de la Mauritanie).

### Déploiement sur Vercel :
1. Pousser le code source sur un dépôt GitHub / GitLab.
2. Importer le projet sur [Vercel](https://vercel.com).
3. Renseigner les variables d'environnement dans le panneau Vercel :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `NEXT_PUBLIC_APP_URL` (ex: `https://georecherche.mr`)
4. Lancer le build de production (`pnpm build`).

### Configuration du Domaine Institutionnel & HTTPS :
1. Configurer les enregistrements DNS pour pointer le nom de domaine officiel (ex: `georecherche.univ-nkc.mr` ou `georecherche.mr`) vers Vercel (CNAME ou A record).
2. Le certificat SSL/TLS est émis et renouvelé automatiquement par Let's Encrypt via Vercel.
