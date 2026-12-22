-- Durcissement des règles d'accès (RLS). Réexécutable sans risque : aucune donnée n'est modifiée.
-- À lancer dans l'éditeur SQL de Supabase. Mêmes définitions que dans supabase/schema.sql.

BEGIN;

-- Compte connecté et non suspendu
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_active = true
  );
$$;

-- Fichiers : brouillons et corbeille ne sont plus lisibles par les étudiants
-- Un étudiant ne peut lire que les fichiers des documents publiés et non supprimés.
-- file_url contient le chemin de l'objet, ou une URL Storage qui se termine par ce chemin.
CREATE OR REPLACE FUNCTION public.can_read_document_file(object_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin() OR (
    public.is_active_user() AND EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.status = 'published'
        AND d.is_deleted = false
        AND (
          ltrim(d.file_url, '/') = object_name
          OR right(split_part(d.file_url, '?', 1), length('/documents/' || object_name))
             = '/documents/' || object_name
        )
    )
  );
$$;

DROP POLICY IF EXISTS "Authenticated active users can read documents files" ON storage.objects;
DROP POLICY IF EXISTS "Active users can read published documents files" ON storage.objects;
CREATE POLICY "Active users can read published documents files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'documents' AND public.can_read_document_file(name));

-- Téléchargements et favoris : compte actif et document publié (déjà en place en ligne, absent de schema.sql)
DROP POLICY IF EXISTS "Authenticated users can record own download" ON public.downloads;
CREATE POLICY "Authenticated users can record own download" ON public.downloads
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND public.is_active_user()
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.documents d
        WHERE d.id = downloads.document_id AND d.status = 'published' AND d.is_deleted = false
      )
    )
  );

DROP POLICY IF EXISTS "Users can add favorites" ON public.favorites;
CREATE POLICY "Users can add favorites" ON public.favorites
  FOR INSERT WITH CHECK (
    auth.uid() = user_id
    AND public.is_active_user()
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.documents d
        WHERE d.id = favorites.document_id AND d.status = 'published' AND d.is_deleted = false
      )
    )
  );
DROP POLICY IF EXISTS "Users can delete their favorites" ON public.favorites;
CREATE POLICY "Users can delete their favorites" ON public.favorites
  FOR DELETE USING (auth.uid() = user_id AND public.is_active_user());

-- Le journal d'activité ne peut plus être falsifié par un étudiant
DROP POLICY IF EXISTS "Authenticated actors can insert own logs" ON public.activity_logs;
DROP POLICY IF EXISTS "Admins can insert own logs" ON public.activity_logs;
CREATE POLICY "Admins can insert own logs" ON public.activity_logs
  FOR INSERT WITH CHECK (public.is_admin() AND user_id = auth.uid());

-- Un signalement arrive toujours « en attente », sans champ de traitement prérempli
DROP POLICY IF EXISTS "Users can create reports" ON public.reports;
CREATE POLICY "Users can create reports" ON public.reports
  FOR INSERT WITH CHECK (
    (reporter_id IS NULL OR (auth.uid() = reporter_id AND public.is_active_user()))
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND resolution_note IS NULL
  );

-- Un commentaire doit être approuvé par un administrateur
ALTER TABLE public.comments ALTER COLUMN is_approved SET DEFAULT false;
DROP POLICY IF EXISTS "Authenticated users can comment" ON public.comments;
CREATE POLICY "Authenticated users can comment" ON public.comments
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND public.is_active_user() AND is_approved = false
  );

COMMIT;
