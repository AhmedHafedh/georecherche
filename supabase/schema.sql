-- ============================================================
-- GeoRecherche - Schéma Supabase complet (18 tables + RLS)
-- Plateforme universitaire mauritanienne de géosciences
-- ============================================================

-- Extensions nécessaires
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. PROFILES (Utilisateurs & Métadonnées)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  university TEXT DEFAULT 'Université de Nouakchott Al Aasriya',
  field_of_study TEXT, -- Géologie, Géosciences, GéoMine, etc.
  year_of_study INTEGER CHECK (year_of_study BETWEEN 1 AND 7),
  preferred_locale TEXT NOT NULL DEFAULT 'fr' CHECK (preferred_locale IN ('fr', 'ar')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Index
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- ============================================================
-- 2. CATEGORIES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT NOT NULL UNIQUE,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description_fr TEXT,
  description_ar TEXT,
  icon TEXT,
  color TEXT,
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON public.categories(parent_id);

-- ============================================================
-- 3. PROGRAMS (Filières / Formations)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.programs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT NOT NULL UNIQUE,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description_fr TEXT,
  description_ar TEXT,
  duration_years INTEGER NOT NULL DEFAULT 3,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================
-- 4. SEMESTRES (S1 à S6 / M1, M2)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.semesters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  program_id UUID NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  number INTEGER NOT NULL CHECK (number BETWEEN 1 AND 10),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(program_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_semesters_program ON public.semesters(program_id);

-- ============================================================
-- 5. MODULES (Matières académiques)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.modules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  code TEXT,
  credits INTEGER DEFAULT 6,
  description_fr TEXT,
  description_ar TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(semester_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_modules_semester ON public.modules(semester_id);

-- ============================================================
-- 6. DOCUMENTS (Ressources scientifiques et pédagogiques)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  title_ar TEXT,
  description TEXT,
  description_ar TEXT,
  slug TEXT NOT NULL UNIQUE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  module_id UUID REFERENCES public.modules(id) ON DELETE SET NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  source TEXT NOT NULL DEFAULT 'local' CHECK (source IN ('local', 'gdrive', 'external')),
  file_url TEXT,
  file_name TEXT,
  file_size BIGINT,
  file_type TEXT,
  gdrive_id TEXT,
  gdrive_view_url TEXT,
  gdrive_download_url TEXT,
  external_url TEXT,
  thumbnail_url TEXT,
  tags TEXT[] DEFAULT '{}',
  language TEXT NOT NULL DEFAULT 'fr' CHECK (language IN ('fr', 'ar', 'mixed')),
  year INTEGER,
  page_count INTEGER,
  download_count INTEGER NOT NULL DEFAULT 0,
  view_count INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_free BOOLEAN NOT NULL DEFAULT true,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_documents_category ON public.documents(category_id);
CREATE INDEX IF NOT EXISTS idx_documents_module ON public.documents(module_id);
CREATE INDEX IF NOT EXISTS idx_documents_status ON public.documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_is_deleted ON public.documents(is_deleted);
CREATE INDEX IF NOT EXISTS idx_documents_tags ON public.documents USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_documents_download_count ON public.documents(download_count DESC);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON public.documents(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_view_count ON public.documents(view_count DESC);
CREATE INDEX IF NOT EXISTS idx_documents_published_category_created
  ON public.documents(category_id, created_at DESC)
  WHERE is_deleted = false AND status = 'published';
CREATE INDEX IF NOT EXISTS idx_documents_gdrive_id
  ON public.documents(gdrive_id)
  WHERE gdrive_id IS NOT NULL;

-- ============================================================
-- 7. DOWNLOADS (Historique des téléchargements)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.downloads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ip_address TEXT,
  user_agent TEXT,
  downloaded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_downloads_document ON public.downloads(document_id);
CREATE INDEX IF NOT EXISTS idx_downloads_user ON public.downloads(user_id);
CREATE INDEX IF NOT EXISTS idx_downloads_date ON public.downloads(downloaded_at DESC);

-- ============================================================
-- 8. FAVORITES (Favoris utilisateurs)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(user_id, document_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user ON public.favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_document ON public.favorites(document_id);

-- ============================================================
-- 9. ANNOUNCEMENTS (Annonces et bandeaux d'information)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title_fr TEXT NOT NULL,
  title_ar TEXT,
  content_fr TEXT NOT NULL,
  content_ar TEXT,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'warning', 'success', 'error')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_announcements_active_window
  ON public.announcements(is_active, starts_at, ends_at);

-- ============================================================
-- 10. ACTIVITY_LOGS (Audit & traçabilité)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL, -- 'login', 'upload_doc', 'delete_doc', 'update_role', etc.
  resource_type TEXT,
  resource_id TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_logs_user ON public.activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_logs_action ON public.activity_logs(action);
CREATE INDEX IF NOT EXISTS idx_logs_created_at ON public.activity_logs(created_at DESC);

-- ============================================================
-- 11. REPORTS (Signalements de documents)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  resolution_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_document ON public.reports(document_id);

-- ============================================================
-- 12. TAGS (Mots-clés géologiques et académiques)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.tags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  usage_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================
-- 13. COMMENTS & RATINGS (Évaluations et avis étudiants)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  content TEXT,
  is_approved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_comments_document ON public.comments(document_id);

-- ============================================================
-- 14. GOOGLE_DRIVE_TOKENS (OAuth Google Drive)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.google_drive_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  token_type TEXT DEFAULT 'Bearer',
  expires_at TIMESTAMPTZ NOT NULL,
  scope TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================
-- 15. SITE_SETTINGS (Configuration globale de la plateforme)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ============================================================
-- 16. DOCUMENT_VERSIONS (Historique des versions de fichiers)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.document_versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  file_url TEXT NOT NULL,
  file_name TEXT,
  file_size BIGINT,
  change_notes TEXT,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE(document_id, version_number)
);

-- ============================================================
-- 17. SEARCH_QUERIES (Statistiques de recherche)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.search_queries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'fr',
  results_count INTEGER NOT NULL DEFAULT 0,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_search_query ON public.search_queries(query);
CREATE INDEX IF NOT EXISTS idx_search_created_at ON public.search_queries(created_at DESC);

-- ============================================================
-- 18. NOTIFICATIONS (Notifications utilisateurs)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  title_ar TEXT,
  message TEXT NOT NULL,
  message_ar TEXT,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read);

-- ============================================================
-- TRIGGERS : Auto update updated_at & Sécurité
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS on_profiles_updated ON public.profiles;
CREATE TRIGGER on_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS on_categories_updated ON public.categories;
CREATE TRIGGER on_categories_updated BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS on_programs_updated ON public.programs;
CREATE TRIGGER on_programs_updated BEFORE UPDATE ON public.programs FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS on_semesters_updated ON public.semesters;
CREATE TRIGGER on_semesters_updated BEFORE UPDATE ON public.semesters FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS on_modules_updated ON public.modules;
CREATE TRIGGER on_modules_updated BEFORE UPDATE ON public.modules FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS on_documents_updated ON public.documents;
CREATE TRIGGER on_documents_updated BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS on_announcements_updated ON public.announcements;
CREATE TRIGGER on_announcements_updated BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS on_reports_updated ON public.reports;
CREATE TRIGGER on_reports_updated BEFORE UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS on_comments_updated ON public.comments;
CREATE TRIGGER on_comments_updated BEFORE UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS on_site_settings_updated ON public.site_settings;
CREATE TRIGGER on_site_settings_updated BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
DROP TRIGGER IF EXISTS on_google_drive_tokens_updated ON public.google_drive_tokens;
CREATE TRIGGER on_google_drive_tokens_updated BEFORE UPDATE ON public.google_drive_tokens FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Helper function: Is Admin? (définie avant les triggers de sécurité qui l'utilisent)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Helper function: compte connecté et non suspendu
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

-- Trigger anti-escalade de privilèges sur profiles
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER AS $$
BEGIN
  -- Autorise les appels service_role / migrations (auth.uid() IS NULL) et les admins actifs
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.is_active IS DISTINCT FROM OLD.is_active
       OR NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Forbidden: only administrators can modify role, is_active, or email';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_profiles_guard_escalation ON public.profiles;
CREATE TRIGGER on_profiles_guard_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- Trigger anti-auto-approbation sur comments
CREATE OR REPLACE FUNCTION public.prevent_comment_self_approval()
RETURNS TRIGGER AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.is_approved IS DISTINCT FROM OLD.is_approved THEN
      RAISE EXCEPTION 'Forbidden: only administrators can modify comment approval status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_comments_guard_approval ON public.comments;
CREATE TRIGGER on_comments_guard_approval
  BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_comment_self_approval();

-- Trigger pour incrémenter download_count sur documents (SECURITY DEFINER pour bypass RLS UPDATE)
CREATE OR REPLACE FUNCTION public.handle_increment_download()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.documents
  SET download_count = download_count + 1
  WHERE id = NEW.document_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_download_added ON public.downloads;
CREATE TRIGGER on_download_added AFTER INSERT ON public.downloads FOR EACH ROW EXECUTE FUNCTION public.handle_increment_download();

-- RPC atomique pour incrémenter view_count sans exposer UPDATE sur documents
CREATE OR REPLACE FUNCTION public.increment_document_views(doc_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.documents
  SET view_count = view_count + 1
  WHERE id = doc_id
    AND is_deleted = false
    AND status = 'published';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.increment_document_views(UUID) TO anon, authenticated;

-- RPC lecture seule pour les statistiques agrégées publiques (aucune PII exposée)
CREATE OR REPLACE FUNCTION public.get_public_platform_stats()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'total_documents', (SELECT count(*) FROM public.documents WHERE status = 'published' AND is_deleted = false),
    'total_categories', (SELECT count(*) FROM public.categories WHERE is_active = true AND parent_id IS NULL),
    'total_all_categories', (SELECT count(*) FROM public.categories WHERE is_active = true),
    'total_programs', (SELECT count(*) FROM public.programs WHERE is_active = true),
    'total_users', (SELECT count(*) FROM public.profiles WHERE is_active = true),
    'total_students', (SELECT count(*) FROM public.profiles WHERE role = 'student' AND is_active = true),
    'total_downloads', (SELECT count(*) FROM public.downloads),
    'total_views', (SELECT coalesce(sum(view_count), 0) FROM public.documents WHERE status = 'published' AND is_deleted = false),
    'total_searches', (SELECT count(*) FROM public.search_queries)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_public_platform_stats() TO anon, authenticated;

-- Trigger pour créer automatiquement un profile à l'inscription
-- SÉCURITÉ : le rôle est TOUJOURS forcé à 'student' (ignore raw_user_meta_data->>'role')
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, role, preferred_locale)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url',
    'student',
    CASE
      WHEN NEW.raw_user_meta_data->>'preferred_locale' IN ('fr', 'ar')
        THEN NEW.raw_user_meta_data->>'preferred_locale'
      ELSE 'fr'
    END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================

-- Activer RLS sur toutes les tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.google_drive_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 1. Profiles (lecture restreinte à soi-même ou admin ; mise à jour protégée par WITH CHECK + trigger)
DROP POLICY IF EXISTS "Public profiles are readable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users and admins can view profiles" ON public.profiles;
CREATE POLICY "Users and admins can view profiles" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
    AND is_active = (SELECT p.is_active FROM public.profiles p WHERE p.id = auth.uid())
    AND email = (SELECT p.email FROM public.profiles p WHERE p.id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins have full control over profiles" ON public.profiles;
CREATE POLICY "Admins have full control over profiles" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 2. Categories, Programs, Semesters, Modules
DROP POLICY IF EXISTS "Categories readable by all" ON public.categories;
CREATE POLICY "Categories readable by all" ON public.categories FOR SELECT USING (true);
DROP POLICY IF EXISTS "Categories managed by admins" ON public.categories;
CREATE POLICY "Categories managed by admins" ON public.categories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Programs readable by all" ON public.programs;
CREATE POLICY "Programs readable by all" ON public.programs FOR SELECT USING (true);
DROP POLICY IF EXISTS "Programs managed by admins" ON public.programs;
CREATE POLICY "Programs managed by admins" ON public.programs FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Semesters readable by all" ON public.semesters;
CREATE POLICY "Semesters readable by all" ON public.semesters FOR SELECT USING (true);
DROP POLICY IF EXISTS "Semesters managed by admins" ON public.semesters;
CREATE POLICY "Semesters managed by admins" ON public.semesters FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Modules readable by all" ON public.modules;
CREATE POLICY "Modules readable by all" ON public.modules FOR SELECT USING (true);
DROP POLICY IF EXISTS "Modules managed by admins" ON public.modules;
CREATE POLICY "Modules managed by admins" ON public.modules FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 3. Documents
DROP POLICY IF EXISTS "Published non-deleted documents readable by all" ON public.documents;
CREATE POLICY "Published non-deleted documents readable by all" ON public.documents
  FOR SELECT USING ((status = 'published' AND is_deleted = false) OR public.is_admin() OR auth.uid() = author_id);
DROP POLICY IF EXISTS "Admins can insert documents" ON public.documents;
CREATE POLICY "Admins can insert documents" ON public.documents FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can update documents" ON public.documents;
CREATE POLICY "Admins can update documents" ON public.documents FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "Admins can delete documents" ON public.documents;
CREATE POLICY "Admins can delete documents" ON public.documents FOR DELETE USING (public.is_admin());

-- 4. Downloads (uniquement utilisateurs authentifiés pour leur propre user_id)
DROP POLICY IF EXISTS "Downloads readable by admins and own user" ON public.downloads;
CREATE POLICY "Downloads readable by admins and own user" ON public.downloads
  FOR SELECT USING (public.is_admin() OR auth.uid() = user_id);
DROP POLICY IF EXISTS "Anyone can record download" ON public.downloads;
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

-- 5. Favorites
DROP POLICY IF EXISTS "Users can view their favorites" ON public.favorites;
CREATE POLICY "Users can view their favorites" ON public.favorites FOR SELECT USING (auth.uid() = user_id);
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

-- 6. Announcements
DROP POLICY IF EXISTS "Active announcements readable by all" ON public.announcements;
CREATE POLICY "Active announcements readable by all" ON public.announcements FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "Admins manage announcements" ON public.announcements;
CREATE POLICY "Admins manage announcements" ON public.announcements FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 7. Activity Logs (INSERT réservé aux admins, sous leur propre identité ; le formulaire de contact passe par submit_contact_message)
DROP POLICY IF EXISTS "Admins can view logs" ON public.activity_logs;
CREATE POLICY "Admins can view logs" ON public.activity_logs FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "Insert logs" ON public.activity_logs;
DROP POLICY IF EXISTS "Authenticated actors can insert own logs" ON public.activity_logs;
DROP POLICY IF EXISTS "Admins can insert own logs" ON public.activity_logs;
CREATE POLICY "Admins can insert own logs" ON public.activity_logs
  FOR INSERT WITH CHECK (public.is_admin() AND user_id = auth.uid());

-- 8. Reports
DROP POLICY IF EXISTS "Admins view reports" ON public.reports;
CREATE POLICY "Admins view reports" ON public.reports FOR SELECT USING (public.is_admin() OR auth.uid() = reporter_id);
DROP POLICY IF EXISTS "Users can create reports" ON public.reports;
CREATE POLICY "Users can create reports" ON public.reports
  FOR INSERT WITH CHECK (
    (reporter_id IS NULL OR (auth.uid() = reporter_id AND public.is_active_user()))
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND resolution_note IS NULL
  );
DROP POLICY IF EXISTS "Admins can update reports" ON public.reports;
CREATE POLICY "Admins can update reports" ON public.reports FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 9. Tags
DROP POLICY IF EXISTS "Tags readable by all" ON public.tags;
CREATE POLICY "Tags readable by all" ON public.tags FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage tags" ON public.tags;
CREATE POLICY "Admins manage tags" ON public.tags FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 10. Comments (empêche l'auto-approbation côté RLS + trigger)
DROP POLICY IF EXISTS "Approved comments readable by all" ON public.comments;
CREATE POLICY "Approved comments readable by all" ON public.comments
  FOR SELECT USING (is_approved = true OR public.is_admin() OR auth.uid() = user_id);
DROP POLICY IF EXISTS "Authenticated users can comment" ON public.comments;
CREATE POLICY "Authenticated users can comment" ON public.comments
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND public.is_active_user() AND is_approved = false
  );
DROP POLICY IF EXISTS "Users can edit own comment" ON public.comments;
CREATE POLICY "Users can edit own comment" ON public.comments
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND is_approved = (SELECT c.is_approved FROM public.comments c WHERE c.id = comments.id)
  );
DROP POLICY IF EXISTS "Admins manage comments" ON public.comments;
CREATE POLICY "Admins manage comments" ON public.comments FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 11. Google Drive Tokens (réservé aux administrateurs actifs)
DROP POLICY IF EXISTS "Users manage own drive tokens" ON public.google_drive_tokens;
DROP POLICY IF EXISTS "Admins manage own drive tokens" ON public.google_drive_tokens;
CREATE POLICY "Admins manage own drive tokens" ON public.google_drive_tokens
  FOR ALL
  USING (public.is_admin() AND auth.uid() = user_id)
  WITH CHECK (public.is_admin() AND auth.uid() = user_id);

-- 12. Site Settings
DROP POLICY IF EXISTS "Settings readable by all" ON public.site_settings;
CREATE POLICY "Settings readable by all" ON public.site_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins manage settings" ON public.site_settings;
CREATE POLICY "Admins manage settings" ON public.site_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 13. Document Versions (lecture liée à un document publié et non supprimé, ou admin)
DROP POLICY IF EXISTS "Versions readable by all" ON public.document_versions;
DROP POLICY IF EXISTS "Versions readable for published documents" ON public.document_versions;
CREATE POLICY "Versions readable for published documents" ON public.document_versions
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = document_versions.document_id
        AND d.status = 'published'
        AND d.is_deleted = false
    )
  );
DROP POLICY IF EXISTS "Admins manage versions" ON public.document_versions;
CREATE POLICY "Admins manage versions" ON public.document_versions FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 14. Search Queries
DROP POLICY IF EXISTS "Admins view search queries" ON public.search_queries;
CREATE POLICY "Admins view search queries" ON public.search_queries FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "Anyone record search" ON public.search_queries;
CREATE POLICY "Anyone record search" ON public.search_queries
  FOR INSERT WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

-- 15. Notifications (SELECT/UPDATE pour le propriétaire + ALL pour les admins)
DROP POLICY IF EXISTS "Users view own notifications" ON public.notifications;
CREATE POLICY "Users view own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins manage notifications" ON public.notifications;
CREATE POLICY "Admins manage notifications" ON public.notifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================
-- 19. DOCUMENT_IMPORTS (Historique des imports Drive/Fichiers)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.document_imports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  source TEXT NOT NULL DEFAULT 'gdrive',
  import_status TEXT NOT NULL DEFAULT 'completed' CHECK (import_status IN ('pending', 'processing', 'completed', 'failed')),
  gdrive_file_id TEXT,
  original_name TEXT,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_doc_imports_status ON public.document_imports(import_status);
CREATE INDEX IF NOT EXISTS idx_doc_imports_gdrive_id ON public.document_imports(gdrive_file_id);

-- ============================================================
-- 20. EXTERNAL_DOCUMENT_LINKS (Liens externes vérifiés)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.external_document_links (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT true,
  last_checked TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_ext_links_doc ON public.external_document_links(document_id);

ALTER TABLE public.document_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.external_document_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage document imports" ON public.document_imports;
CREATE POLICY "Admins manage document imports" ON public.document_imports FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "External links readable by all" ON public.external_document_links;
DROP POLICY IF EXISTS "External links readable for published documents" ON public.external_document_links;
CREATE POLICY "External links readable for published documents" ON public.external_document_links
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = external_document_links.document_id
        AND d.status = 'published'
        AND d.is_deleted = false
    )
  );

DROP POLICY IF EXISTS "Admins manage external links" ON public.external_document_links;
CREATE POLICY "Admins manage external links" ON public.external_document_links FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ============================================================
-- SEED DATA : Catégories et Programmes initiaux (UUIDs hex valides alignés avec seed.sql)
-- ============================================================

-- Catégories principales
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, sort_order, is_active)
VALUES
  ('319efc63-0cbb-589c-93d5-238a91db4435', 'livres', 'Livres & Ouvrages', 'الكتب والمراجع', 'Manuels et ouvrages de référence en géologie et sciences de la Terre', 'كتب ومراجع في علوم الأرض والجيولوجيا', 'BookOpen', 1, true),
  ('eaf6c310-eae8-5b4b-bd7b-cc08ba82470f', 'manara-al-muqawama', 'منارة المقاومة', 'منارة المقاومة', 'Archives historiques et scientifiques de la résistance', 'أرشيف منارة المقاومة التاريخي والعلمي', 'Landmark', 2, true),
  ('a58ddeb3-bc02-5782-afa5-e0da3863b349', 'bg-s1-s2', 'Biologie - Géologie (S1-S2)', 'البيولوجيا والجيولوجيا (S1-S2)', 'Tronc commun première année de Licence', 'الجذع المشترك للسنة الأولى ليسانس', 'GraduationCap', 3, true),
  ('e04982b2-9169-5041-8353-0991d4cb682c', 'geologie-s3-s4', 'Géologie (S3-S4)', 'الجيولوجيا (S3-S4)', 'Deuxième année Licence Géologie générale', 'السنة الثانية ليسانس جيولوجيا عامة', 'Layers', 4, true),
  ('3fac72dc-40a9-5d41-b1d7-ff4091769346', 'geosciences-s5-s6', 'Géosciences (S5-S6)', 'علوم الأرض (S5-S6)', 'Troisième année Licence Géosciences fondamentales', 'السنة الثالثة ليسانس علوم الأرض', 'Globe', 5, true),
  ('cf824036-a978-516d-9493-f8173d49cb3c', 'geomine', 'GéoMine (S5-S6)', 'جيولوجيا المناجم (S5-S6)', 'Licence professionnelle Géologie Minière et Ressources', 'ليسانس مهنية في الجيولوجيا المنجمية', 'Pickaxe', 6, true),
  ('e5631133-37f3-5c3f-b69e-7a9d0ff3fd65', 'master1', 'Master 1', 'ماستر 1', 'Ressources et cours de première année de Master', 'دروس ومراجع السنة الأولى ماستر', 'Award', 7, true),
  ('c4ba3f09-0c19-55fb-91db-7830cfa0d25f', 'master2', 'Master 2', 'ماستر 2', 'Deuxième année de Master et recherche spécialisée', 'السنة الثانية ماستر والبحوث المتخصصة', 'Award', 8, true),
  ('fd39b423-66ff-5aa2-90de-8582f2ee99ed', 'cartes', 'Cartes Géologiques', 'الخرائط الجيولوجية', 'Cartographie, coupes structurales et cartes thématiques de Mauritanie', 'خرائط ومقاطع جيولوجية لموريتانيا', 'Map', 9, true),
  ('17426dda-c2f1-51bd-9fc1-1d9cbfd79714', 'fichiers-ppt', 'Présentations PPT', 'عروض باوربوينت', 'Diaporamas de cours et conférences géoscientifiques', 'عروض تقديمية للمحاضرات والندوات', 'Presentation', 10, true),
  ('83ef22e2-5ffc-5e73-8518-20a8cded9b28', 'recherches', 'Recherches & Thèses', 'البحوث والأطروحات', 'Mémoires, thèses de doctorat et publications scientifiques', 'مذكرات التخرج وأطروحات الدكتوراه', 'FileText', 11, true),
  ('3fa3240b-eb09-5898-9c6b-09d5587ce682', 'ecole-terrain', 'École du Terrain', 'المدرسة الحقلية', 'Rapports d''excursions géologiques et stages de terrain', 'تقارير الرحلات الحقلية والتدريب الميداني', 'Compass', 12, true),
  ('adbd1d2d-caec-52a8-814d-d204f6967425', 'geoformation', 'GeoFormation', 'التكوين الجغرافي', 'Formations pratiques aux logiciels SIG et télédétection', 'تدريب عملي على برمجيات نظم المعلومات الجغرافية', 'MonitorPlay', 13, true)
ON CONFLICT (slug) DO NOTHING;

-- Sous-catégories GeoFormation
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, parent_id, sort_order, is_active)
VALUES
  ('c1000000-0000-0000-0000-000000000014', 'geoformation-qgis', 'QGIS', 'برنامج QGIS', 'Tutoriels et projets pratiques QGIS Open-Source', 'دروس ومشاريع عملية في QGIS', 'MapPin', 'adbd1d2d-caec-52a8-814d-d204f6967425', 1, true),
  ('c1000000-0000-0000-0000-000000000015', 'geoformation-arcgis', 'ArcGIS', 'برنامج ArcGIS', 'Cours et analyses spatiales ArcGIS ESRI', 'دورات تدريبية وتحليلات مكانية ArcGIS', 'Layers', 'adbd1d2d-caec-52a8-814d-d204f6967425', 2, true),
  ('c1000000-0000-0000-0000-000000000016', 'geoformation-envi', 'ENVI', 'برنامج ENVI', 'Traitement d''images satellitaires et télédétection spectrale', 'معالجة الصور الفضائية والاستشعار عن بعد', 'Cpu', 'adbd1d2d-caec-52a8-814d-d204f6967425', 3, true)
ON CONFLICT (slug) DO NOTHING;

-- Programmes académiques (UUIDs hexadécimaux valides alignés avec seed.sql)
INSERT INTO public.programs (id, slug, name_fr, name_ar, description_fr, description_ar, duration_years, is_active)
VALUES
  ('3b53d05c-2b04-52f1-a610-8b6dc51dde4d', 'licence-bg', 'Licence Biologie-Géologie (L1)', 'ليسانس البيولوجيا والجيولوجيا', 'Première année tronc commun L1', 'السنة الأولى جذع مشترك', 1, true),
  ('eeb11bce-0dd6-56d7-b811-9741a5d1f5f4', 'licence-geologie', 'Licence Géologie (L2)', 'ليسانس الجيولوجيا', 'Deuxième année de formation géologique L2', 'السنة الثانية جيولوجيا', 2, true),
  ('a757e710-476b-56c1-ab26-8c6ff93b879b', 'licence-geosciences', 'Licence Géosciences (L3)', 'ليسانس علوم الأرض', 'Troisième année spécialisation Géosciences L3', 'السنة الثالثة علوم الأرض', 3, true),
  ('a0ff764d-9289-5509-9446-a79bd7f911af', 'licence-geomine', 'Licence Pro GéoMine (L3)', 'ليسانس مهنية في الجيولوجيا المنجمية', 'Troisième année spécialité mines et métallogénie L3', 'السنة الثالثة مناجم وميتالوجينيا', 3, true),
  ('fc7d97f3-dd08-5438-98e5-2451f71a77f3', 'master-geosciences', 'Master Géosciences & Ressources Minérales', 'ماستر علوم الأرض والموارد المعدنية', 'Cycle Master M1 & M2 recherche et géosciences appliquées', 'ماستر علوم الأرض والبحوث المتخصصة', 2, true)
ON CONFLICT (slug) DO NOTHING;

-- Semestres pour chaque programme (UUIDs hexadécimaux valides alignés avec seed.sql)
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES
  -- BG
  ('5605928e-bdd6-5fab-b376-a22fac3870e4', '3b53d05c-2b04-52f1-a610-8b6dc51dde4d', 's1', 'Semestre 1', 'الفصل 1', 1, true),
  ('6525ad8f-60f2-5a5a-87de-6ab361c74b3f', '3b53d05c-2b04-52f1-a610-8b6dc51dde4d', 's2', 'Semestre 2', 'الفصل 2', 2, true),
  -- Géologie
  ('1270479a-dcb1-5411-a0e7-f6e861b20354', 'eeb11bce-0dd6-56d7-b811-9741a5d1f5f4', 's3', 'Semestre 3', 'الفصل 3', 3, true),
  ('1ab356f1-2dc9-52de-a150-f113c03c4225', 'eeb11bce-0dd6-56d7-b811-9741a5d1f5f4', 's4', 'Semestre 4', 'الفصل 4', 4, true),
  -- Géosciences
  ('d635c01e-83c5-5467-b948-2945fe2ecd4f', 'a757e710-476b-56c1-ab26-8c6ff93b879b', 's5-geosciences', 'Semestre 5 (Géosciences)', 'الفصل 5 - علوم الأرض', 5, true),
  ('a5dac1f1-1138-5b5e-97dc-281a1ba591ff', 'a757e710-476b-56c1-ab26-8c6ff93b879b', 's6-geosciences', 'Semestre 6 (Géosciences)', 'الفصل 6 - علوم الأرض', 6, true),
  -- GéoMine
  ('6642057b-b683-5729-a5e7-3da212370039', 'a0ff764d-9289-5509-9446-a79bd7f911af', 's5-geomin', 'GéoMine Semestre 5', 'جيولوجيا المناجم الفصل 5', 5, true),
  ('6f38bdf2-b81b-5883-a12d-6d17c3cc5ca4', 'a0ff764d-9289-5509-9446-a79bd7f911af', 's6-geomine', 'GéoMine Semestre 6', 'جيولوجيا المناجم الفصل 6', 6, true),
  -- Master 1 & 2
  ('8c2d5312-7fe0-55ab-b11d-fc770a3df42f', 'fc7d97f3-dd08-5438-98e5-2451f71a77f3', 'm1-s1', 'Master 1 Semestre 1', 'ماستر 1 الفصل 1', 1, true),
  ('ecb44d90-0c7c-5ddf-8f3c-33158e824bb0', 'fc7d97f3-dd08-5438-98e5-2451f71a77f3', 'm1-s2', 'Master 1 Semestre 2', 'ماستر 1 الفصل 2', 2, true),
  ('8ee7d7ae-d394-5afe-8e88-c42c9863d19a', 'fc7d97f3-dd08-5438-98e5-2451f71a77f3', 'm2-s1', 'Master 2 Semestre 1', 'ماستر 2 الفصل 1', 3, true),
  ('24ee8de2-7d79-5a83-ac93-18e0734560f6', 'fc7d97f3-dd08-5438-98e5-2451f71a77f3', 'm2-s2', 'Master 2 Semestre 2', 'ماستر 2 الفصل 2', 4, true)
ON CONFLICT (program_id, slug) DO NOTHING;


-- ============================================================
-- 21. SUPABASE STORAGE BUCKET & RLS POLICIES (documents)
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false,
  52428800,
  ARRAY[
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/zip',
    'application/x-zip-compressed'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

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

DROP POLICY IF EXISTS "Admins can upload documents files" ON storage.objects;
CREATE POLICY "Admins can upload documents files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'documents'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can update documents files" ON storage.objects;
CREATE POLICY "Admins can update documents files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'documents'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can delete documents files" ON storage.objects;
CREATE POLICY "Admins can delete documents files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND public.is_admin()
  );

-- Safe RPC for persisting contact messages into activity_logs even without service_role key
CREATE OR REPLACE FUNCTION public.submit_contact_message(
  p_name TEXT,
  p_email TEXT,
  p_subject TEXT,
  p_message TEXT,
  p_ip TEXT DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
BEGIN
  IF p_name IS NULL OR char_length(trim(p_name)) < 2 OR char_length(p_name) > 120 THEN
    RAISE EXCEPTION 'Invalid contact name';
  END IF;
  IF p_email IS NULL OR char_length(trim(p_email)) < 5 OR char_length(p_email) > 254 THEN
    RAISE EXCEPTION 'Invalid contact email';
  END IF;
  IF p_subject IS NULL OR char_length(trim(p_subject)) < 2 OR char_length(p_subject) > 200 THEN
    RAISE EXCEPTION 'Invalid contact subject';
  END IF;
  IF p_message IS NULL OR char_length(trim(p_message)) < 10 OR char_length(p_message) > 5000 THEN
    RAISE EXCEPTION 'Invalid contact message';
  END IF;

  INSERT INTO public.activity_logs (
    user_id,
    action,
    resource_type,
    metadata,
    ip_address,
    user_agent
  )
  VALUES (
    auth.uid(),
    'contact_message',
    'contact',
    jsonb_build_object(
      'name', trim(p_name),
      'email', trim(p_email),
      'subject', trim(p_subject),
      'message', trim(p_message)
    ),
    left(coalesce(p_ip, ''), 64),
    left(coalesce(p_user_agent, ''), 255)
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_contact_message(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
