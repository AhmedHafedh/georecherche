# 📘 GUIDE D'UTILISATION – ESPACE ADMINISTRATEUR GEORECHERCHE
> **Guide pratique à l'attention des enseignants, chercheurs et gestionnaires universitaires de la plateforme GeoRecherche.**

L'Espace Administrateur de GeoRecherche est accessible depuis l'adresse :  
`/admin/dashboard` (ou via le menu utilisateur après connexion avec un compte ayant le rôle `admin`).

Ce guide détaille l'ensemble des opérations que vous pouvez réaliser sans aucune compétence en programmation.

---

## 1. Vue d'Ensemble & Tableau de Bord (`/admin/dashboard`)

Le tableau de bord vous offre une vision en temps réel de l'activité de la plateforme :
- **Indicateurs clés** : Nombre total d'étudiants inscrits, volume de documents hébergés, nombre de catégories actives, et total cumulé des téléchargements sécurisés.
- **Graphiques d'activité** :
  - *Courbe des téléchargements* : Évolution mensuelle de la consultation des ressources géoscientifiques par les étudiants.
  - *Répartition par filière* : Proportions des documents par filière (Licence L1-L3, Master M1-M2, École de terrain, Recherches, etc.).
- **Top 10 des ressources populaires** : Liste instantanée des polycopiés, thèses et cartes les plus demandés.
- **Derniers étudiants inscrits** : Consultation des nouveaux profils créés.
- **Journal d'activité récent** : Historique des 10 dernières actions réalisées sur la plateforme.

---

## 2. Gestion Centralisée des Ressources (`/admin/resources`)

Cette interface est votre centre de contrôle principal pour publier, modifier et classer les ressources.

### A. Recherche et Filtrage Rapide
- **Barre de recherche** : Saisissez un mot-clé (ex: *Géodynamique*, *Akjoujt*, *SNIM*, *Lithium*) pour filtrer instantanément le tableau.
- **Filtres combinables** : Filtrez par catégorie, par source (*Ordinateur*, *Google Drive*, *Lien externe*) ou par statut (*Publié*, *Brouillon*).
- **Pagination & Tri** : Naviguez de 10 en 10 documents ou triez par date d'ajout ou nombre de téléchargements.

### B. Actions Disponibles par Document
- **Édition Rapide** (Bouton Crayon) : Ouvre la modale d'édition instantanée (`QuickEditModal`) pour renommer le document, modifier sa description, réassigner sa filière ou son semestre, changer ses mots-clés ou basculer son statut en brouillon/publié sans recharger la page.
- **Publier / Dépublier** (Bouton Œil) : Rendre une ressource immédiatement visible aux étudiants ou la masquer temporairement.
- **Mettre à la corbeille** (Bouton Corbeille) : Déplace le document vers la corbeille (*suppression logique réversible*).

---

## 3. Double Mode d'Ajout des Ressources

Vous disposez de deux méthodes distinctes pour alimenter la plateforme en nouveaux cours, examens ou rapports géologiques :

---

### MÉTHODE 1 : AJOUT DEPUIS VOTRE ORDINATEUR
*(Bouton vert « Ajouter depuis mon ordinateur »)*

1. Cliquez sur le bouton ou ouvrez la modale d'importation locale.
2. **Glissez-déposez** un ou plusieurs fichiers directement dans la zone en pointillés, ou cliquez pour parcourir vos dossiers.
   - *Formats acceptés* : PDF, PowerPoint (.ppt, .pptx), Word (.doc, .docx), Excel (.xls, .xlsx), Images géologiques (.jpg, .png).
   - *Taille maximale* : 100 Mo par fichier.
3. Observez la barre de progression pour chaque fichier téléversé.
4. Renseignez les métadonnées pédagogiques pour vos fichiers :
   - **Titre du document** (ex: *Cours de Métallogénie L3*)
   - **Catégorie & Filière** (ex: *Géosciences S5*)
   - **Semestre & Module** (ex: *Semestre 5 – Module Ressources Minérales*)
   - **Auteur ou Enseignant** (ex: *Dr. Ahmed Hamoud*)
   - **Mots-clés** séparés par des virgules (ex: *Mauritanie, minerai, fer*)
5. Cliquez sur **« Enregistrer et Publier »**.

---

### MÉTHODE 2 : IMPORTATION DEPUIS GOOGLE DRIVE
*(Bouton bleu « Importer depuis Google Drive »)*

Cette intégration officielle exploite l'API Google Drive pour récupérer des documents stockés sur votre compte institutionnel :

1. Cliquez sur **« Importer depuis Google Drive »**.
2. **Connexion & Autorisation** : Cliquez sur « Connecter mon Google Drive » pour autoriser la lecture sécurisée de vos fichiers.
3. **Explorateur de fichiers** :
   - Parcourez vos dossiers Drive directement dans la fenêtre.
   - Utilisez la barre de recherche Drive pour trouver rapidement un fichier.
   - Filtrez par format (PDF, Présentations, Documents).
4. **Sélection multiple** : Cochez la case à côté de chaque document à importer.
5. **Choix du mode de gestion** :
   - **Option 1 (Recommandée - Copie physique)** : Le fichier est téléchargé depuis Google Drive et copié de façon permanente dans le stockage sécurisé de GeoRecherche. Les documents Google Docs et Google Slides sont automatiquement convertis en PDF et PPTX. Vos étudiants y ont accès même si vous déplacez ou supprimez le fichier de votre Drive personnel.
   - **Option 2 (Référence externe vérifiée)** : GeoRecherche enregistre le lien officiel Drive sans copier le fichier. Idéal pour les fichiers extrêmement volumineux (> 100 Mo).
6. Cliquez sur **« Importer les fichiers sélectionnés »**.

---

## 4. Gestion de la Corbeille & Restauration (`/admin/trash`)

GeoRecherche intègre une protection stricte contre les suppressions accidentelles :
- **Suppression logique (Soft-Delete)** : Lorsqu'un document est supprimé depuis la liste des ressources, il n'est pas effacé du disque. Il est déplacé dans la **Corbeille**.
- **Restauration en un clic** : Cliquez sur le bouton vert **« Restaurer »** à côté d'un document pour qu'il réapparaisse immédiatement dans le catalogue public et la gestion des ressources.
- **Suppression Définitive** : Pour libérer de l'espace disque, vous pouvez soit supprimer définitivement un fichier unitaire (avec modale de confirmation), soit cliquer sur **« Vider la corbeille »**.

---

## 5. Gestion des Catégories & Formations (`/admin/categories`)

Vous pouvez restructurer l'offre pédagogique sans toucher au code :
- **Arborescence des catégories** : Visualisez les 13 grandes rubriques (Livres, Formations BG, Géologie, Géosciences, GéoMine, Masters, Cartes, PPT, Recherches, École de terrain, GeoFormation).
- **Ajout d'une catégorie** : Cliquez sur « Nouvelle Catégorie », saisissez le nom en Français, le nom en Arabe, le slug URL et sélectionnez une icône géologique.
- **Protection d'intégrité** : Le système vous empêche de supprimer par erreur une catégorie si elle contient encore des documents actifs. Vous devez d'abord déplacer ou archiver ces ressources.

---

## 6. Gestion des Étudiants (`/admin/users`)

- **Liste des comptes** : Consultez la liste des étudiants inscrits avec leur nom, email, université de rattachement, statut actif et nombre de ressources téléchargées.
- **Suspension d'un compte** : En cas de comportement inapproprié, vous pouvez suspendre temporairement un compte en un clic.
- **Gestion des rôles** : La promotion au rôle d'administrateur est strictement protégée et réservée aux personnes autorisées.

---

## 7. Traitement des Signalements Étudiants

Les étudiants peuvent signaler un problème depuis la fiche d'un document (ex: *lien cassé*, *fichier scanné illisible*, *erreur de classement*).
- Vous recevez le signalement avec la raison et les commentaires de l'étudiant.
- Vous pouvez inspecter le document incriminé, remplacer le fichier si nécessaire, et marquer le signalement comme **« Résolu »**.

---

## 8. Diffusion des Annonces & Actualités (`/admin/announcements`)

Communiquez facilement avec l'ensemble des étudiants de la Faculté :
- Rédigez une annonce bilingue (Français et Arabe).
- Choisissez le niveau d'importance : *Information générale*, *Succès*, *Avertissement*, ou *Urgent* (ex: *Report de l'examen de Pétrographie S3*).
- Publiez immédiatement ou enregistrez comme brouillon. L'annonce s'affiche directement sur la page d'accueil de la plateforme.

---

## 9. Journal d'Audit & Sécurité (`/admin/logs`)

Toutes les actions sensibles (connexion d'un administrateur, ajout de ressources, suppression de fichier, importation Google Drive, modification de statut) sont automatiquement enregistrées avec la date, l'utilisateur, l'adresse IP et les détails de l'opération. Vous pouvez exporter ces journaux au format CSV pour archivage.
