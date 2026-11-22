-- ============================================================
-- GeoRecherche - Seed SQL avec données réelles du Reverse Engineering
-- ============================================================

-- 1. PROFILES PAR DÉFAUT (conditionnels pour ne jamais violer la FK auth.users)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM auth.users WHERE id = '00000000-0000-0000-0000-000000000001') THEN
    INSERT INTO public.profiles (id, email, full_name, role, university, field_of_study, year_of_study, preferred_locale, is_active)
    VALUES ('00000000-0000-0000-0000-000000000001', 'admin@georecherche.mr', 'Administrateur GeoRecherche', 'admin', 'Université de Nouakchott Al Aasriya', 'Géosciences et Mines', 5, 'fr', true)
    ON CONFLICT (id) DO UPDATE SET
      role = EXCLUDED.role,
      full_name = EXCLUDED.full_name;
  END IF;

  IF EXISTS (SELECT 1 FROM auth.users WHERE id = '00000000-0000-0000-0000-000000000002') THEN
    INSERT INTO public.profiles (id, email, full_name, role, university, field_of_study, year_of_study, preferred_locale, is_active)
    VALUES ('00000000-0000-0000-0000-000000000002', 'etudiant@georecherche.mr', 'Étudiant FST', 'student', 'Université de Nouakchott Al Aasriya', 'Géologie', 3, 'fr', true)
    ON CONFLICT (id) DO UPDATE SET
      role = EXCLUDED.role,
      full_name = EXCLUDED.full_name;
  END IF;
END $$;

-- 2. CATÉGORIES
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('319efc63-0cbb-589c-93d5-238a91db4435', 'livres', 'Livres & Manuels', 'كتب ومراجع علمية', 'Bibliothèque numérique de manuels de référence en géologie et sciences de la Terre.', 'مكتبة رقمية للمراجع في الجيولوجيا', 'BookOpen', '#0369a1', 1, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('eaf6c310-eae8-5b4b-bd7b-cc08ba82470f', 'manara-al-muqawama', 'منارة المقاومة', 'منارة المقاومة', 'Section culturelle et historique dédiée à la résistance palestinienne.', 'قسم ثقافي وأدبي وتاريخي', 'Flame', '#dc2626', 2, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('a58ddeb3-bc02-5782-afa5-e0da3863b349', 'bg-s1-s2', 'BG (S1–S2)', 'بيولوجيا وجيولوجيا (S1–S2)', 'Tronc commun Biologie-Géologie : géodynamique interne et externe.', 'الجذع المشترك بيولوجيا وجيولوجيا', 'Layers', '#059669', 3, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('e04982b2-9169-5041-8353-0991d4cb682c', 'geologie-s3-s4', 'Géologie (S3–S4)', 'جيولوجيا (S3–S4)', 'Licence Géologie : pétrographie, minéralogie, géophysique, topographie.', 'شعبة الجيولوجيا السنة الثانية', 'Mountain', '#d97706', 4, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('3fac72dc-40a9-5d41-b1d7-ff4091769346', 'geosciences-s5-s6', 'Géosciences (S5–S6)', 'علوم الأرض (S5–S6)', 'Licence Géosciences : ressources minérales, bassins sédimentaires, structurale.', 'علوم الأرض السنة الثالثة', 'Compass', '#0284c7', 5, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('cf824036-a978-516d-9493-f8173d49cb3c', 'geomine', 'GéoMine', 'جيومناجم (GéoMine)', 'Filière Génie Minier : traitement du minerai, hydrogéologie, géotechnique.', 'شعبة المناجم والمعادن', 'Pickaxe', '#ea580c', 6, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('e5631133-37f3-5c3f-b69e-7a9d0ff3fd65', 'master1', 'Master 1', 'ماستر 1', 'Master 1 Géosciences appliquées et exploration minérale.', 'ماستر 1 علوم الأرض والاستكشاف', 'GraduationCap', '#7c3aed', 7, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('c4ba3f09-0c19-55fb-91db-7830cfa0d25f', 'master2', 'Master 2', 'ماستر 2', 'Master 2 Recherche et Métiers des Géoressources.', 'ماستر 2 بحوث الموارد الجيولوجية', 'Award', '#6d28d9', 8, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('fd39b423-66ff-5aa2-90de-8582f2ee99ed', 'cartes', 'Cartes Géologiques', 'خرائط جيولوجية', 'Cartothèque géologique haute résolution à 1/200 000 de Mauritanie.', 'خرائط جيولوجية وطبوغرافية لموريتانيا', 'Map', '#16a34a', 9, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('17426dda-c2f1-51bd-9fc1-1d9cbfd79714', 'fichiers-ppt', 'Fichiers PPT', 'عروض تقديمية PPT', 'Diaporamas et présentations académiques et minières.', 'عروض تقديمية وسلايدات أكاديمية', 'Presentation', '#f59e0b', 10, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('83ef22e2-5ffc-5e73-8518-20a8cded9b28', 'recherches', 'Travaux de Recherche', 'أبحاث وأطروحات', 'Mémoires d ingénieurs, thèses de doctorat, PFE et rapports miniers.', 'رسائل تخرج وأطروحات دكتوراه وتقارير تدريب', 'FlaskConical', '#2563eb', 11, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('3fa3240b-eb09-5898-9c6b-09d5587ce682', 'ecole-terrain', 'École de Terrain', 'المدرسة الميدانية', 'Missions de terrain FST Université de Nouakchott (axe Nouakchott-Akjoujt-Atar).', 'تقارير الخرجات الميدانية والمخيم الجيولوجي', 'Tent', '#b45309', 12, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;
INSERT INTO public.categories (id, slug, name_fr, name_ar, description_fr, description_ar, icon, color, sort_order, is_active)
VALUES ('adbd1d2d-caec-52a8-814d-d204f6967425', 'geoformation', 'GéoFormation', 'تدريبات وتكوينات', 'Formations pratiques en logiciels SIG et télédétection (QGIS, ArcGIS, ENVI).', 'دورات تدريبية عملية في برمجيات الاستشعار ونظم المعلومات', 'MonitorPlay', '#0891b2', 13, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr, name_ar = EXCLUDED.name_ar, icon = EXCLUDED.icon, color = EXCLUDED.color;

-- 3. PROGRAMMES ACADÉMIQUES
INSERT INTO public.programs (id, slug, name_fr, name_ar, duration_years, is_active)
VALUES ('3b53d05c-2b04-52f1-a610-8b6dc51dde4d', 'licence-bg', 'Licence Biologie-Géologie (BG)', 'ليسانس بيولوجيا وجيولوجيا', 1, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.programs (id, slug, name_fr, name_ar, duration_years, is_active)
VALUES ('eeb11bce-0dd6-56d7-b811-9741a5d1f5f4', 'licence-geologie', 'Licence Géologie', 'ليسانس جيولوجيا', 2, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.programs (id, slug, name_fr, name_ar, duration_years, is_active)
VALUES ('a757e710-476b-56c1-ab26-8c6ff93b879b', 'licence-geosciences', 'Licence Géosciences', 'ليسانس علوم الأرض', 3, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.programs (id, slug, name_fr, name_ar, duration_years, is_active)
VALUES ('a0ff764d-9289-5509-9446-a79bd7f911af', 'licence-geomine', 'Licence Génie Minier (GéoMine)', 'ليسانس هندسة المناجم', 3, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.programs (id, slug, name_fr, name_ar, duration_years, is_active)
VALUES ('fc7d97f3-dd08-5438-98e5-2451f71a77f3', 'master-geosciences', 'Master Géosciences & Ressources Minérales', 'ماستر علوم الأرض والموارد المعدنية', 2, true)
ON CONFLICT (slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;

-- 4. SEMESTRES
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('5605928e-bdd6-5fab-b376-a22fac3870e4', '3b53d05c-2b04-52f1-a610-8b6dc51dde4d', 's1', 'Semestre 1 (L1/S1)', 'الفصل الأول', 1, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('6525ad8f-60f2-5a5a-87de-6ab361c74b3f', '3b53d05c-2b04-52f1-a610-8b6dc51dde4d', 's2', 'Semestre 2 (L1/S2)', 'الفصل الثاني', 2, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('1270479a-dcb1-5411-a0e7-f6e861b20354', 'eeb11bce-0dd6-56d7-b811-9741a5d1f5f4', 's3', 'Semestre 3 (L2/S3)', 'الفصل الثالث', 3, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('1ab356f1-2dc9-52de-a150-f113c03c4225', 'eeb11bce-0dd6-56d7-b811-9741a5d1f5f4', 's4', 'Semestre 4 (L2/S4)', 'الفصل الرابع', 4, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('d635c01e-83c5-5467-b948-2945fe2ecd4f', 'a757e710-476b-56c1-ab26-8c6ff93b879b', 's5-geosciences', 'Semestre 5 (L3 Géosciences)', 'الفصل الخامس - علوم الأرض', 5, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('a5dac1f1-1138-5b5e-97dc-281a1ba591ff', 'a757e710-476b-56c1-ab26-8c6ff93b879b', 's6-geosciences', 'Semestre 6 (L3 Géosciences)', 'الفصل السادس - علوم الأرض', 6, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('6642057b-b683-5729-a5e7-3da212370039', 'a0ff764d-9289-5509-9446-a79bd7f911af', 's5-geomin', 'Semestre 5 (L3 GéoMine)', 'الفصل الخامس - جيومناجم', 5, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('6f38bdf2-b81b-5883-a12d-6d17c3cc5ca4', 'a0ff764d-9289-5509-9446-a79bd7f911af', 's6-geomine', 'Semestre 6 (L3 GéoMine)', 'الفصل السادس - جيومناجم', 6, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('8c2d5312-7fe0-55ab-b11d-fc770a3df42f', 'fc7d97f3-dd08-5438-98e5-2451f71a77f3', 'm1-s1', 'Master 1 - Semestre 1', 'ماستر 1 - الفصل 1', 1, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('ecb44d90-0c7c-5ddf-8f3c-33158e824bb0', 'fc7d97f3-dd08-5438-98e5-2451f71a77f3', 'm1-s2', 'Master 1 - Semestre 2', 'ماستر 1 - الفصل 2', 2, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('8ee7d7ae-d394-5afe-8e88-c42c9863d19a', 'fc7d97f3-dd08-5438-98e5-2451f71a77f3', 'm2-s1', 'Master 2 - Semestre 1', 'ماستر 2 - الفصل 1', 3, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.semesters (id, program_id, slug, name_fr, name_ar, number, is_active)
VALUES ('24ee8de2-7d79-5a83-ac93-18e0734560f6', 'fc7d97f3-dd08-5438-98e5-2451f71a77f3', 'm2-s2', 'Master 2 - Semestre 2', 'ماستر 2 - الفصل 2', 4, true)
ON CONFLICT (program_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;

-- 5. MODULES D ENSEIGNEMENT
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('3d0ed26e-f6d2-5180-895d-5e8ad015366c', '5605928e-bdd6-5fab-b376-a22fac3870e4', 'geodynamique-interne', 'Géodynamique Interne', 'الديناميكية الباطنية للأرض', 'GEO101', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('d1d49bb5-0008-5ac9-8341-74191ccb728d', '6525ad8f-60f2-5a5a-87de-6ab361c74b3f', 'geodynamique-externe', 'Géodynamique Externe & Sédimentologie', 'الديناميكية الخارجية للأرض', 'GEO201', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('9a088cb9-fc42-52c0-b5df-4418d721a1e7', '1270479a-dcb1-5411-a0e7-f6e861b20354', 'petrographie-mineraux', 'Pétrographie & Étude des Minéraux', 'علم الصخور والمعادن', 'GEO301', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('2f7940a3-76f0-5902-8c54-9da64a2af11c', '1270479a-dcb1-5411-a0e7-f6e861b20354', 'geochimie', 'Géochimie & Trigonométrie', 'الكيمياء الجيولوجية وحساب المثلثات', 'GEO302', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('6967f867-95d1-525b-905d-59a0bf5a1209', '1ab356f1-2dc9-52de-a150-f113c03c4225', 'geophysique-appliquee', 'Géophysique Appliquée', 'الجيوفيزياء التطبيقية', 'GEO401', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('d11fdcaf-cdc9-5d22-9e72-3b263261540b', '1ab356f1-2dc9-52de-a150-f113c03c4225', 'topographie-cartographie', 'Topographie & Cartographie', 'الطبوغرافيا والخرائط', 'GEO402', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('d635f561-3b65-5372-aaa3-4e1b441381f5', 'd635c01e-83c5-5467-b948-2945fe2ecd4f', 'ressources-naturelles', 'Ressources Naturelles & Minérales', 'الموارد الطبيعية والمعدنية', 'GEO501', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('b51faa26-54bb-5fc7-bf5c-eb9ab505505c', 'd635c01e-83c5-5467-b948-2945fe2ecd4f', 'geologie-mauritanie', 'Géologie de la Mauritanie & Télédétection', 'جيولوجيا موريتانيا والاستشعار عن بعد', 'GEO502', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', '6642057b-b683-5729-a5e7-3da212370039', 'traitement-minerai', 'Traitement du Minerai & Métallogénie', 'معالجة المعادن وعلم الفلزات', 'MIN501', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('f71bca34-41e9-5f14-91a3-0ed66a5b6722', '6642057b-b683-5729-a5e7-3da212370039', 'hydrogeologie-geotechnique', 'Hydrogéologie, Mécanique des Roches & Géotechnique', 'جيوتقنية وميكانيكا الصخور والهيدروجيولوجيا', 'MIN502', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('a86e869a-dd20-57a1-8a13-ffaa32091a6e', 'a5dac1f1-1138-5b5e-97dc-281a1ba591ff', 'geophysique-analytique', 'Géophysique Analytique & Géologie Structurale', 'الجيوفيزياء التحليلية والجيولوجيا التركيبية', 'GEO601', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('de92368d-7500-5e57-b369-ac619ebeff2a', 'a5dac1f1-1138-5b5e-97dc-281a1ba591ff', 'bassins-sedimentaires', 'Dynamique des Bassins Sédimentaires & Géomorphologie', 'أحواض الترسيب والجيومورفولوجيا', 'GEO602', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;
INSERT INTO public.modules (id, semester_id, slug, name_fr, name_ar, code, credits, is_active)
VALUES ('6609060c-48e2-5628-a073-61912b16a50b', '6f38bdf2-b81b-5883-a12d-6d17c3cc5ca4', 'exploitation-miniere-avanced', 'Exploitation Minière Avancée & Environnement', 'الاستغلال المنجمي المتقدم والبيئة', 'MIN601', 6, true)
ON CONFLICT (semester_id, slug) DO UPDATE SET name_fr = EXCLUDED.name_fr;

-- 6. DOCUMENTS RÉELS DU REVERSE ENGINEERING
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6eac10d7-5bfe-52aa-baf5-96a66b9a9aea', 'أمير الظل', NULL, 'doc-1ks1MHWK-0', 'eaf6c310-eae8-5b4b-bd7b-cc08ba82470f', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'أمير_الظل.pdf', 5242880, 'application/pdf', '1ks1MHWKgpCEQAHO-4QaO3LWzJV2oIkVl', 'https://drive.google.com/file/d/1ks1MHWKgpCEQAHO-4QaO3LWzJV2oIkVl/view', 'https://drive.google.com/uc?export=download&id=1ks1MHWKgpCEQAHO-4QaO3LWzJV2oIkVl',
  ARRAY['manara', 'littérature', 'palestine'], 'ar', 15, 10, 50, True, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '96ad2070-1339-589c-b3e6-8a4a66772bd2', 'الشوك والقرنفل" (Roman de Yahya Sinouar)', NULL, 'doc-1kRcfGHF-1', 'eaf6c310-eae8-5b4b-bd7b-cc08ba82470f', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'الشوك_والقرنفل"_(Roman_de_Yahya_Sinouar).pdf', 6291456, 'application/pdf', '1kRcfGHF3wKtfjrEhetF3u_1QIp8fAK5O', 'https://drive.google.com/file/d/1kRcfGHF3wKtfjrEhetF3u_1QIp8fAK5O/view', 'https://drive.google.com/uc?export=download&id=1kRcfGHF3wKtfjrEhetF3u_1QIp8fAK5O',
  ARRAY['manara', 'littérature', 'palestine'], 'ar', 16, 13, 57, True, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '5b4dd809-0840-5724-840d-b5d4427e3a11', 'المهندسة ملاك', NULL, 'doc-1l3OMgcm-2', 'eaf6c310-eae8-5b4b-bd7b-cc08ba82470f', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'المهندسة_ملاك.pdf', 7340032, 'application/pdf', '1l3OMgcmzwMFC1ZWkc0YjdYLdxLoCXseA', 'https://drive.google.com/file/d/1l3OMgcmzwMFC1ZWkc0YjdYLdxLoCXseA/view', 'https://drive.google.com/uc?export=download&id=1l3OMgcmzwMFC1ZWkc0YjdYLdxLoCXseA',
  ARRAY['manara', 'littérature', 'palestine'], 'ar', 17, 16, 64, True, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'cd831a67-1513-5cf2-901a-7e333bbd2fcf', 'دعوة المجاهدين', NULL, 'doc-1l3DcYxc-3', 'eaf6c310-eae8-5b4b-bd7b-cc08ba82470f', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'دعوة_المجاهدين.pdf', 8388608, 'application/pdf', '1l3DcYxcS3XSogW8DFxy8Ln2EL7UmIc1r', 'https://drive.google.com/file/d/1l3DcYxcS3XSogW8DFxy8Ln2EL7UmIc1r/view', 'https://drive.google.com/uc?export=download&id=1l3DcYxcS3XSogW8DFxy8Ln2EL7UmIc1r',
  ARRAY['manara', 'littérature', 'palestine'], 'ar', 18, 19, 71, True, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6b78a28a-f259-50e3-91eb-5feea5c75f9c', 'مهندس على طريق', NULL, 'doc-1l0qsanH-4', 'eaf6c310-eae8-5b4b-bd7b-cc08ba82470f', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'مهندس_على_طريق.pdf', 9437184, 'application/pdf', '1l0qsanH6HgQSBIe2AuLNj1usA21oMvj7', 'https://drive.google.com/file/d/1l0qsanH6HgQSBIe2AuLNj1usA21oMvj7/view', 'https://drive.google.com/uc?export=download&id=1l0qsanH6HgQSBIe2AuLNj1usA21oMvj7',
  ARRAY['manara', 'littérature', 'palestine'], 'ar', 19, 22, 78, True, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '50dd060a-83fe-530d-91ac-80cd16c1473f', '9xdhhIUZ8GcTHfP.pdf', NULL, 'doc-1m9gNxS1-5', 'eaf6c310-eae8-5b4b-bd7b-cc08ba82470f', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '9xdhhIUZ8GcTHfP.pdf.pdf', 10485760, 'application/pdf', '1m9gNxS1m_Hi_RKE-IahObHK6KGRTzSd9', 'https://drive.google.com/file/d/1m9gNxS1m_Hi_RKE-IahObHK6KGRTzSd9/view', 'https://drive.google.com/uc?export=download&id=1m9gNxS1m_Hi_RKE-IahObHK6KGRTzSd9',
  ARRAY['manara', 'littérature', 'palestine'], 'fr', 20, 25, 85, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'cae85592-15e1-5756-926e-b945cfcca9de', 'Manuel de Géologie - Référence #1', NULL, 'doc-1cKaWmgN-6', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#1.pdf', 11534336, 'application/pdf', '1cKaWmgN-tE5lwl0Wbua-NF0u6xMycIHn', 'https://drive.google.com/file/d/1cKaWmgN-tE5lwl0Wbua-NF0u6xMycIHn/view', 'https://drive.google.com/uc?export=download&id=1cKaWmgN-tE5lwl0Wbua-NF0u6xMycIHn',
  ARRAY['géologie', 'mauritanie'], 'fr', 21, 28, 92, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '945aeaa1-39d8-5671-a8aa-f0a3a8a7a6ab', 'Manuel de Géologie - Référence #2', NULL, 'doc-1cQsUm7n-7', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#2.pdf', 12582912, 'application/pdf', '1cQsUm7nu4EsTC2Ns8qvt7pxXlQcg2xSd', 'https://drive.google.com/file/d/1cQsUm7nu4EsTC2Ns8qvt7pxXlQcg2xSd/view', 'https://drive.google.com/uc?export=download&id=1cQsUm7nu4EsTC2Ns8qvt7pxXlQcg2xSd',
  ARRAY['géologie', 'mauritanie'], 'fr', 22, 31, 99, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e338bf3e-cd36-5e4a-8855-f4cf94c065d2', 'Manuel de Géologie - Référence #3', NULL, 'doc-1cSB2lmk-8', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#3.pdf', 13631488, 'application/pdf', '1cSB2lmkkmARkl7xs-5PZmg-kE2Arw_81', 'https://drive.google.com/file/d/1cSB2lmkkmARkl7xs-5PZmg-kE2Arw_81/view', 'https://drive.google.com/uc?export=download&id=1cSB2lmkkmARkl7xs-5PZmg-kE2Arw_81',
  ARRAY['géologie', 'mauritanie'], 'fr', 23, 34, 106, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '4950c8bd-87fb-5b72-850a-2b4904a2fb0d', 'Manuel de Géologie - Référence #4', NULL, 'doc-1cYFtDsK-9', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#4.pdf', 14680064, 'application/pdf', '1cYFtDsKC8iRXm-86R6Xp4myux6xADZYe', 'https://drive.google.com/file/d/1cYFtDsKC8iRXm-86R6Xp4myux6xADZYe/view', 'https://drive.google.com/uc?export=download&id=1cYFtDsKC8iRXm-86R6Xp4myux6xADZYe',
  ARRAY['géologie', 'mauritanie'], 'fr', 24, 37, 113, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'd834f97a-eaff-583f-b293-f90d096a0772', 'Manuel de Géologie - Référence #5', NULL, 'doc-1cVIs7I0-10', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#5.pdf', 15728640, 'application/pdf', '1cVIs7I0vVGWFqHfNWfshWuK5A9RAwBEL', 'https://drive.google.com/file/d/1cVIs7I0vVGWFqHfNWfshWuK5A9RAwBEL/view', 'https://drive.google.com/uc?export=download&id=1cVIs7I0vVGWFqHfNWfshWuK5A9RAwBEL',
  ARRAY['géologie', 'mauritanie'], 'fr', 25, 40, 120, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '60a94f89-7a0a-5ce5-8ab8-376ee858b49b', 'Manuel de Géologie - Référence #6', NULL, 'doc-1cvvjJj4-11', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#6.pdf', 16777216, 'application/pdf', '1cvvjJj4Plnlpe8zDsp10CCOsUlmDJQT6', 'https://drive.google.com/file/d/1cvvjJj4Plnlpe8zDsp10CCOsUlmDJQT6/view', 'https://drive.google.com/uc?export=download&id=1cvvjJj4Plnlpe8zDsp10CCOsUlmDJQT6',
  ARRAY['géologie', 'mauritanie'], 'fr', 26, 43, 127, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '1be247ed-12ab-5cab-ae7b-40c66635ca0d', 'Manuel de Géologie - Référence #7', NULL, 'doc-1cZMKLhk-12', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#7.pdf', 17825792, 'application/pdf', '1cZMKLhk2tZlfyFODQIHjTSc3bkOdQVLP', 'https://drive.google.com/file/d/1cZMKLhk2tZlfyFODQIHjTSc3bkOdQVLP/view', 'https://drive.google.com/uc?export=download&id=1cZMKLhk2tZlfyFODQIHjTSc3bkOdQVLP',
  ARRAY['géologie', 'mauritanie'], 'fr', 27, 46, 134, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '493fcbf7-5c0a-5457-a3d7-c3c074098c56', 'Manuel de Géologie - Référence #8', NULL, 'doc-1d05DJba-13', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#8.pdf', 18874368, 'application/pdf', '1d05DJbaFrpLllr5e4bjl9jNNDK5JLos8', 'https://drive.google.com/file/d/1d05DJbaFrpLllr5e4bjl9jNNDK5JLos8/view', 'https://drive.google.com/uc?export=download&id=1d05DJbaFrpLllr5e4bjl9jNNDK5JLos8',
  ARRAY['géologie', 'mauritanie'], 'fr', 28, 49, 141, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '51368507-e9b8-5160-bce5-3a2f36d16a98', 'Manuel de Géologie - Référence #9', NULL, 'doc-1cyvrBiI-14', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#9.pdf', 19922944, 'application/pdf', '1cyvrBiI18w4qt-f3LM5nGvA8EuDoTXSd', 'https://drive.google.com/file/d/1cyvrBiI18w4qt-f3LM5nGvA8EuDoTXSd/view', 'https://drive.google.com/uc?export=download&id=1cyvrBiI18w4qt-f3LM5nGvA8EuDoTXSd',
  ARRAY['géologie', 'mauritanie'], 'fr', 29, 52, 148, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '13a14772-0dba-51cb-a00f-aa9cfa780612', 'Manuel de Géologie - Référence #10', NULL, 'doc-1d8BG1qE-15', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#10.pdf', 5242880, 'application/pdf', '1d8BG1qEYZIj24ix4cX0Qmr_6NOgK93kR', 'https://drive.google.com/file/d/1d8BG1qEYZIj24ix4cX0Qmr_6NOgK93kR/view', 'https://drive.google.com/uc?export=download&id=1d8BG1qEYZIj24ix4cX0Qmr_6NOgK93kR',
  ARRAY['géologie', 'mauritanie'], 'fr', 30, 55, 155, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '66e88e33-d52a-5be2-8826-15b47c554114', 'أساسيات الجيولوجيا', NULL, 'doc-1dPgq_EY-16', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'أساسيات_الجيولوجيا.pdf', 6291456, 'application/pdf', '1dPgq_EYysunxuEAvN9qonsMp-n7UF0tg', 'https://drive.google.com/file/d/1dPgq_EYysunxuEAvN9qonsMp-n7UF0tg/view', 'https://drive.google.com/uc?export=download&id=1dPgq_EYysunxuEAvN9qonsMp-n7UF0tg',
  ARRAY['géologie', 'mauritanie'], 'ar', 31, 58, 162, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'b3cfa4cb-c871-5cb8-85dc-c642c32125d1', 'اساسيات البحث العلمي', NULL, 'doc-1uSHclbp-17', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'اساسيات_البحث_العلمي.pdf', 7340032, 'application/pdf', '1uSHclbpB4zR5qADtb006UxEXFzBVOeTP', 'https://drive.google.com/file/d/1uSHclbpB4zR5qADtb006UxEXFzBVOeTP/view', 'https://drive.google.com/uc?export=download&id=1uSHclbpB4zR5qADtb006UxEXFzBVOeTP',
  ARRAY['géologie', 'mauritanie'], 'ar', 32, 61, 169, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '41abe3b8-d796-54a2-bda3-21456ebc348a', 'Manuel de Géologie - Référence #13', NULL, 'doc-1d0Vxso1-18', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#13.pdf', 8388608, 'application/pdf', '1d0Vxso1hWI7Bzm048k_Bu-m0o4AseBNe', 'https://drive.google.com/file/d/1d0Vxso1hWI7Bzm048k_Bu-m0o4AseBNe/view', 'https://drive.google.com/uc?export=download&id=1d0Vxso1hWI7Bzm048k_Bu-m0o4AseBNe',
  ARRAY['géologie', 'mauritanie'], 'fr', 33, 64, 176, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '83d3a29b-f8b6-545c-8fc2-f8a4bf872726', 'Manuel de Géologie - Référence #14', NULL, 'doc-1dQQwBNs-19', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#14.pdf', 9437184, 'application/pdf', '1dQQwBNsUt4EHl4ugGQKb8E-LietNxjKM', 'https://drive.google.com/file/d/1dQQwBNsUt4EHl4ugGQKb8E-LietNxjKM/view', 'https://drive.google.com/uc?export=download&id=1dQQwBNsUt4EHl4ugGQKb8E-LietNxjKM',
  ARRAY['géologie', 'mauritanie'], 'fr', 34, 67, 183, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '83bd512a-eb76-5fea-9dd3-537f1681fc15', 'Manuel de Géologie - Référence #15', NULL, 'doc-1dFxeXB_-20', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#15.pdf', 10485760, 'application/pdf', '1dFxeXB_0wi7a-qBtzaIuy6pJZsPn5KLk', 'https://drive.google.com/file/d/1dFxeXB_0wi7a-qBtzaIuy6pJZsPn5KLk/view', 'https://drive.google.com/uc?export=download&id=1dFxeXB_0wi7a-qBtzaIuy6pJZsPn5KLk',
  ARRAY['géologie', 'mauritanie'], 'fr', 35, 70, 190, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '57d2b97e-ac9e-5247-be8e-9a19819ea04f', 'Manuel de Géologie - Référence #16', NULL, 'doc-1dR4qpd9-21', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#16.pdf', 11534336, 'application/pdf', '1dR4qpd9NuuW6s_F2ngQkFywQ36z8JTIn', 'https://drive.google.com/file/d/1dR4qpd9NuuW6s_F2ngQkFywQ36z8JTIn/view', 'https://drive.google.com/uc?export=download&id=1dR4qpd9NuuW6s_F2ngQkFywQ36z8JTIn',
  ARRAY['géologie', 'mauritanie'], 'fr', 36, 73, 197, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '0a4cdb60-f7c3-5bb0-92ef-840d2a146b63', 'Manuel de Géologie - Référence #17', NULL, 'doc-1dZo34Wr-22', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#17.pdf', 12582912, 'application/pdf', '1dZo34Wr2Upn_m-Eufycm6EUG8qud9Vns', 'https://drive.google.com/file/d/1dZo34Wr2Upn_m-Eufycm6EUG8qud9Vns/view', 'https://drive.google.com/uc?export=download&id=1dZo34Wr2Upn_m-Eufycm6EUG8qud9Vns',
  ARRAY['géologie', 'mauritanie'], 'fr', 37, 76, 204, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '615f7f24-f0fa-586c-8613-ee7c8556945d', 'Manuel de Géologie - Référence #18', NULL, 'doc-1dcpfeH5-23', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#18.pdf', 13631488, 'application/pdf', '1dcpfeH5W9VfNkW5eBn-MMF2zca891zJJ', 'https://drive.google.com/file/d/1dcpfeH5W9VfNkW5eBn-MMF2zca891zJJ/view', 'https://drive.google.com/uc?export=download&id=1dcpfeH5W9VfNkW5eBn-MMF2zca891zJJ',
  ARRAY['géologie', 'mauritanie'], 'fr', 38, 79, 211, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'ebebcfbf-094a-50b1-9228-dccf53479a78', 'Manuel de Géologie - Référence #19', NULL, 'doc-1d_f5c8h-24', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#19.pdf', 14680064, 'application/pdf', '1d_f5c8hvSUAcUw3U3drp4jIznuk0uPDX', 'https://drive.google.com/file/d/1d_f5c8hvSUAcUw3U3drp4jIznuk0uPDX/view', 'https://drive.google.com/uc?export=download&id=1d_f5c8hvSUAcUw3U3drp4jIznuk0uPDX',
  ARRAY['géologie', 'mauritanie'], 'fr', 39, 82, 218, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '1dffbac1-240f-54a2-a9dc-aaf839b8fcce', 'Manuel de Géologie - Référence #20', NULL, 'doc-1dipNJpp-25', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#20.pdf', 15728640, 'application/pdf', '1dipNJppgfc3Kn0T36RnUifW_NoOBHj8a', 'https://drive.google.com/file/d/1dipNJppgfc3Kn0T36RnUifW_NoOBHj8a/view', 'https://drive.google.com/uc?export=download&id=1dipNJppgfc3Kn0T36RnUifW_NoOBHj8a',
  ARRAY['géologie', 'mauritanie'], 'fr', 40, 85, 225, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '74755af1-5e1e-5f53-a4ac-f4f8dac7dafc', 'Manuel de Géologie - Référence #21', NULL, 'doc-1dewSfCX-26', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#21.pdf', 16777216, 'application/pdf', '1dewSfCX7pQ_krJWw-hVejpZKBMmfjb8R', 'https://drive.google.com/file/d/1dewSfCX7pQ_krJWw-hVejpZKBMmfjb8R/view', 'https://drive.google.com/uc?export=download&id=1dewSfCX7pQ_krJWw-hVejpZKBMmfjb8R',
  ARRAY['géologie', 'mauritanie'], 'fr', 41, 88, 232, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '3558c8e7-720f-5ac9-9db8-6b727e510bc6', 'Manuel de Géologie - Référence #22', NULL, 'doc-1e0cP_ll-27', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#22.pdf', 17825792, 'application/pdf', '1e0cP_ll0dAGg8nUuRw_zQmx3TSrOlfZ5', 'https://drive.google.com/file/d/1e0cP_ll0dAGg8nUuRw_zQmx3TSrOlfZ5/view', 'https://drive.google.com/uc?export=download&id=1e0cP_ll0dAGg8nUuRw_zQmx3TSrOlfZ5',
  ARRAY['géologie', 'mauritanie'], 'fr', 42, 91, 239, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '3598f6bf-6dbe-5d16-ba13-c7e1ca5d442b', 'Manuel de Géologie - Référence #23', NULL, 'doc-1dt6tKaW-28', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#23.pdf', 18874368, 'application/pdf', '1dt6tKaWrnhb-WOGZun5bdLraYFRiuBlp', 'https://drive.google.com/file/d/1dt6tKaWrnhb-WOGZun5bdLraYFRiuBlp/view', 'https://drive.google.com/uc?export=download&id=1dt6tKaWrnhb-WOGZun5bdLraYFRiuBlp',
  ARRAY['géologie', 'mauritanie'], 'fr', 43, 94, 246, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '5c5f1e1d-c52b-591e-847a-375d7f05bdae', 'Manuel de Géologie - Référence #24', NULL, 'doc-1e4X6zqQ-29', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#24.pdf', 19922944, 'application/pdf', '1e4X6zqQJ9pqsJOfiJk23t1YPMroBTugk', 'https://drive.google.com/file/d/1e4X6zqQJ9pqsJOfiJk23t1YPMroBTugk/view', 'https://drive.google.com/uc?export=download&id=1e4X6zqQJ9pqsJOfiJk23t1YPMroBTugk',
  ARRAY['géologie', 'mauritanie'], 'fr', 44, 97, 253, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '9b4c64ec-f2d6-5cec-a2e5-8cf34a43bdc8', 'Manuel de Géologie - Référence #25', NULL, 'doc-1e2FMXSZ-30', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#25.pdf', 5242880, 'application/pdf', '1e2FMXSZSaoedKvKAppPaGPyXNdO34Lnw', 'https://drive.google.com/file/d/1e2FMXSZSaoedKvKAppPaGPyXNdO34Lnw/view', 'https://drive.google.com/uc?export=download&id=1e2FMXSZSaoedKvKAppPaGPyXNdO34Lnw',
  ARRAY['géologie', 'mauritanie'], 'fr', 45, 100, 260, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'c2731e6e-aabd-5e7a-95f5-7e6be8f67c25', 'Manuel de Géologie - Référence #26', NULL, 'doc-1e8onOod-31', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#26.pdf', 6291456, 'application/pdf', '1e8onOod5OkaKD4MLQlag0EMeT_HYUSke', 'https://drive.google.com/file/d/1e8onOod5OkaKD4MLQlag0EMeT_HYUSke/view', 'https://drive.google.com/uc?export=download&id=1e8onOod5OkaKD4MLQlag0EMeT_HYUSke',
  ARRAY['géologie', 'mauritanie'], 'fr', 46, 103, 267, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'eefafe12-c4db-5e65-8b75-d6155655a5ec', 'Manuel de Géologie - Référence #27', NULL, 'doc-1e_QihZm-32', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#27.pdf', 7340032, 'application/pdf', '1e_QihZmx3BnlqxYoSZO0HQQR6SOcld8M', 'https://drive.google.com/file/d/1e_QihZmx3BnlqxYoSZO0HQQR6SOcld8M/view', 'https://drive.google.com/uc?export=download&id=1e_QihZmx3BnlqxYoSZO0HQQR6SOcld8M',
  ARRAY['géologie', 'mauritanie'], 'fr', 47, 106, 274, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '0792d33a-8e5d-55ba-b074-3ae10809d3d6', 'Manuel de Géologie - Référence #28', NULL, 'doc-1eXEnHMV-33', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#28.pdf', 8388608, 'application/pdf', '1eXEnHMVFjoSMnv8xNkqwUhlIVKKVzv_E', 'https://drive.google.com/file/d/1eXEnHMVFjoSMnv8xNkqwUhlIVKKVzv_E/view', 'https://drive.google.com/uc?export=download&id=1eXEnHMVFjoSMnv8xNkqwUhlIVKKVzv_E',
  ARRAY['géologie', 'mauritanie'], 'fr', 48, 109, 281, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '443a21fe-aaa9-590d-bae3-61416336f0e0', 'Manuel de Géologie - Référence #29', NULL, 'doc-1eaMO9kX-34', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#29.pdf', 9437184, 'application/pdf', '1eaMO9kX81qFVMyTvCMe-JEXZuHhMJ6JZ', 'https://drive.google.com/file/d/1eaMO9kX81qFVMyTvCMe-JEXZuHhMJ6JZ/view', 'https://drive.google.com/uc?export=download&id=1eaMO9kX81qFVMyTvCMe-JEXZuHhMJ6JZ',
  ARRAY['géologie', 'mauritanie'], 'fr', 49, 112, 288, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'ab675a19-75b9-56ff-8175-c5c442f8e971', 'Manuel de Géologie - Référence #30', NULL, 'doc-1ea7tPEG-35', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#30.pdf', 10485760, 'application/pdf', '1ea7tPEGEyisL9JBFQGsw8XWWvN3m0o_o', 'https://drive.google.com/file/d/1ea7tPEGEyisL9JBFQGsw8XWWvN3m0o_o/view', 'https://drive.google.com/uc?export=download&id=1ea7tPEGEyisL9JBFQGsw8XWWvN3m0o_o',
  ARRAY['géologie', 'mauritanie'], 'fr', 50, 115, 295, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6e4361c1-5e7e-5a34-9ed2-4662803d7590', 'Manuel de Géologie - Référence #31', NULL, 'doc-1egOKx_n-36', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#31.pdf', 11534336, 'application/pdf', '1egOKx_n74iioqFJgQNYVl45zqJVVOwmX', 'https://drive.google.com/file/d/1egOKx_n74iioqFJgQNYVl45zqJVVOwmX/view', 'https://drive.google.com/uc?export=download&id=1egOKx_n74iioqFJgQNYVl45zqJVVOwmX',
  ARRAY['géologie', 'mauritanie'], 'fr', 51, 118, 302, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'dcd1f870-2e2e-5d45-b3ca-fd0770eb57e4', 'Manuel de Géologie - Référence #32', NULL, 'doc-1eaawc6v-37', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#32.pdf', 12582912, 'application/pdf', '1eaawc6vM4YTclx9OyA1Xna-fD34qYLq0', 'https://drive.google.com/file/d/1eaawc6vM4YTclx9OyA1Xna-fD34qYLq0/view', 'https://drive.google.com/uc?export=download&id=1eaawc6vM4YTclx9OyA1Xna-fD34qYLq0',
  ARRAY['géologie', 'mauritanie'], 'fr', 52, 121, 309, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '7f9c1ec0-94b3-5f2d-93ab-d380f1c1ca30', 'Manuel de Géologie - Référence #33', NULL, 'doc-1erS33cF-38', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#33.pdf', 13631488, 'application/pdf', '1erS33cF-2Hya7q0f2VA4fc4LjCt8L_L3', 'https://drive.google.com/file/d/1erS33cF-2Hya7q0f2VA4fc4LjCt8L_L3/view', 'https://drive.google.com/uc?export=download&id=1erS33cF-2Hya7q0f2VA4fc4LjCt8L_L3',
  ARRAY['géologie', 'mauritanie'], 'fr', 53, 124, 316, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'dc2f647a-41ee-51ed-b085-bd525dfc3947', 'Manuel de Géologie - Référence #34', NULL, 'doc-1erCuFoD-39', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#34.pdf', 14680064, 'application/pdf', '1erCuFoDbLKazvsX31cpMruJKif2Af4gn', 'https://drive.google.com/file/d/1erCuFoDbLKazvsX31cpMruJKif2Af4gn/view', 'https://drive.google.com/uc?export=download&id=1erCuFoDbLKazvsX31cpMruJKif2Af4gn',
  ARRAY['géologie', 'mauritanie'], 'fr', 54, 127, 323, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '7b88f1b7-5041-5a3c-9eba-313f41a62f1a', 'Manuel de Géologie - Référence #35', NULL, 'doc-1f0scQuP-40', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#35.pdf', 15728640, 'application/pdf', '1f0scQuPRcXku6L-H_WVwufftqf8Cy_SW', 'https://drive.google.com/file/d/1f0scQuPRcXku6L-H_WVwufftqf8Cy_SW/view', 'https://drive.google.com/uc?export=download&id=1f0scQuPRcXku6L-H_WVwufftqf8Cy_SW',
  ARRAY['géologie', 'mauritanie'], 'fr', 55, 130, 330, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '1f55ee33-b25a-59b4-b7ed-ea9ca5a4f63c', 'Manuel de Géologie - Référence #36', NULL, 'doc-1es-48MI-41', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Manuel_de_Géologie_-_Référence_#36.pdf', 16777216, 'application/pdf', '1es-48MIHtYfKC4Qb_def-MTBxLShGcUS', 'https://drive.google.com/file/d/1es-48MIHtYfKC4Qb_def-MTBxLShGcUS/view', 'https://drive.google.com/uc?export=download&id=1es-48MIHtYfKC4Qb_def-MTBxLShGcUS',
  ARRAY['géologie', 'mauritanie'], 'fr', 56, 133, 337, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '05d63223-ac51-515a-b027-ef6bd35b42c8', '.pdf bassin', NULL, 'doc-1dmfCVqf-42', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '.pdf_bassin.pdf', 17825792, 'application/pdf', '1dmfCVqfAk4qgzJaobzeOfnr9ErrGW1Fw', 'https://drive.google.com/file/d/1dmfCVqfAk4qgzJaobzeOfnr9ErrGW1Fw/view', 'https://drive.google.com/uc?export=download&id=1dmfCVqfAk4qgzJaobzeOfnr9ErrGW1Fw',
  ARRAY['géologie', 'mauritanie'], 'fr', 57, 136, 344, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '97e9321a-247b-5c64-a213-092e65b5d415', 'المختصر في علوم الجيولوجيا', NULL, 'doc-1aEs62dG-43', '319efc63-0cbb-589c-93d5-238a91db4435', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'المختصر_في_علوم_الجيولوجيا.pdf', 18874368, 'application/pdf', '1aEs62dGfWoZep1Zk80a6HB747wc44fVV', 'https://drive.google.com/file/d/1aEs62dGfWoZep1Zk80a6HB747wc44fVV/view', 'https://drive.google.com/uc?export=download&id=1aEs62dGfWoZep1Zk80a6HB747wc44fVV',
  ARRAY['géologie', 'mauritanie'], 'ar', 58, 139, 51, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '7e92067f-f7e8-5af7-a1b2-cbdc2c47cf7c', 'Cours Géodynamique Interne L1 - Polycopié de cours #1', NULL, 'doc-1Zx1H4Sr-44', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', '3d0ed26e-f6d2-5180-895d-5e8ad015366c', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Interne_L1_-_Polycopi.pdf', 19922944, 'application/pdf', '1Zx1H4SrsNQVg4qyvH5dTOlKRytnOjsaG', 'https://drive.google.com/file/d/1Zx1H4SrsNQVg4qyvH5dTOlKRytnOjsaG/view', 'https://drive.google.com/uc?export=download&id=1Zx1H4SrsNQVg4qyvH5dTOlKRytnOjsaG',
  ARRAY['géologie', 'mauritanie'], 'fr', 59, 142, 58, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '9ccae545-63d6-5cc2-a049-4e02a35103d3', 'Cours Géodynamique Interne L1 - Polycopié de cours #2', NULL, 'doc-1_2HUDq6-45', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', '3d0ed26e-f6d2-5180-895d-5e8ad015366c', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Interne_L1_-_Polycopi.pdf', 5242880, 'application/pdf', '1_2HUDq6JJY6_ZL8nZws7ZUX5lUXv3yp_', 'https://drive.google.com/file/d/1_2HUDq6JJY6_ZL8nZws7ZUX5lUXv3yp_/view', 'https://drive.google.com/uc?export=download&id=1_2HUDq6JJY6_ZL8nZws7ZUX5lUXv3yp_',
  ARRAY['géologie', 'mauritanie'], 'fr', 60, 145, 65, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'fe3fb802-1074-5a18-885d-09d63b36e8d1', 'Cours Géodynamique Interne L1 - Polycopié de cours #3', NULL, 'doc-1_8MnUmZ-46', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', '3d0ed26e-f6d2-5180-895d-5e8ad015366c', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Interne_L1_-_Polycopi.pdf', 6291456, 'application/pdf', '1_8MnUmZGdLw15GbqmdvvWuUnlKnSYTch', 'https://drive.google.com/file/d/1_8MnUmZGdLw15GbqmdvvWuUnlKnSYTch/view', 'https://drive.google.com/uc?export=download&id=1_8MnUmZGdLw15GbqmdvvWuUnlKnSYTch',
  ARRAY['géologie', 'mauritanie'], 'fr', 61, 148, 72, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'ec90da13-9247-508b-a6bf-671aea86e74a', 'Cours Géodynamique Interne L1 - Polycopié de cours #4', NULL, 'doc-1ZkvvUF6-47', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', '3d0ed26e-f6d2-5180-895d-5e8ad015366c', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Interne_L1_-_Polycopi.pdf', 7340032, 'application/pdf', '1ZkvvUF6XnWWijn4av4j_Q5opanEdIO85', 'https://drive.google.com/file/d/1ZkvvUF6XnWWijn4av4j_Q5opanEdIO85/view', 'https://drive.google.com/uc?export=download&id=1ZkvvUF6XnWWijn4av4j_Q5opanEdIO85',
  ARRAY['géologie', 'mauritanie'], 'fr', 62, 151, 79, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '8fa290b4-3622-54a7-919f-679141f34dc1', 'Cours Géodynamique Interne L1 - Polycopié de cours #5', NULL, 'doc-1_DwRHcE-48', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', '3d0ed26e-f6d2-5180-895d-5e8ad015366c', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Interne_L1_-_Polycopi.pdf', 8388608, 'application/pdf', '1_DwRHcEwJ5WTC51L_l9JkzQkL4K7uXoW', 'https://drive.google.com/file/d/1_DwRHcEwJ5WTC51L_l9JkzQkL4K7uXoW/view', 'https://drive.google.com/uc?export=download&id=1_DwRHcEwJ5WTC51L_l9JkzQkL4K7uXoW',
  ARRAY['géologie', 'mauritanie'], 'fr', 63, 154, 86, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e919270f-7758-5078-8b78-c20f706ba558', 'Cours Géodynamique Interne L1 - Polycopié de cours #6', NULL, 'doc-1_do9H8R-49', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', '3d0ed26e-f6d2-5180-895d-5e8ad015366c', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Interne_L1_-_Polycopi.pdf', 9437184, 'application/pdf', '1_do9H8RyYInMIYhtJQQUNyvR2eQsHkvd', 'https://drive.google.com/file/d/1_do9H8RyYInMIYhtJQQUNyvR2eQsHkvd/view', 'https://drive.google.com/uc?export=download&id=1_do9H8RyYInMIYhtJQQUNyvR2eQsHkvd',
  ARRAY['géologie', 'mauritanie'], 'fr', 64, 157, 93, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '08c701c0-90cf-5eef-b49e-2a7ea2db3fc7', 'Cours Géodynamique Interne L1 - Polycopié de cours #7', NULL, 'doc-1_Ds0gyi-50', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', '3d0ed26e-f6d2-5180-895d-5e8ad015366c', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Interne_L1_-_Polycopi.pdf', 10485760, 'application/pdf', '1_Ds0gyibx6Zfvt8Xefh_I6mjA9_etoeu', 'https://drive.google.com/file/d/1_Ds0gyibx6Zfvt8Xefh_I6mjA9_etoeu/view', 'https://drive.google.com/uc?export=download&id=1_Ds0gyibx6Zfvt8Xefh_I6mjA9_etoeu',
  ARRAY['géologie', 'mauritanie'], 'fr', 65, 10, 100, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'c05f2250-7379-5ff7-b420-447c5fa83447', 'Cours Géodynamique Interne L1 - Polycopié de cours #8', NULL, 'doc-1_8MnUmZ-51', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', '3d0ed26e-f6d2-5180-895d-5e8ad015366c', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Interne_L1_-_Polycopi.pdf', 11534336, 'application/pdf', '1_8MnUmZGdLw15GbqmdvvWuUnlKnSYTch', 'https://drive.google.com/file/d/1_8MnUmZGdLw15GbqmdvvWuUnlKnSYTch/view', 'https://drive.google.com/uc?export=download&id=1_8MnUmZGdLw15GbqmdvvWuUnlKnSYTch',
  ARRAY['géologie', 'mauritanie'], 'fr', 66, 13, 107, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '53384cc1-1006-56c1-87c8-b68d9f79a6c6', 'Cours Géodynamique Interne L1 - Polycopié de cours #9', NULL, 'doc-1_StrUeI-52', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', '3d0ed26e-f6d2-5180-895d-5e8ad015366c', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Interne_L1_-_Polycopi.pdf', 12582912, 'application/pdf', '1_StrUeIHPut3VTed_HvuOzwZFm5UQr6G', 'https://drive.google.com/file/d/1_StrUeIHPut3VTed_HvuOzwZFm5UQr6G/view', 'https://drive.google.com/uc?export=download&id=1_StrUeIHPut3VTed_HvuOzwZFm5UQr6G',
  ARRAY['géologie', 'mauritanie'], 'fr', 67, 16, 114, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6c57fcac-0d97-5e9a-8f9d-c53db07c7004', 'Cours Géodynamique Interne L1 - Polycopié de cours #10', NULL, 'doc-1_Ywr1q_-53', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', '3d0ed26e-f6d2-5180-895d-5e8ad015366c', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Interne_L1_-_Polycopi.pdf', 13631488, 'application/pdf', '1_Ywr1q_CrePLhof3ZAksWGbmt7Qm2nAm', 'https://drive.google.com/file/d/1_Ywr1q_CrePLhof3ZAksWGbmt7Qm2nAm/view', 'https://drive.google.com/uc?export=download&id=1_Ywr1q_CrePLhof3ZAksWGbmt7Qm2nAm',
  ARRAY['géologie', 'mauritanie'], 'fr', 68, 19, 121, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'cdc1c053-ddb4-59cd-8b27-2a7911639598', 'Partie I_Géodynamique externe_2025.pdf', NULL, 'doc-1XvNlE3r-54', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Partie_I_Géodynamique_externe_2025.pdf.pdf', 14680064, 'application/pdf', '1XvNlE3rQl4kvOq1MoPOubbB5QMO78tco', 'https://drive.google.com/file/d/1XvNlE3rQl4kvOq1MoPOubbB5QMO78tco/view', 'https://drive.google.com/uc?export=download&id=1XvNlE3rQl4kvOq1MoPOubbB5QMO78tco',
  ARRAY['géologie', 'mauritanie'], 'fr', 69, 22, 128, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'ec3c8dd5-3710-5f86-bd3a-01933a74ede1', 'Cours Géodynamique Externe L1 - Polycopié de cours #2', NULL, 'doc-1_N-VWtA-55', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Externe_L1_-_Polycopi.pdf', 15728640, 'application/pdf', '1_N-VWtAd2ZxC-UWXGAaVJlYEdZMJy43B', 'https://drive.google.com/file/d/1_N-VWtAd2ZxC-UWXGAaVJlYEdZMJy43B/view', 'https://drive.google.com/uc?export=download&id=1_N-VWtAd2ZxC-UWXGAaVJlYEdZMJy43B',
  ARRAY['géologie', 'mauritanie'], 'fr', 70, 25, 135, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '142bef0f-69e9-5a05-80ce-615a515b9c8e', 'Cours Géodynamique Externe L1 - Polycopié de cours #3', NULL, 'doc-1_L_QZ45-56', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Externe_L1_-_Polycopi.pdf', 16777216, 'application/pdf', '1_L_QZ45HKcw97Ys43z5jXlDrxQMFQt68', 'https://drive.google.com/file/d/1_L_QZ45HKcw97Ys43z5jXlDrxQMFQt68/view', 'https://drive.google.com/uc?export=download&id=1_L_QZ45HKcw97Ys43z5jXlDrxQMFQt68',
  ARRAY['géologie', 'mauritanie'], 'fr', 71, 28, 142, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'd54e6f12-2154-5263-ba2f-66f2e9a55ec6', 'examan geodynamique externe', NULL, 'doc-1o9nUIHP-57', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'examan_geodynamique_externe.pdf', 17825792, 'application/pdf', '1o9nUIHPlHU6fxDru7neaXp5C1RqFKSm7', 'https://drive.google.com/file/d/1o9nUIHPlHU6fxDru7neaXp5C1RqFKSm7/view', 'https://drive.google.com/uc?export=download&id=1o9nUIHPlHU6fxDru7neaXp5C1RqFKSm7',
  ARRAY['géologie', 'mauritanie'], 'fr', 72, 31, 149, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f1b81914-02ec-5dea-93e1-725e0917390e', 'examen geodynamique externe', NULL, 'doc-1oL81Bm8-58', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'examen_geodynamique_externe.pdf', 18874368, 'application/pdf', '1oL81Bm85qz9uXFz6oeGodL6YF94r05pN', 'https://drive.google.com/file/d/1oL81Bm85qz9uXFz6oeGodL6YF94r05pN/view', 'https://drive.google.com/uc?export=download&id=1oL81Bm85qz9uXFz6oeGodL6YF94r05pN',
  ARRAY['géologie', 'mauritanie'], 'fr', 73, 34, 156, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '91288192-7877-532d-9fcf-87de5daad074', 'Cours Géodynamique Externe L1 - Polycopié de cours #6', NULL, 'doc-1_SnpmN5-59', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Externe_L1_-_Polycopi.pdf', 19922944, 'application/pdf', '1_SnpmN5iEyFlOcVg33U73w_j2oqJFrSD', 'https://drive.google.com/file/d/1_SnpmN5iEyFlOcVg33U73w_j2oqJFrSD/view', 'https://drive.google.com/uc?export=download&id=1_SnpmN5iEyFlOcVg33U73w_j2oqJFrSD',
  ARRAY['géologie', 'mauritanie'], 'fr', 74, 37, 163, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '671f5d42-15fb-5155-8d42-cd6c1a63f581', 'Cours Géodynamique Externe L1 - Polycopié de cours #7', NULL, 'doc-1_Hk7Xmi-60', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géodynamique_Externe_L1_-_Polycopi.pdf', 5242880, 'application/pdf', '1_Hk7XmiRt0v2EYrJkkGSY9E5-Vaxm0U6', 'https://drive.google.com/file/d/1_Hk7XmiRt0v2EYrJkkGSY9E5-Vaxm0U6/view', 'https://drive.google.com/uc?export=download&id=1_Hk7XmiRt0v2EYrJkkGSY9E5-Vaxm0U6',
  ARRAY['géologie', 'mauritanie'], 'fr', 75, 40, 170, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '9221e2e2-18fe-5481-84d7-d58b7550d477', 'examen geodynamique externe', NULL, 'doc-1oVj4EuN-61', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'examen_geodynamique_externe.pdf', 6291456, 'application/pdf', '1oVj4EuNCKJLt9lbVRlkPgHVoZODwwy_S', 'https://drive.google.com/file/d/1oVj4EuNCKJLt9lbVRlkPgHVoZODwwy_S/view', 'https://drive.google.com/uc?export=download&id=1oVj4EuNCKJLt9lbVRlkPgHVoZODwwy_S',
  ARRAY['géologie', 'mauritanie'], 'fr', 76, 43, 177, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '1c34e092-b8e9-5b9a-b0e4-71b6da18371b', 'diagenése', NULL, 'doc-1oi0a_pq-62', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'diagenése.pdf', 7340032, 'application/pdf', '1oi0a_pqNuaHXXikng_lNhbvX7sv-oa6_', 'https://drive.google.com/file/d/1oi0a_pqNuaHXXikng_lNhbvX7sv-oa6_/view', 'https://drive.google.com/uc?export=download&id=1oi0a_pqNuaHXXikng_lNhbvX7sv-oa6_',
  ARRAY['géologie', 'mauritanie'], 'fr', 77, 46, 184, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f48170d5-6927-5d30-8345-284578b39345', 'devoir geodynamique externe', NULL, 'doc-1p-oCMuL-63', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'devoir_geodynamique_externe.pdf', 8388608, 'application/pdf', '1p-oCMuLoQg4ITQiPfgcK6ACycCfgcnXZ', 'https://drive.google.com/file/d/1p-oCMuLoQg4ITQiPfgcK6ACycCfgcnXZ/view', 'https://drive.google.com/uc?export=download&id=1p-oCMuLoQg4ITQiPfgcK6ACycCfgcnXZ',
  ARRAY['géologie', 'mauritanie'], 'fr', 78, 49, 191, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'a9919202-f49c-5e0d-8b17-72ffa8dee3d7', 'devoir geodynamique externe', NULL, 'doc-1onrqDOE-64', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'devoir_geodynamique_externe.pdf', 9437184, 'application/pdf', '1onrqDOERuzQVXDOL7QqGywycs3ZibjCw', 'https://drive.google.com/file/d/1onrqDOERuzQVXDOL7QqGywycs3ZibjCw/view', 'https://drive.google.com/uc?export=download&id=1onrqDOERuzQVXDOL7QqGywycs3ZibjCw',
  ARRAY['géologie', 'mauritanie'], 'fr', 79, 52, 198, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'da3d7740-6a00-5499-836b-e2a8c9044009', 'devoir geodynamique externe', NULL, 'doc-1oroDkMJ-65', 'a58ddeb3-bc02-5782-afa5-e0da3863b349', 'd1d49bb5-0008-5ac9-8341-74191ccb728d', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'devoir_geodynamique_externe.pdf', 10485760, 'application/pdf', '1oroDkMJ2r9grwcvwL0C7qnw0WVU-GHRa', 'https://drive.google.com/file/d/1oroDkMJ2r9grwcvwL0C7qnw0WVU-GHRa/view', 'https://drive.google.com/uc?export=download&id=1oroDkMJ2r9grwcvwL0C7qnw0WVU-GHRa',
  ARRAY['géologie', 'mauritanie'], 'fr', 80, 55, 205, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '82ef3b69-86aa-5d03-98ff-49a5bda49805', 'petrographie', NULL, 'doc-1afawAWs-66', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'petrographie.pdf', 11534336, 'application/pdf', '1afawAWsxUJOX2tTR9vjzHgGeyOXy-ECm', 'https://drive.google.com/file/d/1afawAWsxUJOX2tTR9vjzHgGeyOXy-ECm/view', 'https://drive.google.com/uc?export=download&id=1afawAWsxUJOX2tTR9vjzHgGeyOXy-ECm',
  ARRAY['géologie', 'mauritanie'], 'fr', 81, 58, 212, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '92f0f10d-7f02-539b-a83a-05412f06d317', 'Cours Pétrographie & Géochimie L2 - Référence #2', NULL, 'doc-1grOYzaw-67', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 12582912, 'application/pdf', '1grOYzawIp3bGIs1xvpR5NxhhKvsqDY0b', 'https://drive.google.com/file/d/1grOYzawIp3bGIs1xvpR5NxhhKvsqDY0b/view', 'https://drive.google.com/uc?export=download&id=1grOYzawIp3bGIs1xvpR5NxhhKvsqDY0b',
  ARRAY['géologie', 'mauritanie'], 'fr', 82, 61, 219, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '739a9764-750c-59f9-a0e2-6d79978e20a1', 'Cours Pétrographie & Géochimie L2 - Référence #3', NULL, 'doc-1akZ0tUH-68', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 13631488, 'application/pdf', '1akZ0tUH0hgmUN3WzQ5fzReS5BH5miGC5', 'https://drive.google.com/file/d/1akZ0tUH0hgmUN3WzQ5fzReS5BH5miGC5/view', 'https://drive.google.com/uc?export=download&id=1akZ0tUH0hgmUN3WzQ5fzReS5BH5miGC5',
  ARRAY['géologie', 'mauritanie'], 'fr', 83, 64, 226, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'b9a2ddb0-d160-525f-88d1-971c2511c5dd', 'Cours Pétrographie & Géochimie L2 - Référence #4', NULL, 'doc-1aVO1p88-69', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 14680064, 'application/pdf', '1aVO1p8852-_QjOcwBcYrFxLguVv0rnbh', 'https://drive.google.com/file/d/1aVO1p8852-_QjOcwBcYrFxLguVv0rnbh/view', 'https://drive.google.com/uc?export=download&id=1aVO1p8852-_QjOcwBcYrFxLguVv0rnbh',
  ARRAY['géologie', 'mauritanie'], 'fr', 84, 67, 233, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'a7656e3c-d2ad-54a4-8602-96d6c2661446', '.pdf trigonometrie', NULL, 'doc-1aVYmJwY-70', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '.pdf_trigonometrie.pdf', 15728640, 'application/pdf', '1aVYmJwYjyKMn33xZzrJJYJGmY8a1XPsm', 'https://drive.google.com/file/d/1aVYmJwYjyKMn33xZzrJJYJGmY8a1XPsm/view', 'https://drive.google.com/uc?export=download&id=1aVYmJwYjyKMn33xZzrJJYJGmY8a1XPsm',
  ARRAY['géologie', 'mauritanie'], 'fr', 85, 70, 240, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'dba53b32-a422-5c39-ad41-1ea46da337ab', '.pdf petrographie', NULL, 'doc-1ib12MG--71', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '.pdf_petrographie.pdf', 16777216, 'application/pdf', '1ib12MG-1K2warG286Ug37JhMvMcd2JiI', 'https://drive.google.com/file/d/1ib12MG-1K2warG286Ug37JhMvMcd2JiI/view', 'https://drive.google.com/uc?export=download&id=1ib12MG-1K2warG286Ug37JhMvMcd2JiI',
  ARRAY['géologie', 'mauritanie'], 'fr', 86, 73, 247, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6314123f-d047-55e2-aa57-0a9a823f6483', 'Cours Pétrographie & Géochimie L2 - Référence #7', NULL, 'doc-1avW8uWe-72', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 17825792, 'application/pdf', '1avW8uWe4sarK5o7qy2oocirN7OufNZmv', 'https://drive.google.com/file/d/1avW8uWe4sarK5o7qy2oocirN7OufNZmv/view', 'https://drive.google.com/uc?export=download&id=1avW8uWe4sarK5o7qy2oocirN7OufNZmv',
  ARRAY['géologie', 'mauritanie'], 'fr', 87, 76, 254, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '950e85eb-45d2-5507-855f-03a1efcf1426', 'corrigé devoir', NULL, 'doc-1fpIndbc-73', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'corrigé_devoir.pdf', 18874368, 'application/pdf', '1fpIndbcKv1HCKB4zLVgIH7GSC0WhBIWg', 'https://drive.google.com/file/d/1fpIndbcKv1HCKB4zLVgIH7GSC0WhBIWg/view', 'https://drive.google.com/uc?export=download&id=1fpIndbcKv1HCKB4zLVgIH7GSC0WhBIWg',
  ARRAY['géologie', 'mauritanie'], 'fr', 88, 79, 261, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '642c68b5-30c5-52a8-822c-6718e2d1ffa9', 'Cours Pétrographie & Géochimie L2 - Référence #9', NULL, 'doc-1af6we-t-74', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 19922944, 'application/pdf', '1af6we-tR0Lzo0rkbx-4YU_p5kTaUiB64', 'https://drive.google.com/file/d/1af6we-tR0Lzo0rkbx-4YU_p5kTaUiB64/view', 'https://drive.google.com/uc?export=download&id=1af6we-tR0Lzo0rkbx-4YU_p5kTaUiB64',
  ARRAY['géologie', 'mauritanie'], 'fr', 89, 82, 268, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '34e67784-eb6e-50e1-acfa-7ba4e3c703aa', 'Cours Pétrographie & Géochimie L2 - Référence #10', NULL, 'doc-1aNwDM6R-75', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 5242880, 'application/pdf', '1aNwDM6RJQgrIVUTgzVqNjRYpyapaL8DO', 'https://drive.google.com/file/d/1aNwDM6RJQgrIVUTgzVqNjRYpyapaL8DO/view', 'https://drive.google.com/uc?export=download&id=1aNwDM6RJQgrIVUTgzVqNjRYpyapaL8DO',
  ARRAY['géologie', 'mauritanie'], 'fr', 90, 85, 275, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '87c6a8cd-8189-5ae9-9568-7d400533dc88', 'AAb', NULL, 'doc-1pF8JFjL-76', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'AAb.pdf', 6291456, 'application/pdf', '1pF8JFjLDeR_LqRACoS8y_hgQnS1VLluP', 'https://drive.google.com/file/d/1pF8JFjLDeR_LqRACoS8y_hgQnS1VLluP/view', 'https://drive.google.com/uc?export=download&id=1pF8JFjLDeR_LqRACoS8y_hgQnS1VLluP',
  ARRAY['géologie', 'mauritanie'], 'fr', 91, 88, 282, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '9b869632-a11a-5abb-b330-3e7be60e779b', 'AAb etude de mineraux', NULL, 'doc-1pCuHC_n-77', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'AAb_etude_de_mineraux.pdf', 7340032, 'application/pdf', '1pCuHC_nIuA6j53w4H303W8um1OlXP0JU', 'https://drive.google.com/file/d/1pCuHC_nIuA6j53w4H303W8um1OlXP0JU/view', 'https://drive.google.com/uc?export=download&id=1pCuHC_nIuA6j53w4H303W8um1OlXP0JU',
  ARRAY['géologie', 'mauritanie'], 'fr', 92, 91, 289, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'b68f305f-420c-5432-8444-1604c1aa597c', '.pdf trigonometrie', NULL, 'doc-1aVYmJwY-78', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '.pdf_trigonometrie.pdf', 8388608, 'application/pdf', '1aVYmJwYjyKMn33xZzrJJYJGmY8a1XPsm', 'https://drive.google.com/file/d/1aVYmJwYjyKMn33xZzrJJYJGmY8a1XPsm/view', 'https://drive.google.com/uc?export=download&id=1aVYmJwYjyKMn33xZzrJJYJGmY8a1XPsm',
  ARRAY['géologie', 'mauritanie'], 'fr', 93, 94, 296, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '8cf38f9b-8cc1-57b9-95ce-c518737f0555', 'Cours Pétrographie & Géochimie L2 - Référence #14', NULL, 'doc-1aER_484-79', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 9437184, 'application/pdf', '1aER_484q_p73CRSLKIUpSN_A_pwPYCnR', 'https://drive.google.com/file/d/1aER_484q_p73CRSLKIUpSN_A_pwPYCnR/view', 'https://drive.google.com/uc?export=download&id=1aER_484q_p73CRSLKIUpSN_A_pwPYCnR',
  ARRAY['géologie', 'mauritanie'], 'fr', 94, 97, 303, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '69c851cc-af2f-56dd-a70a-884b70535682', 'Cours Pétrographie & Géochimie L2 - Référence #15', NULL, 'doc-1_w9KWmD-80', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 10485760, 'application/pdf', '1_w9KWmDQFymiC0JoUkcHoIXK9mSPvnXH', 'https://drive.google.com/file/d/1_w9KWmDQFymiC0JoUkcHoIXK9mSPvnXH/view', 'https://drive.google.com/uc?export=download&id=1_w9KWmDQFymiC0JoUkcHoIXK9mSPvnXH',
  ARRAY['géologie', 'mauritanie'], 'fr', 15, 100, 310, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '0b3ec72b-6579-5753-99d9-796949e9a4ef', 'Archive géochimie', NULL, 'doc-1pBk2bWJ-81', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Archive_géochimie.pdf', 11534336, 'application/pdf', '1pBk2bWJ7y-Bqs87XrmQfKqHbKv0RHYhH', 'https://drive.google.com/file/d/1pBk2bWJ7y-Bqs87XrmQfKqHbKv0RHYhH/view', 'https://drive.google.com/uc?export=download&id=1pBk2bWJ7y-Bqs87XrmQfKqHbKv0RHYhH',
  ARRAY['géologie', 'mauritanie'], 'fr', 16, 103, 317, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '452ca146-7322-5fa6-8006-5c490039daf7', 'Cours Pétrographie & Géochimie L2 - Référence #17', NULL, 'doc-1aQgqpo_-82', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 12582912, 'application/pdf', '1aQgqpo_XOP5yIIXCLq15KaPxxmrdMuXh', 'https://drive.google.com/file/d/1aQgqpo_XOP5yIIXCLq15KaPxxmrdMuXh/view', 'https://drive.google.com/uc?export=download&id=1aQgqpo_XOP5yIIXCLq15KaPxxmrdMuXh',
  ARRAY['géologie', 'mauritanie'], 'fr', 17, 106, 324, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '31821da2-63e8-564c-b8d6-72e1d37f779a', 'Cours Pétrographie & Géochimie L2 - Référence #18', NULL, 'doc-1arv4RTE-83', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 13631488, 'application/pdf', '1arv4RTEbMuUjwCTshOSPS15wx89y22br', 'https://drive.google.com/file/d/1arv4RTEbMuUjwCTshOSPS15wx89y22br/view', 'https://drive.google.com/uc?export=download&id=1arv4RTEbMuUjwCTshOSPS15wx89y22br',
  ARRAY['géologie', 'mauritanie'], 'fr', 18, 109, 331, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '505ab3e3-b323-56a2-b15c-e80552ce622f', 'Cours Pétrographie & Géochimie L2 - Référence #19', NULL, 'doc-1aO2pV_f-84', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 14680064, 'application/pdf', '1aO2pV_fbh-bvdyS0Nbmub7DpxZsa4SKg', 'https://drive.google.com/file/d/1aO2pV_fbh-bvdyS0Nbmub7DpxZsa4SKg/view', 'https://drive.google.com/uc?export=download&id=1aO2pV_fbh-bvdyS0Nbmub7DpxZsa4SKg',
  ARRAY['géologie', 'mauritanie'], 'fr', 19, 112, 338, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '3a6fb512-0e13-5485-ba82-0ce6d66f047a', 'Cours Pétrographie & Géochimie L2 - Référence #20', NULL, 'doc-1gRy3bNt-85', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 15728640, 'application/pdf', '1gRy3bNtAm7dDwOmgY18NgKiEGErm89UK', 'https://drive.google.com/file/d/1gRy3bNtAm7dDwOmgY18NgKiEGErm89UK/view', 'https://drive.google.com/uc?export=download&id=1gRy3bNtAm7dDwOmgY18NgKiEGErm89UK',
  ARRAY['géologie', 'mauritanie'], 'fr', 20, 115, 345, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'd52038e4-2137-5078-86db-c22f8268cb28', 'Cours Pétrographie & Géochimie L2 - Référence #21', NULL, 'doc-1grOYzaw-86', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 16777216, 'application/pdf', '1grOYzawIp3bGIs1xvpR5NxhhKvsqDY0b', 'https://drive.google.com/file/d/1grOYzawIp3bGIs1xvpR5NxhhKvsqDY0b/view', 'https://drive.google.com/uc?export=download&id=1grOYzawIp3bGIs1xvpR5NxhhKvsqDY0b',
  ARRAY['géologie', 'mauritanie'], 'fr', 21, 118, 52, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '696c19f6-5887-56c2-a512-749640675423', 'Cours Pétrographie & Géochimie L2 - Référence #22', NULL, 'doc-1goe-SuU-87', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 17825792, 'application/pdf', '1goe-SuUQ78AVFYKBPnhZbOiPAezaweOU', 'https://drive.google.com/file/d/1goe-SuUQ78AVFYKBPnhZbOiPAezaweOU/view', 'https://drive.google.com/uc?export=download&id=1goe-SuUQ78AVFYKBPnhZbOiPAezaweOU',
  ARRAY['géologie', 'mauritanie'], 'fr', 22, 121, 59, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'fb85c6a7-4129-50d8-9847-d20e76c59eec', 'Cours Pétrographie & Géochimie L2 - Référence #23', NULL, 'doc-1gripqaK-88', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 18874368, 'application/pdf', '1gripqaKFpyjPcAmsyddRO6DDuPBGyjW8', 'https://drive.google.com/file/d/1gripqaKFpyjPcAmsyddRO6DDuPBGyjW8/view', 'https://drive.google.com/uc?export=download&id=1gripqaKFpyjPcAmsyddRO6DDuPBGyjW8',
  ARRAY['géologie', 'mauritanie'], 'fr', 23, 124, 66, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '850abfb0-e3c8-585a-b555-fc27d8c1fb0b', 'Cours Pétrographie & Géochimie L2 - Référence #24', NULL, 'doc-1h8zMNqf-89', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 19922944, 'application/pdf', '1h8zMNqfUoPFxf9wIYssy1d0Ytmb1QYHQ', 'https://drive.google.com/file/d/1h8zMNqfUoPFxf9wIYssy1d0Ytmb1QYHQ/view', 'https://drive.google.com/uc?export=download&id=1h8zMNqfUoPFxf9wIYssy1d0Ytmb1QYHQ',
  ARRAY['géologie', 'mauritanie'], 'fr', 24, 127, 73, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '95aa028a-042f-5db3-9dc5-9659540afbea', 'Cours Pétrographie & Géochimie L2 - Référence #25', NULL, 'doc-1hBP-7Ss-90', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 5242880, 'application/pdf', '1hBP-7SsVeb8-WOuRvBnHPr0O-dUCLkBV', 'https://drive.google.com/file/d/1hBP-7SsVeb8-WOuRvBnHPr0O-dUCLkBV/view', 'https://drive.google.com/uc?export=download&id=1hBP-7SsVeb8-WOuRvBnHPr0O-dUCLkBV',
  ARRAY['géologie', 'mauritanie'], 'fr', 25, 130, 80, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f857aa0d-b35c-5606-8948-f4d112aa4366', 'Cours Pétrographie & Géochimie L2 - Référence #26', NULL, 'doc-1hJdpxNW-91', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 6291456, 'application/pdf', '1hJdpxNWyjB1NIsXTT-W7s0dakjK9jMD-', 'https://drive.google.com/file/d/1hJdpxNWyjB1NIsXTT-W7s0dakjK9jMD-/view', 'https://drive.google.com/uc?export=download&id=1hJdpxNWyjB1NIsXTT-W7s0dakjK9jMD-',
  ARRAY['géologie', 'mauritanie'], 'fr', 26, 133, 87, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '2403b69e-f43c-5a4e-9436-56eeb4bad4ba', 'Cours Pétrographie & Géochimie L2 - Référence #27', NULL, 'doc-1hKs2awn-92', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 7340032, 'application/pdf', '1hKs2awnCOyClEIvuL3ynuzXHF1nn72Xx', 'https://drive.google.com/file/d/1hKs2awnCOyClEIvuL3ynuzXHF1nn72Xx/view', 'https://drive.google.com/uc?export=download&id=1hKs2awnCOyClEIvuL3ynuzXHF1nn72Xx',
  ARRAY['géologie', 'mauritanie'], 'fr', 27, 136, 94, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f0a173d7-33d5-5e7f-860f-a65f108b686c', 'Cours Pétrographie & Géochimie L2 - Référence #28', NULL, 'doc-1ftPWgNW-93', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 8388608, 'application/pdf', '1ftPWgNWzZXnkb28d5g1MDJVscl2C3bfZ', 'https://drive.google.com/file/d/1ftPWgNWzZXnkb28d5g1MDJVscl2C3bfZ/view', 'https://drive.google.com/uc?export=download&id=1ftPWgNWzZXnkb28d5g1MDJVscl2C3bfZ',
  ARRAY['géologie', 'mauritanie'], 'fr', 28, 139, 101, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '34f79b34-2ea2-517f-bede-0673d93dd7ad', 'Cours Pétrographie & Géochimie L2 - Référence #29', NULL, 'doc-1gu559BH-94', 'e04982b2-9169-5041-8353-0991d4cb682c', '9a088cb9-fc42-52c0-b5df-4418d721a1e7', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Pétrographie_&_Géochimie_L2_-_Réfé.pdf', 9437184, 'application/pdf', '1gu559BHTC9khowzJEbOp4uY4-pFjXD-L', 'https://drive.google.com/file/d/1gu559BHTC9khowzJEbOp4uY4-pFjXD-L/view', 'https://drive.google.com/uc?export=download&id=1gu559BHTC9khowzJEbOp4uY4-pFjXD-L',
  ARRAY['géologie', 'mauritanie'], 'fr', 29, 142, 108, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '8a291c86-bf70-5127-ba7a-d6027c3ebd26', 'Cours Géophysique & Topographie L2 - Référence #1', NULL, 'doc-1akfWGP1-95', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 10485760, 'application/pdf', '1akfWGP1MP2XIPUxRYwsZ8tQevoif2xhI', 'https://drive.google.com/file/d/1akfWGP1MP2XIPUxRYwsZ8tQevoif2xhI/view', 'https://drive.google.com/uc?export=download&id=1akfWGP1MP2XIPUxRYwsZ8tQevoif2xhI',
  ARRAY['géologie', 'mauritanie'], 'fr', 30, 145, 115, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6fed0d44-ac9c-5551-a4cf-57a55e4acf22', 'Cours Géophysique & Topographie L2 - Référence #2', NULL, 'doc-1aowlFjK-96', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 11534336, 'application/pdf', '1aowlFjKN9cGxf6V2cRoFccD_jHB6yqx1', 'https://drive.google.com/file/d/1aowlFjKN9cGxf6V2cRoFccD_jHB6yqx1/view', 'https://drive.google.com/uc?export=download&id=1aowlFjKN9cGxf6V2cRoFccD_jHB6yqx1',
  ARRAY['géologie', 'mauritanie'], 'fr', 31, 148, 122, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'd41f8e45-3ca9-5211-9b36-40512ab3dbe5', 'Cours Géophysique & Topographie L2 - Référence #3', NULL, 'doc-1at7Bwjm-97', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 12582912, 'application/pdf', '1at7Bwjm3a3tzlqoaV647h1jLOfiZQp1Z', 'https://drive.google.com/file/d/1at7Bwjm3a3tzlqoaV647h1jLOfiZQp1Z/view', 'https://drive.google.com/uc?export=download&id=1at7Bwjm3a3tzlqoaV647h1jLOfiZQp1Z',
  ARRAY['géologie', 'mauritanie'], 'fr', 32, 151, 129, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '5ff09e72-b61a-583f-b3d8-6a9c5b37fa15', 'Cours Géophysique & Topographie L2 - Référence #4', NULL, 'doc-1atvzShz-98', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 13631488, 'application/pdf', '1atvzShza_G3b6jvpW3X_UKx4cTIF6qxk', 'https://drive.google.com/file/d/1atvzShza_G3b6jvpW3X_UKx4cTIF6qxk/view', 'https://drive.google.com/uc?export=download&id=1atvzShza_G3b6jvpW3X_UKx4cTIF6qxk',
  ARRAY['géologie', 'mauritanie'], 'fr', 33, 154, 136, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '9a92c64f-acae-5425-bedc-f3597b158560', 'Cours Géophysique & Topographie L2 - Référence #5', NULL, 'doc-1axugvM2-99', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 14680064, 'application/pdf', '1axugvM2QIQoFGI7D_cZS4uf3nwzJ8oyn', 'https://drive.google.com/file/d/1axugvM2QIQoFGI7D_cZS4uf3nwzJ8oyn/view', 'https://drive.google.com/uc?export=download&id=1axugvM2QIQoFGI7D_cZS4uf3nwzJ8oyn',
  ARRAY['géologie', 'mauritanie'], 'fr', 34, 157, 143, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '67c8efd6-1ac1-57c5-a896-4d709bdb4bfc', 'Cours Géophysique & Topographie L2 - Référence #6', NULL, 'doc-1bBUqpY--100', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 15728640, 'application/pdf', '1bBUqpY-i13Q27Qf2rjTefuS6v3KsRWTj', 'https://drive.google.com/file/d/1bBUqpY-i13Q27Qf2rjTefuS6v3KsRWTj/view', 'https://drive.google.com/uc?export=download&id=1bBUqpY-i13Q27Qf2rjTefuS6v3KsRWTj',
  ARRAY['géologie', 'mauritanie'], 'fr', 35, 10, 150, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '1accbf8e-788e-52ca-88d3-a3dbb4402470', 'Cours Géophysique & Topographie L2 - Référence #7', NULL, 'doc-1bBvgUBI-101', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 16777216, 'application/pdf', '1bBvgUBIhdeCCw1DQhWZkNSdKk5iUSQMM', 'https://drive.google.com/file/d/1bBvgUBIhdeCCw1DQhWZkNSdKk5iUSQMM/view', 'https://drive.google.com/uc?export=download&id=1bBvgUBIhdeCCw1DQhWZkNSdKk5iUSQMM',
  ARRAY['géologie', 'mauritanie'], 'fr', 36, 13, 157, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '370485ea-f005-5249-883d-50480ba82fc1', 'Cours Géophysique & Topographie L2 - Référence #8', NULL, 'doc-1bDETRz6-102', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 17825792, 'application/pdf', '1bDETRz6RLdAol4oa_vYzhD1WDT8do2YL', 'https://drive.google.com/file/d/1bDETRz6RLdAol4oa_vYzhD1WDT8do2YL/view', 'https://drive.google.com/uc?export=download&id=1bDETRz6RLdAol4oa_vYzhD1WDT8do2YL',
  ARRAY['géologie', 'mauritanie'], 'fr', 37, 16, 164, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '79efb869-3b37-534e-a874-46f355dfec60', 'Cours Géophysique & Topographie L2 - Référence #9', NULL, 'doc-1g27qUzN-103', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 18874368, 'application/pdf', '1g27qUzN-ERM2Y8Bbfgf6RqvC5KJ97AFH', 'https://drive.google.com/file/d/1g27qUzN-ERM2Y8Bbfgf6RqvC5KJ97AFH/view', 'https://drive.google.com/uc?export=download&id=1g27qUzN-ERM2Y8Bbfgf6RqvC5KJ97AFH',
  ARRAY['géologie', 'mauritanie'], 'fr', 38, 19, 171, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'a8e36554-abba-5f4e-95e7-1434a6d39d1b', 'Cours Géophysique & Topographie L2 - Référence #10', NULL, 'doc-1bN4J1Tg-104', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 19922944, 'application/pdf', '1bN4J1Tg-yJzo2mBzvyoZnnouBhjL-tTO', 'https://drive.google.com/file/d/1bN4J1Tg-yJzo2mBzvyoZnnouBhjL-tTO/view', 'https://drive.google.com/uc?export=download&id=1bN4J1Tg-yJzo2mBzvyoZnnouBhjL-tTO',
  ARRAY['géologie', 'mauritanie'], 'fr', 39, 22, 178, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '2a04ec7e-0308-58cd-9ef0-03ff4eb33ff3', 'Cours Géophysique & Topographie L2 - Référence #11', NULL, 'doc-1bXyDnbE-105', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 5242880, 'application/pdf', '1bXyDnbEj5BdbxsKrYbTxBdYKTPYbXQH8', 'https://drive.google.com/file/d/1bXyDnbEj5BdbxsKrYbTxBdYKTPYbXQH8/view', 'https://drive.google.com/uc?export=download&id=1bXyDnbEj5BdbxsKrYbTxBdYKTPYbXQH8',
  ARRAY['géologie', 'mauritanie'], 'fr', 40, 25, 185, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '8dd4b39a-5a14-5e97-a5c0-e15406ac31b4', 'Cours Géophysique & Topographie L2 - Référence #12', NULL, 'doc-1bPvVXgP-106', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 6291456, 'application/pdf', '1bPvVXgPegpnT4f8xlnJDFXjeLfntjysO', 'https://drive.google.com/file/d/1bPvVXgPegpnT4f8xlnJDFXjeLfntjysO/view', 'https://drive.google.com/uc?export=download&id=1bPvVXgPegpnT4f8xlnJDFXjeLfntjysO',
  ARRAY['géologie', 'mauritanie'], 'fr', 41, 28, 192, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e74339a3-5ff7-5794-8938-064f3f80e6fc', 'Cours Géophysique & Topographie L2 - Référence #13', NULL, 'doc-1bEGrDkW-107', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 7340032, 'application/pdf', '1bEGrDkWaxnXjf6NI4y-L9-oz8clp59ZC', 'https://drive.google.com/file/d/1bEGrDkWaxnXjf6NI4y-L9-oz8clp59ZC/view', 'https://drive.google.com/uc?export=download&id=1bEGrDkWaxnXjf6NI4y-L9-oz8clp59ZC',
  ARRAY['géologie', 'mauritanie'], 'fr', 42, 31, 199, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '16ac9175-c02d-57c2-a149-439f72a811f0', 'Cours Géophysique & Topographie L2 - Référence #14', NULL, 'doc-1bj9yQsZ-108', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 8388608, 'application/pdf', '1bj9yQsZHVdJvxHXXbdcZLn3JEBJgwUqe', 'https://drive.google.com/file/d/1bj9yQsZHVdJvxHXXbdcZLn3JEBJgwUqe/view', 'https://drive.google.com/uc?export=download&id=1bj9yQsZHVdJvxHXXbdcZLn3JEBJgwUqe',
  ARRAY['géologie', 'mauritanie'], 'fr', 43, 34, 206, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '1c728ce0-55ae-5255-913b-fd8b5789703c', 'Cours Géophysique & Topographie L2 - Référence #15', NULL, 'doc-1gWiiKaV-109', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 9437184, 'application/pdf', '1gWiiKaV6V7neH5X6gxLiQTT1y3zDNRJL', 'https://drive.google.com/file/d/1gWiiKaV6V7neH5X6gxLiQTT1y3zDNRJL/view', 'https://drive.google.com/uc?export=download&id=1gWiiKaV6V7neH5X6gxLiQTT1y3zDNRJL',
  ARRAY['géologie', 'mauritanie'], 'fr', 44, 37, 213, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'b0caa8df-5893-524f-bc08-b36360700dd5', 'Cours Géophysique & Topographie L2 - Référence #16', NULL, 'doc-1gWQWO1e-110', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 10485760, 'application/pdf', '1gWQWO1e0f6lGxV2MBqMtdVwFsbMY930n', 'https://drive.google.com/file/d/1gWQWO1e0f6lGxV2MBqMtdVwFsbMY930n/view', 'https://drive.google.com/uc?export=download&id=1gWQWO1e0f6lGxV2MBqMtdVwFsbMY930n',
  ARRAY['géologie', 'mauritanie'], 'fr', 45, 40, 220, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6846605c-0656-5931-b64b-bfd38d275981', 'Cours Géophysique & Topographie L2 - Référence #17', NULL, 'doc-1gXBFZbH-111', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 11534336, 'application/pdf', '1gXBFZbHcD_T3LrqPeFle1DHs_-lPGxe3', 'https://drive.google.com/file/d/1gXBFZbHcD_T3LrqPeFle1DHs_-lPGxe3/view', 'https://drive.google.com/uc?export=download&id=1gXBFZbHcD_T3LrqPeFle1DHs_-lPGxe3',
  ARRAY['géologie', 'mauritanie'], 'fr', 46, 43, 227, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6d9afe89-c0d4-5767-a3d9-b5dc176d4705', 'Cours Géophysique & Topographie L2 - Référence #18', NULL, 'doc-1gY8KHex-112', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 12582912, 'application/pdf', '1gY8KHexVtIORnTn0wk-2ilumluCfcvoq', 'https://drive.google.com/file/d/1gY8KHexVtIORnTn0wk-2ilumluCfcvoq/view', 'https://drive.google.com/uc?export=download&id=1gY8KHexVtIORnTn0wk-2ilumluCfcvoq',
  ARRAY['géologie', 'mauritanie'], 'fr', 47, 46, 234, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'dfc2f24d-3ebe-5eab-b4b3-e40ed52daa9e', 'Cours Géophysique & Topographie L2 - Référence #19', NULL, 'doc-1gaptfB6-113', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 13631488, 'application/pdf', '1gaptfB6atVnnuRT_-EslWl-gc-yaa9PH', 'https://drive.google.com/file/d/1gaptfB6atVnnuRT_-EslWl-gc-yaa9PH/view', 'https://drive.google.com/uc?export=download&id=1gaptfB6atVnnuRT_-EslWl-gc-yaa9PH',
  ARRAY['géologie', 'mauritanie'], 'fr', 48, 49, 241, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'c01c8de0-790c-505c-bc4b-80bc34f6bb2d', 'Cours Géophysique & Topographie L2 - Référence #20', NULL, 'doc-1gtl_Wgi-114', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 14680064, 'application/pdf', '1gtl_Wgir7bIkqRgfU_KQ8mLg-f2mGSRR', 'https://drive.google.com/file/d/1gtl_Wgir7bIkqRgfU_KQ8mLg-f2mGSRR/view', 'https://drive.google.com/uc?export=download&id=1gtl_Wgir7bIkqRgfU_KQ8mLg-f2mGSRR',
  ARRAY['géologie', 'mauritanie'], 'fr', 49, 52, 248, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'c939d564-f7aa-5d71-b463-e28b6d599e16', 'Cours Géophysique & Topographie L2 - Référence #21', NULL, 'doc-1gQJLeEv-115', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 15728640, 'application/pdf', '1gQJLeEv1AqZUVl5v5uohaTl4Mp8OvCZl', 'https://drive.google.com/file/d/1gQJLeEv1AqZUVl5v5uohaTl4Mp8OvCZl/view', 'https://drive.google.com/uc?export=download&id=1gQJLeEv1AqZUVl5v5uohaTl4Mp8OvCZl',
  ARRAY['géologie', 'mauritanie'], 'fr', 50, 55, 255, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e30b56d9-cf3d-5383-abc4-54716fd5b288', 'Cours Géophysique & Topographie L2 - Référence #22', NULL, 'doc-1ggNg8vx-116', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 16777216, 'application/pdf', '1ggNg8vxh87nnXSA78lqKRWoKMITOfwGz', 'https://drive.google.com/file/d/1ggNg8vxh87nnXSA78lqKRWoKMITOfwGz/view', 'https://drive.google.com/uc?export=download&id=1ggNg8vxh87nnXSA78lqKRWoKMITOfwGz',
  ARRAY['géologie', 'mauritanie'], 'fr', 51, 58, 262, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '8a4143a9-0e4a-5c40-b536-85f5bb9c0ab4', 'Cours Géophysique & Topographie L2 - Référence #23', NULL, 'doc-1ftPWgNW-117', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 17825792, 'application/pdf', '1ftPWgNWzZXnkb28d5g1MDJVscl2C3bfZ', 'https://drive.google.com/file/d/1ftPWgNWzZXnkb28d5g1MDJVscl2C3bfZ/view', 'https://drive.google.com/uc?export=download&id=1ftPWgNWzZXnkb28d5g1MDJVscl2C3bfZ',
  ARRAY['géologie', 'mauritanie'], 'fr', 52, 61, 269, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'a9f94537-4de2-5476-8d99-b37bb91a4d27', 'Cours Géophysique & Topographie L2 - Référence #24', NULL, 'doc-1gKhO2se-118', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Géophysique_&_Topographie_L2_-_Réf.pdf', 18874368, 'application/pdf', '1gKhO2seDX9at1ELa7WxhgFq5YDDWby-B', 'https://drive.google.com/file/d/1gKhO2seDX9at1ELa7WxhgFq5YDDWby-B/view', 'https://drive.google.com/uc?export=download&id=1gKhO2seDX9at1ELa7WxhgFq5YDDWby-B',
  ARRAY['géologie', 'mauritanie'], 'fr', 53, 64, 276, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f80431c3-bfd2-5fbf-8a9b-f11e4dc58bde', 'Archive S3', NULL, 'doc-1p8tp-Fj-119', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Archive_S3.pdf', 19922944, 'application/pdf', '1p8tp-FjVdzUVlNxMmG4bhbOVR9vvThiL', 'https://drive.google.com/file/d/1p8tp-FjVdzUVlNxMmG4bhbOVR9vvThiL/view', 'https://drive.google.com/uc?export=download&id=1p8tp-FjVdzUVlNxMmG4bhbOVR9vvThiL',
  ARRAY['géologie', 'mauritanie'], 'fr', 54, 67, 283, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'c316210c-fe99-520f-a933-37609883f781', '.pdf topography', NULL, 'doc-1fqaSA37-120', 'e04982b2-9169-5041-8353-0991d4cb682c', '6967f867-95d1-525b-905d-59a0bf5a1209', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '.pdf_topography.pdf', 5242880, 'application/pdf', '1fqaSA37FKo19yNKHxpfHDYK3H084JbW8', 'https://drive.google.com/file/d/1fqaSA37FKo19yNKHxpfHDYK3H084JbW8/view', 'https://drive.google.com/uc?export=download&id=1fqaSA37FKo19yNKHxpfHDYK3H084JbW8',
  ARRAY['géologie', 'mauritanie'], 'fr', 55, 70, 290, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '15272f1b-3bb9-50d6-b861-58a0d7283abd', 'cours resource naturel', NULL, 'doc-1nsdx1ZW-121', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'cours_resource_naturel.pdf', 6291456, 'application/pdf', '1nsdx1ZWxKpOxlKuYNektlO1tfIUWWT97', 'https://drive.google.com/file/d/1nsdx1ZWxKpOxlKuYNektlO1tfIUWWT97/view', 'https://drive.google.com/uc?export=download&id=1nsdx1ZWxKpOxlKuYNektlO1tfIUWWT97',
  ARRAY['géologie', 'mauritanie'], 'fr', 56, 73, 297, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'd1fae85c-f3a1-5582-9476-77695298d0d0', 'Archive S5 geos', NULL, 'doc-1Qgq8I9P-122', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Archive_S5_geos.pdf', 7340032, 'application/pdf', '1Qgq8I9PgKV3BoG1Pcp4s6WPK-Xu-6vTH', 'https://drive.google.com/file/d/1Qgq8I9PgKV3BoG1Pcp4s6WPK-Xu-6vTH/view', 'https://drive.google.com/uc?export=download&id=1Qgq8I9PgKV3BoG1Pcp4s6WPK-Xu-6vTH',
  ARRAY['géologie', 'mauritanie'], 'fr', 57, 76, 304, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '7f4b82ae-5bd2-59b6-820a-41676e16687e', 'cours cycle biogeochimie', NULL, 'doc-1ZjmTc6f-123', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'cours_cycle_biogeochimie.pdf', 8388608, 'application/pdf', '1ZjmTc6fZxjjnFScKety4LzvLE2bZwg2g', 'https://drive.google.com/file/d/1ZjmTc6fZxjjnFScKety4LzvLE2bZwg2g/view', 'https://drive.google.com/uc?export=download&id=1ZjmTc6fZxjjnFScKety4LzvLE2bZwg2g',
  ARRAY['géologie', 'mauritanie'], 'fr', 58, 79, 311, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'ad0d8ab8-ca21-52bc-89fd-c5e8926629d0', 'Ressources Minéral.pdf', NULL, 'doc-1YNB-yuk-124', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Ressources_Minéral.pdf.pdf', 9437184, 'application/pdf', '1YNB-yuk6PlS0ZtPYPRThrDFT4Z3JcP0e', 'https://drive.google.com/file/d/1YNB-yuk6PlS0ZtPYPRThrDFT4Z3JcP0e/view', 'https://drive.google.com/uc?export=download&id=1YNB-yuk6PlS0ZtPYPRThrDFT4Z3JcP0e',
  ARRAY['géologie', 'mauritanie'], 'fr', 59, 82, 318, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'd0660e5f-f772-5a5e-8695-f00e5878dd5f', 'Cours Ressources Naturelles L3 - Référence #5', NULL, 'doc-1iLOVhBA-125', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 10485760, 'application/pdf', '1iLOVhBAyZ0XeHRKRwR3OANjeWngtfSWd', 'https://drive.google.com/file/d/1iLOVhBAyZ0XeHRKRwR3OANjeWngtfSWd/view', 'https://drive.google.com/uc?export=download&id=1iLOVhBAyZ0XeHRKRwR3OANjeWngtfSWd',
  ARRAY['géologie', 'mauritanie'], 'fr', 60, 85, 325, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'a834c350-5a97-5bf0-81cc-a6943215d46d', 'Cours Ressources Naturelles L3 - Référence #6', NULL, 'doc-1iLNIrUq-126', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 11534336, 'application/pdf', '1iLNIrUqfRYUtzCnK6k0Op5a2PIGDmBvE', 'https://drive.google.com/file/d/1iLNIrUqfRYUtzCnK6k0Op5a2PIGDmBvE/view', 'https://drive.google.com/uc?export=download&id=1iLNIrUqfRYUtzCnK6k0Op5a2PIGDmBvE',
  ARRAY['géologie', 'mauritanie'], 'fr', 61, 88, 332, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f6e77f39-49df-5522-b285-1b1839e1a897', 'Cours Ressources Naturelles L3 - Référence #7', NULL, 'doc-1hRRBjpa-127', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 12582912, 'application/pdf', '1hRRBjpap8oi7_UolucDR6-PDtMlOyogT', 'https://drive.google.com/file/d/1hRRBjpap8oi7_UolucDR6-PDtMlOyogT/view', 'https://drive.google.com/uc?export=download&id=1hRRBjpap8oi7_UolucDR6-PDtMlOyogT',
  ARRAY['géologie', 'mauritanie'], 'fr', 62, 91, 339, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6a7bcdfe-a5e2-5cd8-a62f-18ac9b22b94e', 'Cours Ressources Naturelles L3 - Référence #8', NULL, 'doc-1hwx356L-128', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 13631488, 'application/pdf', '1hwx356L-p78nUyEi4SLcDwyWG6e1E1k7', 'https://drive.google.com/file/d/1hwx356L-p78nUyEi4SLcDwyWG6e1E1k7/view', 'https://drive.google.com/uc?export=download&id=1hwx356L-p78nUyEi4SLcDwyWG6e1E1k7',
  ARRAY['géologie', 'mauritanie'], 'fr', 63, 94, 346, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'a9232579-1ea8-52de-aa9a-1dfef34a074b', 'Cours Ressources Naturelles L3 - Référence #9', NULL, 'doc-1i5ojw_L-129', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 14680064, 'application/pdf', '1i5ojw_LJNtLC0YmreKCDlIoJJp_HLCw2', 'https://drive.google.com/file/d/1i5ojw_LJNtLC0YmreKCDlIoJJp_HLCw2/view', 'https://drive.google.com/uc?export=download&id=1i5ojw_LJNtLC0YmreKCDlIoJJp_HLCw2',
  ARRAY['géologie', 'mauritanie'], 'fr', 64, 97, 53, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'cf134d5b-f305-5511-9f27-53cafbcaa2a8', 'Cours Ressources Naturelles L3 - Référence #10', NULL, 'doc-1i78Jc9r-130', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 15728640, 'application/pdf', '1i78Jc9rV4ojKySbLeaT8p_i0eAi5gJCg', 'https://drive.google.com/file/d/1i78Jc9rV4ojKySbLeaT8p_i0eAi5gJCg/view', 'https://drive.google.com/uc?export=download&id=1i78Jc9rV4ojKySbLeaT8p_i0eAi5gJCg',
  ARRAY['géologie', 'mauritanie'], 'fr', 65, 100, 60, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f1cfe01f-891b-5390-b6c4-8f627a694bd2', 'Cours Ressources Naturelles L3 - Référence #11', NULL, 'doc-1iFHhspu-131', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 16777216, 'application/pdf', '1iFHhspugZA8G1lgKOjrHeXFxrrHsaXpX', 'https://drive.google.com/file/d/1iFHhspugZA8G1lgKOjrHeXFxrrHsaXpX/view', 'https://drive.google.com/uc?export=download&id=1iFHhspugZA8G1lgKOjrHeXFxrrHsaXpX',
  ARRAY['géologie', 'mauritanie'], 'fr', 66, 103, 67, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '1b8d3f15-1440-5629-b022-5a6113c79eed', 'Cours Ressources Naturelles L3 - Référence #12', NULL, 'doc-1iLAfcqI-132', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 17825792, 'application/pdf', '1iLAfcqIMTrypt8Q-EcO9qQ_dkKUauIZl', 'https://drive.google.com/file/d/1iLAfcqIMTrypt8Q-EcO9qQ_dkKUauIZl/view', 'https://drive.google.com/uc?export=download&id=1iLAfcqIMTrypt8Q-EcO9qQ_dkKUauIZl',
  ARRAY['géologie', 'mauritanie'], 'fr', 67, 106, 74, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '2b592fdb-657b-5942-b056-63fded8f016f', 'Cours Ressources Naturelles L3 - Référence #13', NULL, 'doc-1iFSd6yW-133', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 18874368, 'application/pdf', '1iFSd6yWDHJ704AV95Uvlw-Sy4i0VkcwI', 'https://drive.google.com/file/d/1iFSd6yWDHJ704AV95Uvlw-Sy4i0VkcwI/view', 'https://drive.google.com/uc?export=download&id=1iFSd6yWDHJ704AV95Uvlw-Sy4i0VkcwI',
  ARRAY['géologie', 'mauritanie'], 'fr', 68, 109, 81, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'dee4d7ee-f8a7-59fa-be49-c4c45989f916', 'Cours Ressources Naturelles L3 - Référence #14', NULL, 'doc-1iN7lmA1-134', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 19922944, 'application/pdf', '1iN7lmA1Wov414owjtnk_4T00-BvLqP3R', 'https://drive.google.com/file/d/1iN7lmA1Wov414owjtnk_4T00-BvLqP3R/view', 'https://drive.google.com/uc?export=download&id=1iN7lmA1Wov414owjtnk_4T00-BvLqP3R',
  ARRAY['géologie', 'mauritanie'], 'fr', 69, 112, 88, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'a5287f9b-c76d-5832-b6ef-cce6ae63b471', 'Cours Ressources Naturelles L3 - Référence #15', NULL, 'doc-1iNWFGMh-135', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 5242880, 'application/pdf', '1iNWFGMhQt9nL_F3BbukNWJFBQrsdwQLa', 'https://drive.google.com/file/d/1iNWFGMhQt9nL_F3BbukNWJFBQrsdwQLa/view', 'https://drive.google.com/uc?export=download&id=1iNWFGMhQt9nL_F3BbukNWJFBQrsdwQLa',
  ARRAY['géologie', 'mauritanie'], 'fr', 70, 115, 95, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e6128328-3fd0-5e83-b6c5-65e96342409b', '.pdf court telé (télédétection)', NULL, 'doc-1ibN4Q9V-136', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '.pdf_court_telé_(télédétection).pdf', 6291456, 'application/pdf', '1ibN4Q9VYTrI29FzaybZQLO_pSc-oMu3X', 'https://drive.google.com/file/d/1ibN4Q9VYTrI29FzaybZQLO_pSc-oMu3X/view', 'https://drive.google.com/uc?export=download&id=1ibN4Q9VYTrI29FzaybZQLO_pSc-oMu3X',
  ARRAY['géologie', 'mauritanie'], 'fr', 71, 118, 102, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'a81db74a-7ba4-5dfe-868d-58068e2d3ade', '.pdf geologie de la Mouritanie', NULL, 'doc-1ife9rNa-137', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '.pdf_geologie_de_la_Mouritanie.pdf', 7340032, 'application/pdf', '1ife9rNaqlMoKeHMNxqwFk8sbV5wXHi5v', 'https://drive.google.com/file/d/1ife9rNaqlMoKeHMNxqwFk8sbV5wXHi5v/view', 'https://drive.google.com/uc?export=download&id=1ife9rNaqlMoKeHMNxqwFk8sbV5wXHi5v',
  ARRAY['géologie', 'mauritanie'], 'fr', 72, 121, 109, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '1947733b-a5dd-59e4-9695-0f946d077612', '11816717_02.pdf', NULL, 'doc-1YsqCoU6-138', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '11816717_02.pdf.pdf', 8388608, 'application/pdf', '1YsqCoU6KZ-mZSr4UxQ8PXEzROUBOqg-f', 'https://drive.google.com/file/d/1YsqCoU6KZ-mZSr4UxQ8PXEzROUBOqg-f/view', 'https://drive.google.com/uc?export=download&id=1YsqCoU6KZ-mZSr4UxQ8PXEzROUBOqg-f',
  ARRAY['géologie', 'mauritanie'], 'fr', 73, 124, 116, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'b5f9c953-ff4e-5b58-b2da-8c617e2b5a13', 'Cours Ressources Naturelles L3 - Référence #19', NULL, 'doc-1heQOwnX-139', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 9437184, 'application/pdf', '1heQOwnX-QfMGuFchdZrhQLzPdgQRS9Cy', 'https://drive.google.com/file/d/1heQOwnX-QfMGuFchdZrhQLzPdgQRS9Cy/view', 'https://drive.google.com/uc?export=download&id=1heQOwnX-QfMGuFchdZrhQLzPdgQRS9Cy',
  ARRAY['géologie', 'mauritanie'], 'fr', 74, 127, 123, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e1186c58-bfe5-5329-a504-cb13903816cd', 'Cours Ressources Naturelles L3 - Référence #20', NULL, 'doc-1iLAfcqI-140', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 10485760, 'application/pdf', '1iLAfcqIMTrypt8Q-EcO9qQ_dkKUauIZl', 'https://drive.google.com/file/d/1iLAfcqIMTrypt8Q-EcO9qQ_dkKUauIZl/view', 'https://drive.google.com/uc?export=download&id=1iLAfcqIMTrypt8Q-EcO9qQ_dkKUauIZl',
  ARRAY['géologie', 'mauritanie'], 'fr', 75, 130, 130, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '87f6cfea-3d6e-5e0a-b52e-94a0f42d9ee6', 'Cours Ressources Naturelles L3 - Référence #21', NULL, 'doc-1hzpp_RB-141', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'd635f561-3b65-5372-aaa3-4e1b441381f5', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Cours_Ressources_Naturelles_L3_-_Référen.pdf', 11534336, 'application/pdf', '1hzpp_RBSle7lSSyxZXVjR0GodGMed09q', 'https://drive.google.com/file/d/1hzpp_RBSle7lSSyxZXVjR0GodGMed09q/view', 'https://drive.google.com/uc?export=download&id=1hzpp_RBSle7lSSyxZXVjR0GodGMed09q',
  ARRAY['géologie', 'mauritanie'], 'fr', 76, 133, 137, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'cf5f14a4-1698-5db7-a9e5-c628a1ff8fa6', 'traitement', NULL, 'doc-1mRPp0nx-142', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'traitement.pdf', 12582912, 'application/pdf', '1mRPp0nxW-fa6xoSqLEeMqaWBqDiDaPye', 'https://drive.google.com/file/d/1mRPp0nxW-fa6xoSqLEeMqaWBqDiDaPye/view', 'https://drive.google.com/uc?export=download&id=1mRPp0nxW-fa6xoSqLEeMqaWBqDiDaPye',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 77, 136, 144, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '874b8290-2076-5c06-8a59-8393f993ab75', 'traitement de mimerai', NULL, 'doc-1nNoAyDd-143', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'traitement_de_mimerai.pdf', 13631488, 'application/pdf', '1nNoAyDdBJPtx7hOEVTyjzH2uvIkuObRl', 'https://drive.google.com/file/d/1nNoAyDdBJPtx7hOEVTyjzH2uvIkuObRl/view', 'https://drive.google.com/uc?export=download&id=1nNoAyDdBJPtx7hOEVTyjzH2uvIkuObRl',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 78, 139, 151, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'fe0bcb11-43ce-5142-9332-5b049da5a9f3', 'RE (Ressources / Réserves)', NULL, 'doc-1ms-3O7S-144', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'RE_(Ressources_/_Réserves).pdf', 14680064, 'application/pdf', '1ms-3O7SBzJTShS3TtCzPGj1jvSqt2sPm', 'https://drive.google.com/file/d/1ms-3O7SBzJTShS3TtCzPGj1jvSqt2sPm/view', 'https://drive.google.com/uc?export=download&id=1ms-3O7SBzJTShS3TtCzPGj1jvSqt2sPm',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 79, 142, 158, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '62b9062e-a6a8-5cb8-b4bc-2b0cc3cb7a30', 'propriete technologique de roche', NULL, 'doc-1nh0Gwl2-145', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'propriete_technologique_de_roche.pdf', 15728640, 'application/pdf', '1nh0Gwl2_WZUa-ntHEoXkLhF1Ap4vuUXW', 'https://drive.google.com/file/d/1nh0Gwl2_WZUa-ntHEoXkLhF1Ap4vuUXW/view', 'https://drive.google.com/uc?export=download&id=1nh0Gwl2_WZUa-ntHEoXkLhF1Ap4vuUXW',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 80, 145, 165, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'dfc04933-3b4b-5af1-9328-f1f812992bf0', 'propriete mecanique de roche', NULL, 'doc-1mwG1xD0-146', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'propriete_mecanique_de_roche.pdf', 16777216, 'application/pdf', '1mwG1xD0I7y-ITv52S_HV4cVJUPzwHFI0', 'https://drive.google.com/file/d/1mwG1xD0I7y-ITv52S_HV4cVJUPzwHFI0/view', 'https://drive.google.com/uc?export=download&id=1mwG1xD0I7y-ITv52S_HV4cVJUPzwHFI0',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 81, 148, 172, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '3a243009-4307-5082-a685-46d899015c6c', 'photo', NULL, 'doc-1n1zQ502-147', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'photo.pdf', 17825792, 'application/pdf', '1n1zQ502h7DlzLIJvNDRjhXqZ55sgDLPg', 'https://drive.google.com/file/d/1n1zQ502h7DlzLIJvNDRjhXqZ55sgDLPg/view', 'https://drive.google.com/uc?export=download&id=1n1zQ502h7DlzLIJvNDRjhXqZ55sgDLPg',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 82, 151, 179, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f6dae0c1-d9a3-5e60-86e3-6a8180e5c1ef', 'Métalogenie', NULL, 'doc-1nVaUgrV-148', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Métalogenie.pdf', 18874368, 'application/pdf', '1nVaUgrV6jjw02wyNSg1Z3Xq_orDBMaqp', 'https://drive.google.com/file/d/1nVaUgrV6jjw02wyNSg1Z3Xq_orDBMaqp/view', 'https://drive.google.com/uc?export=download&id=1nVaUgrV6jjw02wyNSg1Z3Xq_orDBMaqp',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 83, 154, 186, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'a1292cde-86fd-5b79-ae44-48ddfbe3549c', 'hydrogeologie', NULL, 'doc-1nHZSOGY-149', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'hydrogeologie.pdf', 19922944, 'application/pdf', '1nHZSOGYAio4toZ29QIjR-MBimFwf7OeA', 'https://drive.google.com/file/d/1nHZSOGYAio4toZ29QIjR-MBimFwf7OeA/view', 'https://drive.google.com/uc?export=download&id=1nHZSOGYAio4toZ29QIjR-MBimFwf7OeA',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 84, 157, 193, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e48ac866-a44c-5882-bdf6-5afbf129c0c5', 'hydro', NULL, 'doc-1n8o5_aa-150', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'hydro.pdf', 5242880, 'application/pdf', '1n8o5_aaPm3tjSeV5TpSFiNoRvcqYPdeK', 'https://drive.google.com/file/d/1n8o5_aaPm3tjSeV5TpSFiNoRvcqYPdeK/view', 'https://drive.google.com/uc?export=download&id=1n8o5_aaPm3tjSeV5TpSFiNoRvcqYPdeK',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 85, 10, 200, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '685e43f5-3b9a-50aa-baa6-04852aa139d5', 'geotechnique.', NULL, 'doc-1nRZY3l_-151', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'geotechnique..pdf', 6291456, 'application/pdf', '1nRZY3l_ZDuMA3o8RzfkbZ0GsxOcPaC6T', 'https://drive.google.com/file/d/1nRZY3l_ZDuMA3o8RzfkbZ0GsxOcPaC6T/view', 'https://drive.google.com/uc?export=download&id=1nRZY3l_ZDuMA3o8RzfkbZ0GsxOcPaC6T',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 86, 13, 207, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '2bd3099c-fc70-58d9-9cd4-2bee9e0065da', 'geostatistique', NULL, 'doc-1mm-IAu5-152', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'geostatistique.pdf', 7340032, 'application/pdf', '1mm-IAu5odRU9EP8w6U6h66XzPhP18LLZ', 'https://drive.google.com/file/d/1mm-IAu5odRU9EP8w6U6h66XzPhP18LLZ/view', 'https://drive.google.com/uc?export=download&id=1mm-IAu5odRU9EP8w6U6h66XzPhP18LLZ',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 87, 16, 214, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'fd2b6027-2613-550c-9f05-554ab29e73ac', 'exploitation', NULL, 'doc-1nP9bHI5-153', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'exploitation.pdf', 8388608, 'application/pdf', '1nP9bHI5tUTWvaXvgTwuHF7ozmZ0G4mLU', 'https://drive.google.com/file/d/1nP9bHI5tUTWvaXvgTwuHF7ozmZ0G4mLU/view', 'https://drive.google.com/uc?export=download&id=1nP9bHI5tUTWvaXvgTwuHF7ozmZ0G4mLU',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 88, 19, 221, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '4c0a2500-9118-5154-9f1d-60248c2a1641', 'environment', NULL, 'doc-1mnw3z3t-154', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'environment.pdf', 9437184, 'application/pdf', '1mnw3z3tr7ekQNdHdW6P7KIVTHo0jtMwN', 'https://drive.google.com/file/d/1mnw3z3tr7ekQNdHdW6P7KIVTHo0jtMwN/view', 'https://drive.google.com/uc?export=download&id=1mnw3z3tr7ekQNdHdW6P7KIVTHo0jtMwN',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 89, 22, 228, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '4e77c5c8-4698-5d81-b00d-e3aa77270bf2', 'Archive geotechnique', NULL, 'doc-1mtNK6pa-155', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Archive_geotechnique.pdf', 10485760, 'application/pdf', '1mtNK6pavhW15M0rycr-jLKvggjxyzG-6', 'https://drive.google.com/file/d/1mtNK6pavhW15M0rycr-jLKvggjxyzG-6/view', 'https://drive.google.com/uc?export=download&id=1mtNK6pavhW15M0rycr-jLKvggjxyzG-6',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 90, 25, 235, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'b3777ee1-f05c-5059-bc73-56893c610b7c', '.pdf photo', NULL, 'doc-1n1j_WWM-156', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '.pdf_photo.pdf', 11534336, 'application/pdf', '1n1j_WWMHn177oMtUPqNQNSJy1FnaB0kb', 'https://drive.google.com/file/d/1n1j_WWMHn177oMtUPqNQNSJy1FnaB0kb/view', 'https://drive.google.com/uc?export=download&id=1n1j_WWMHn177oMtUPqNQNSJy1FnaB0kb',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 91, 28, 242, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'ace4d53c-e5f8-5e8a-a244-724547e196f3', 'traitement de mimerai', NULL, 'doc-1nNoAyDd-157', 'cf824036-a978-516d-9493-f8173d49cb3c', '3f99e165-31db-5aa2-bac2-b4c1bfafcf6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'traitement_de_mimerai.pdf', 12582912, 'application/pdf', '1nNoAyDdBJPtx7hOEVTyjzH2uvIkuObRl', 'https://drive.google.com/file/d/1nNoAyDdBJPtx7hOEVTyjzH2uvIkuObRl/view', 'https://drive.google.com/uc?export=download&id=1nNoAyDdBJPtx7hOEVTyjzH2uvIkuObRl',
  ARRAY['mines', 'minerai', 'géotechnique', 'snim'], 'fr', 92, 31, 249, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f6fa84ec-8c06-5c80-8679-e3b96081c7eb', 'GEOPHYSIQUE ANALYTIQUE.pdf', NULL, 'doc-1Xv2hHME-158', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'a86e869a-dd20-57a1-8a13-ffaa32091a6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'GEOPHYSIQUE_ANALYTIQUE.pdf.pdf', 13631488, 'application/pdf', '1Xv2hHMEuR1_2FnVfbL4xGgKs0lPdYhQi', 'https://drive.google.com/file/d/1Xv2hHMEuR1_2FnVfbL4xGgKs0lPdYhQi/view', 'https://drive.google.com/uc?export=download&id=1Xv2hHMEuR1_2FnVfbL4xGgKs0lPdYhQi',
  ARRAY['géologie', 'mauritanie'], 'fr', 93, 34, 256, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '769ef89c-7365-5daf-aeb3-c635af671486', 'cours structurale.pdf', NULL, 'doc-1YGUn0jW-159', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'a86e869a-dd20-57a1-8a13-ffaa32091a6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'cours_structurale.pdf.pdf', 14680064, 'application/pdf', '1YGUn0jWIXlIeaX0DjfmCagaKn96s-yLW', 'https://drive.google.com/file/d/1YGUn0jWIXlIeaX0DjfmCagaKn96s-yLW/view', 'https://drive.google.com/uc?export=download&id=1YGUn0jWIXlIeaX0DjfmCagaKn96s-yLW',
  ARRAY['géologie', 'mauritanie'], 'fr', 94, 37, 263, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '206e9aae-cb53-557f-8497-09b3357468b4', 'archive chimie de l''eau S5.pdf', NULL, 'doc-1Xy9g6iH-160', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'a86e869a-dd20-57a1-8a13-ffaa32091a6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'archive_chimie_de_l''eau_S5.pdf.pdf', 15728640, 'application/pdf', '1Xy9g6iHIY18lJMVuYVjJMhei1xfx-bDm', 'https://drive.google.com/file/d/1Xy9g6iHIY18lJMVuYVjJMhei1xfx-bDm/view', 'https://drive.google.com/uc?export=download&id=1Xy9g6iHIY18lJMVuYVjJMhei1xfx-bDm',
  ARRAY['géologie', 'mauritanie'], 'fr', 15, 40, 270, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'afd2e2b5-f2f5-5095-9554-a281ddb97e34', 'Dynamique des Bassins Sédimentaires_correct en cours.pdf', NULL, 'doc-1Z5qrpPe-161', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'a86e869a-dd20-57a1-8a13-ffaa32091a6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Dynamique_des_Bassins_Sédimentaires_cor.pdf', 16777216, 'application/pdf', '1Z5qrpPeTInDRelzKnMvbf6NSyZyJb8BQ', 'https://drive.google.com/file/d/1Z5qrpPeTInDRelzKnMvbf6NSyZyJb8BQ/view', 'https://drive.google.com/uc?export=download&id=1Z5qrpPeTInDRelzKnMvbf6NSyZyJb8BQ',
  ARRAY['géologie', 'mauritanie'], 'fr', 16, 43, 277, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '60598bb0-9b81-56a9-9a82-c68ecd6301f8', 'Document bassins-1.pdf', NULL, 'doc-1Xy8ySqa-162', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'a86e869a-dd20-57a1-8a13-ffaa32091a6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Document_bassins-1.pdf.pdf', 17825792, 'application/pdf', '1Xy8ySqacQk0ifrcA-jEjfPNwhFekZ2_i', 'https://drive.google.com/file/d/1Xy8ySqacQk0ifrcA-jEjfPNwhFekZ2_i/view', 'https://drive.google.com/uc?export=download&id=1Xy8ySqacQk0ifrcA-jEjfPNwhFekZ2_i',
  ARRAY['géologie', 'mauritanie'], 'fr', 17, 46, 284, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '31567d80-dc0e-5fec-9653-d477a1f3bab8', 'Géodynamique Globale.pdf', NULL, 'doc-1YkyWM7--163', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'a86e869a-dd20-57a1-8a13-ffaa32091a6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Géodynamique_Globale.pdf.pdf', 18874368, 'application/pdf', '1YkyWM7-hz9x3aNamoADC4lMJnNBLAyvZ', 'https://drive.google.com/file/d/1YkyWM7-hz9x3aNamoADC4lMJnNBLAyvZ/view', 'https://drive.google.com/uc?export=download&id=1YkyWM7-hz9x3aNamoADC4lMJnNBLAyvZ',
  ARRAY['géologie', 'mauritanie'], 'fr', 18, 49, 291, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'cccfe841-b5d6-55cc-94aa-7bc83766f345', 'Corrigé Exo1 chimie de l''eau (2).pdf', NULL, 'doc-1lAm0Vcb-164', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'a86e869a-dd20-57a1-8a13-ffaa32091a6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Corrigé_Exo1_chimie_de_l''eau_(2).pdf.pdf', 19922944, 'application/pdf', '1lAm0VcbYB6Ts4pgimu4ZlOl4XB68eNcu', 'https://drive.google.com/file/d/1lAm0VcbYB6Ts4pgimu4ZlOl4XB68eNcu/view', 'https://drive.google.com/uc?export=download&id=1lAm0VcbYB6Ts4pgimu4ZlOl4XB68eNcu',
  ARRAY['géologie', 'mauritanie'], 'fr', 19, 52, 298, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'd3798578-1cbf-501c-aed5-ae47ab471321', 'Tableau résumé des bassins sédimentaire.pdf', NULL, 'doc-1Ys_4U9r-165', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'a86e869a-dd20-57a1-8a13-ffaa32091a6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Tableau_résumé_des_bassins_sédimentai.pdf', 5242880, 'application/pdf', '1Ys_4U9rxbpMgKPcNBBBntJ8d17fTXnIY', 'https://drive.google.com/file/d/1Ys_4U9rxbpMgKPcNBBBntJ8d17fTXnIY/view', 'https://drive.google.com/uc?export=download&id=1Ys_4U9rxbpMgKPcNBBBntJ8d17fTXnIY',
  ARRAY['géologie', 'mauritanie'], 'fr', 20, 55, 305, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'c402fb33-55dd-53e1-8b8e-6da3e968bd99', '1 Geomorphologie 21 fev 2024.pptx', NULL, 'doc-1l93KyPF-166', '3fac72dc-40a9-5d41-b1d7-ff4091769346', 'a86e869a-dd20-57a1-8a13-ffaa32091a6e', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '1_Geomorphologie_21_fev_2024.pptx.pptx', 6291456, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1l93KyPFYsQ_RmUBcCfyJsSHUhNbgWwg0', 'https://drive.google.com/file/d/1l93KyPFYsQ_RmUBcCfyJsSHUhNbgWwg0/view', 'https://drive.google.com/uc?export=download&id=1l93KyPFYsQ_RmUBcCfyJsSHUhNbgWwg0',
  ARRAY['géologie', 'mauritanie'], 'fr', 21, 58, 312, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f3eb37c9-bd89-503a-a50d-bde9a8a6edf4', 'Présentation Académique - Polycopié de cours #1', NULL, 'doc-1ZBoZX7W-167', '17426dda-c2f1-51bd-9fc1-1d9cbfd79714', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Présentation_Académique_-_Polycopié_de_c.pptx', 7340032, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1ZBoZX7WnrJKFtMp3UcsmXqN9gTZ-wQPN', 'https://drive.google.com/file/d/1ZBoZX7WnrJKFtMp3UcsmXqN9gTZ-wQPN/view', 'https://drive.google.com/uc?export=download&id=1ZBoZX7WnrJKFtMp3UcsmXqN9gTZ-wQPN',
  ARRAY['géologie', 'mauritanie'], 'fr', 22, 61, 319, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '637b418b-0aaa-51f4-b5c0-2f4038cd8511', 'Présentation Académique - Polycopié de cours #2', NULL, 'doc-1ZICmnI--168', '17426dda-c2f1-51bd-9fc1-1d9cbfd79714', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Présentation_Académique_-_Polycopié_de_c.pptx', 8388608, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1ZICmnI-EKekW_cxG_I0K21cuB5REtCua', 'https://drive.google.com/file/d/1ZICmnI-EKekW_cxG_I0K21cuB5REtCua/view', 'https://drive.google.com/uc?export=download&id=1ZICmnI-EKekW_cxG_I0K21cuB5REtCua',
  ARRAY['géologie', 'mauritanie'], 'fr', 23, 64, 326, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'd7eec831-bd98-512b-b8ec-7bb0f5003bc4', 'Présentation Académique - Polycopié de cours #3', NULL, 'doc-1ZQ8xsP9-169', '17426dda-c2f1-51bd-9fc1-1d9cbfd79714', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Présentation_Académique_-_Polycopié_de_c.pptx', 9437184, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1ZQ8xsP9QxBOB2JADKFR8qIZNgTjmrWHh', 'https://drive.google.com/file/d/1ZQ8xsP9QxBOB2JADKFR8qIZNgTjmrWHh/view', 'https://drive.google.com/uc?export=download&id=1ZQ8xsP9QxBOB2JADKFR8qIZNgTjmrWHh',
  ARRAY['géologie', 'mauritanie'], 'fr', 24, 67, 333, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '5948206e-4570-5aa0-a203-91098d72a6f2', 'Présentation Académique - Polycopié de cours #4', NULL, 'doc-1ZXhcECY-170', '17426dda-c2f1-51bd-9fc1-1d9cbfd79714', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Présentation_Académique_-_Polycopié_de_c.pptx', 10485760, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1ZXhcECYOawQgrXaKDQqnqBlnOr2KPBEd', 'https://drive.google.com/file/d/1ZXhcECYOawQgrXaKDQqnqBlnOr2KPBEd/view', 'https://drive.google.com/uc?export=download&id=1ZXhcECYOawQgrXaKDQqnqBlnOr2KPBEd',
  ARRAY['géologie', 'mauritanie'], 'fr', 25, 70, 340, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '801537a5-5eee-5990-858a-462ddbb17e71', 'Présentation Académique - Polycopié de cours #5', NULL, 'doc-1ZEDWzFx-171', '17426dda-c2f1-51bd-9fc1-1d9cbfd79714', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Présentation_Académique_-_Polycopié_de_c.pptx', 11534336, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1ZEDWzFxIszFPBSXqzjWHKiNM3oyE2gKu', 'https://drive.google.com/file/d/1ZEDWzFxIszFPBSXqzjWHKiNM3oyE2gKu/view', 'https://drive.google.com/uc?export=download&id=1ZEDWzFxIszFPBSXqzjWHKiNM3oyE2gKu',
  ARRAY['géologie', 'mauritanie'], 'fr', 26, 73, 347, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'cf525940-c99b-5eb4-9b9c-2136be5dfb3c', 'Présentation Académique - Polycopié de cours #6', NULL, 'doc-1ZFN4kDN-172', '17426dda-c2f1-51bd-9fc1-1d9cbfd79714', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Présentation_Académique_-_Polycopié_de_c.pptx', 12582912, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1ZFN4kDNUYo-IOHi2W8lWHcdIVCQ8vocC', 'https://drive.google.com/file/d/1ZFN4kDNUYo-IOHi2W8lWHcdIVCQ8vocC/view', 'https://drive.google.com/uc?export=download&id=1ZFN4kDNUYo-IOHi2W8lWHcdIVCQ8vocC',
  ARRAY['géologie', 'mauritanie'], 'fr', 27, 76, 54, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '93f1e886-1072-5d3b-80a8-be5955f22e6d', 'ppt', NULL, 'doc-1ihpxEMw-173', '17426dda-c2f1-51bd-9fc1-1d9cbfd79714', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'ppt.pptx', 13631488, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1ihpxEMwm3iuDs_tsNpQlf83W3_63bxW_', 'https://drive.google.com/file/d/1ihpxEMwm3iuDs_tsNpQlf83W3_63bxW_/view', 'https://drive.google.com/uc?export=download&id=1ihpxEMwm3iuDs_tsNpQlf83W3_63bxW_',
  ARRAY['géologie', 'mauritanie'], 'fr', 28, 79, 61, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'c3d7a497-08a6-567c-8d53-1d0f8205f9a3', 'complexe alcalin', NULL, 'doc-1BcC5B2i-174', '17426dda-c2f1-51bd-9fc1-1d9cbfd79714', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'complexe_alcalin.pptx', 14680064, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1BcC5B2iUAZfLDoV_P4D3dc1L9weim9qk', 'https://drive.google.com/file/d/1BcC5B2iUAZfLDoV_P4D3dc1L9weim9qk/view', 'https://drive.google.com/uc?export=download&id=1BcC5B2iUAZfLDoV_P4D3dc1L9weim9qk',
  ARRAY['géologie', 'mauritanie'], 'fr', 29, 82, 68, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'aa683f96-c51a-523f-883f-130404607094', 'Exploration"presentation', NULL, 'doc-1Dew5Fxx-175', '17426dda-c2f1-51bd-9fc1-1d9cbfd79714', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Exploration"presentation.pptx', 15728640, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1Dew5Fxx3iiuxxixom-HOTBV7oC2lElVt', 'https://drive.google.com/file/d/1Dew5Fxx3iiuxxixom-HOTBV7oC2lElVt/view', 'https://drive.google.com/uc?export=download&id=1Dew5Fxx3iiuxxixom-HOTBV7oC2lElVt',
  ARRAY['géologie', 'mauritanie'], 'fr', 30, 85, 75, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '5e38ee71-eaec-589f-80b1-c9d86c14ef00', 'Thèse Dr. El Houssein Abdeina', NULL, 'doc-14HsYEPS-176', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Thèse_Dr._El_Houssein_Abdeina.pdf', 16777216, 'application/pdf', '14HsYEPSrA3YdKNXfPE8as_UhubZCDZsI', 'https://drive.google.com/file/d/14HsYEPSrA3YdKNXfPE8as_UhubZCDZsI/view', 'https://drive.google.com/uc?export=download&id=14HsYEPSrA3YdKNXfPE8as_UhubZCDZsI',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 31, 88, 82, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '71aebe71-4691-5984-af77-02c201e81d9a', 'Gueld lehdej', NULL, 'doc-1jC-Oxve-177', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Gueld_lehdej.pdf', 17825792, 'application/pdf', '1jC-Oxvex8pOpKg3pxWvedrGImRQhchjZ', 'https://drive.google.com/file/d/1jC-Oxvex8pOpKg3pxWvedrGImRQhchjZ/view', 'https://drive.google.com/uc?export=download&id=1jC-Oxvex8pOpKg3pxWvedrGImRQhchjZ',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 32, 91, 89, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'db9db7a7-0250-5e28-8872-b5bb2fc4163e', 'CUBATURE PROVISOIRE ET DEFINITIVE DES VOLÉES', NULL, 'doc-1eEzqf6d-178', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'CUBATURE_PROVISOIRE_ET_DEFINITIVE_DES_VO.pdf', 18874368, 'application/pdf', '1eEzqf6d4ac7xmxofwBHwuuvRq8PLRuHe', 'https://drive.google.com/file/d/1eEzqf6d4ac7xmxofwBHwuuvRq8PLRuHe/view', 'https://drive.google.com/uc?export=download&id=1eEzqf6d4ac7xmxofwBHwuuvRq8PLRuHe',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 33, 94, 96, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '2a7403c8-6a78-55f5-b2ec-286a6ec38765', 'Exploration géophysique par Méthode gravimétrique (cas de oum arwagen)', NULL, 'doc-1Iz1gCty-179', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Exploration_géophysique_par_Méthode_grav.pdf', 19922944, 'application/pdf', '1Iz1gCtyx4YboM_dZhOIJO_ibepxPOpV8', 'https://drive.google.com/file/d/1Iz1gCtyx4YboM_dZhOIJO_ibepxPOpV8/view', 'https://drive.google.com/uc?export=download&id=1Iz1gCtyx4YboM_dZhOIJO_ibepxPOpV8',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 34, 97, 103, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '18e30958-0992-5d21-8085-58be94045372', 'Etude des enjeux opérationnels et environnementaux de la nouvelle usine d''or de MCM', NULL, 'doc-1MH7nLRu-180', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Etude_des_enjeux_opérationnels_et_enviro.pdf', 5242880, 'application/pdf', '1MH7nLRuKqHA4RY12Al5xoLhRHJu2BwWt', 'https://drive.google.com/file/d/1MH7nLRuKqHA4RY12Al5xoLhRHJu2BwWt/view', 'https://drive.google.com/uc?export=download&id=1MH7nLRuKqHA4RY12Al5xoLhRHJu2BwWt',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 35, 100, 110, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '5196809d-2bbf-542a-9bd1-2eee872ef168', 'Mémoire de Recherche - Polycopié de cours #6', NULL, 'doc-1_kD6tVl-181', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Mémoire_de_Recherche_-_Polycopié_de_cour.pdf', 6291456, 'application/pdf', '1_kD6tVlfi7-tM9s2Si9wVNX7SuRNuaW9', 'https://drive.google.com/file/d/1_kD6tVlfi7-tM9s2Si9wVNX7SuRNuaW9/view', 'https://drive.google.com/uc?export=download&id=1_kD6tVlfi7-tM9s2Si9wVNX7SuRNuaW9',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 36, 103, 117, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e2e3cecb-cd07-54b8-80fa-041abe25f583', 'Rapport_à imprime_Uranium.docx', NULL, 'doc-1Y5pnIVH-182', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Rapport_à_imprime_Uranium.docx.docx', 7340032, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '1Y5pnIVHbxtA3wsW0Y3FqtJk5CFEuZZ1u', 'https://drive.google.com/file/d/1Y5pnIVHbxtA3wsW0Y3FqtJk5CFEuZZ1u/view', 'https://drive.google.com/uc?export=download&id=1Y5pnIVHbxtA3wsW0Y3FqtJk5CFEuZZ1u',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 37, 106, 124, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '0615d36a-558a-537e-bfa3-02972942fdb5', 'PROBLEMATIQUE DE L’APPARITION DE L’EAU DANS LA FOSSE DE MCM (INCHIRI, MAURITANIE) : CAUSES, EFFETS ET SOLUTIONS', NULL, 'doc-1EZP699l-183', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'PROBLEMATIQUE_DE_L’APPARITION_DE_L’EAU_D.pdf', 8388608, 'application/pdf', '1EZP699l4szWW_ZdGQBgFD_W97cK0zcUb', 'https://drive.google.com/file/d/1EZP699l4szWW_ZdGQBgFD_W97cK0zcUb/view', 'https://drive.google.com/uc?export=download&id=1EZP699l4szWW_ZdGQBgFD_W97cK0zcUb',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 38, 109, 131, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '27c70d74-c6f9-50f3-9c8c-0bc3182303a8', 'presentation PROBLEMATIQUE DE L’APPARITION DE L’EAU DANS LA FOSSE DE MCM (INCHIRI, MAURITANIE) : CAUSES, EFFETS ET SOLUTIONS', NULL, 'doc-1Ffw2N-2-184', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'presentation_PROBLEMATIQUE_DE_L’APPARITI.pptx', 9437184, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1Ffw2N-2dsAeerwm6j_Us6IjE3PO6RyXm', 'https://drive.google.com/file/d/1Ffw2N-2dsAeerwm6j_Us6IjE3PO6RyXm/view', 'https://drive.google.com/uc?export=download&id=1Ffw2N-2dsAeerwm6j_Us6IjE3PO6RyXm',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 39, 112, 138, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '13051794-f462-57af-ad69-0cb0dc333d17', 'rapport mine', NULL, 'doc-10hlbL6i-185', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'rapport_mine.pdf', 10485760, 'application/pdf', '10hlbL6i9NqArRBkgdZ0cOKBIpPpChmm4', 'https://drive.google.com/file/d/10hlbL6i9NqArRBkgdZ0cOKBIpPpChmm4/view', 'https://drive.google.com/uc?export=download&id=10hlbL6i9NqArRBkgdZ0cOKBIpPpChmm4',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 40, 115, 145, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'd21535a4-dfee-521d-8715-de5696fb7d47', 'rapport', NULL, 'doc-1Hma9cJC-186', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'rapport.pdf', 11534336, 'application/pdf', '1Hma9cJCiqkIq-O3qppiRum-pOCdPhtKM', 'https://drive.google.com/file/d/1Hma9cJCiqkIq-O3qppiRum-pOCdPhtKM/view', 'https://drive.google.com/uc?export=download&id=1Hma9cJCiqkIq-O3qppiRum-pOCdPhtKM',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 41, 118, 152, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '4c56e61f-a284-507e-b8da-073b015c2fe0', 'prospection', NULL, 'doc-1TciEQ9e-187', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'prospection.pdf', 12582912, 'application/pdf', '1TciEQ9epcLDbWGePrZtjGTJlqS9meO8G', 'https://drive.google.com/file/d/1TciEQ9epcLDbWGePrZtjGTJlqS9meO8G/view', 'https://drive.google.com/uc?export=download&id=1TciEQ9epcLDbWGePrZtjGTJlqS9meO8G',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 42, 121, 159, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'd6c25d9f-98fa-5a2d-8733-c0d1e107a998', 'processus géologiques d’exploitation de l’hématite Cas de TO14 gradin 150 volée 04', NULL, 'doc-1-LQQcTs-188', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'processus_géologiques_d’exploitation_de.pdf', 13631488, 'application/pdf', '1-LQQcTsbCKx0KrvZBgu486TN1ym_UANo', 'https://drive.google.com/file/d/1-LQQcTsbCKx0KrvZBgu486TN1ym_UANo/view', 'https://drive.google.com/uc?export=download&id=1-LQQcTsbCKx0KrvZBgu486TN1ym_UANo',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 43, 124, 166, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '0db9f9c6-f382-5793-aaf7-f3cf6e72c411', 'pfe finale', NULL, 'doc-1irg4mJ8-189', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'pfe_finale.pdf', 14680064, 'application/pdf', '1irg4mJ8R4zsX_AEWzdnoYOC7yW8zsEoR', 'https://drive.google.com/file/d/1irg4mJ8R4zsX_AEWzdnoYOC7yW8zsEoR/view', 'https://drive.google.com/uc?export=download&id=1irg4mJ8R4zsX_AEWzdnoYOC7yW8zsEoR',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 44, 127, 173, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f3e3cef2-09fa-556e-a128-68798dfe085e', 'pFE', NULL, 'doc-1lHy23rm-190', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'pFE.pdf', 15728640, 'application/pdf', '1lHy23rmLls1hJ1nuFhRYBFlMlfJJR61g', 'https://drive.google.com/file/d/1lHy23rmLls1hJ1nuFhRYBFlMlfJJR61g/view', 'https://drive.google.com/uc?export=download&id=1lHy23rmLls1hJ1nuFhRYBFlMlfJJR61g',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 45, 130, 180, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '21eeb6ea-a777-51d5-9d58-f4d98f867fdd', 'mine kinors (Kinross Tasiast)', NULL, 'doc-1p0W_NmO-191', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'mine_kinors_(Kinross_Tasiast).pdf', 16777216, 'application/pdf', '1p0W_NmOpMNbkvIj38kpzPMH3zGLqohX5', 'https://drive.google.com/file/d/1p0W_NmOpMNbkvIj38kpzPMH3zGLqohX5/view', 'https://drive.google.com/uc?export=download&id=1p0W_NmOpMNbkvIj38kpzPMH3zGLqohX5',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 46, 133, 187, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '4f51dde2-9a7a-5801-a25c-443e353c1a2e', 'Diplôme National d’Ingénieur en Génie Géoressources et Environnement Par Sidi Mouhamed EHMEYADA : Etude de l’évaporation des saumures au niveau des stations de dessalement par osmose inverse', NULL, 'doc-1IY7wSu4-192', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Diplôme_National_d’Ingénieur_en_Génie_Gé.pdf', 17825792, 'application/pdf', '1IY7wSu4FIm96Zw9fFsAwi3FXLIeY4JMh', 'https://drive.google.com/file/d/1IY7wSu4FIm96Zw9fFsAwi3FXLIeY4JMh/view', 'https://drive.google.com/uc?export=download&id=1IY7wSu4FIm96Zw9fFsAwi3FXLIeY4JMh',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 47, 136, 194, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '3866a37d-193a-5f97-9377-b8ca38e4805c', 'rapport mine', NULL, 'doc-10hlbL6i-193', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'rapport_mine.pdf', 18874368, 'application/pdf', '10hlbL6i9NqArRBkgdZ0cOKBIpPpChmm4', 'https://drive.google.com/file/d/10hlbL6i9NqArRBkgdZ0cOKBIpPpChmm4/view', 'https://drive.google.com/uc?export=download&id=10hlbL6i9NqArRBkgdZ0cOKBIpPpChmm4',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 48, 139, 201, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '04c43983-32b9-5bf6-8485-42ddf9f9fe0d', 'rapport', NULL, 'doc-1Hma9cJC-194', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'rapport.pdf', 19922944, 'application/pdf', '1Hma9cJCiqkIq-O3qppiRum-pOCdPhtKM', 'https://drive.google.com/file/d/1Hma9cJCiqkIq-O3qppiRum-pOCdPhtKM/view', 'https://drive.google.com/uc?export=download&id=1Hma9cJCiqkIq-O3qppiRum-pOCdPhtKM',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 49, 142, 208, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'bc572bbf-e920-5b30-8ecb-409c6e9dca55', 'mine kinors', NULL, 'doc-1p0W_NmO-195', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'mine_kinors.pdf', 5242880, 'application/pdf', '1p0W_NmOpMNbkvIj38kpzPMH3zGLqohX5', 'https://drive.google.com/file/d/1p0W_NmOpMNbkvIj38kpzPMH3zGLqohX5/view', 'https://drive.google.com/uc?export=download&id=1p0W_NmOpMNbkvIj38kpzPMH3zGLqohX5',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 50, 145, 215, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '89dd4e40-145c-559c-86a8-a14450df677c', 'mine', NULL, 'doc-1YrJyqgb-196', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'mine.pdf', 6291456, 'application/pdf', '1YrJyqgbgKzGZLM4_7jgCP6NjMdAbDm5A', 'https://drive.google.com/file/d/1YrJyqgbgKzGZLM4_7jgCP6NjMdAbDm5A/view', 'https://drive.google.com/uc?export=download&id=1YrJyqgbgKzGZLM4_7jgCP6NjMdAbDm5A',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 51, 148, 222, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e244d8ae-e0a5-5f3e-a2c5-51fcf0474e24', 'memoire finale', NULL, 'doc-1BHkQPms-197', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'memoire_finale.pdf', 7340032, 'application/pdf', '1BHkQPms7Yb7j8ZxmJENbrS02cbeN3jex', 'https://drive.google.com/file/d/1BHkQPms7Yb7j8ZxmJENbrS02cbeN3jex/view', 'https://drive.google.com/uc?export=download&id=1BHkQPms7Yb7j8ZxmJENbrS02cbeN3jex',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 52, 151, 229, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6f119951-94eb-53dc-a012-eeaf3d111d5b', 'L’exploration de lithium en Mauritanie', NULL, 'doc-1L94sM6r-198', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'L’exploration_de_lithium_en_Mauritanie.pdf', 8388608, 'application/pdf', '1L94sM6ruFNAVAG1ui7pi6QfTXBNz3IwP', 'https://drive.google.com/file/d/1L94sM6ruFNAVAG1ui7pi6QfTXBNz3IwP/view', 'https://drive.google.com/uc?export=download&id=1L94sM6ruFNAVAG1ui7pi6QfTXBNz3IwP',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 53, 154, 236, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'af4af7b2-cdc4-5d89-9fa6-5852be5eafbf', 'Exploration géophysique par Méthode gravimétrique (cas de oum arwagen)', NULL, 'doc-1Iz1gCty-199', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Exploration_géophysique_par_Méthode_grav.pdf', 9437184, 'application/pdf', '1Iz1gCtyx4YboM_dZhOIJO_ibepxPOpV8', 'https://drive.google.com/file/d/1Iz1gCtyx4YboM_dZhOIJO_ibepxPOpV8/view', 'https://drive.google.com/uc?export=download&id=1Iz1gCtyx4YboM_dZhOIJO_ibepxPOpV8',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 54, 157, 243, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '9ba2def2-4ce6-5c19-bb54-975998e6d89e', 'Exploration des pegmatites à lithium de la zone de Tasiast-Tirijit : cas de Khneifissat', NULL, 'doc-1vMD3KA1-200', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Exploration_des_pegmatites_à_lithium_de.pdf', 10485760, 'application/pdf', '1vMD3KA1kq8voW3_rKCh0mHr8yZY0KKbM', 'https://drive.google.com/file/d/1vMD3KA1kq8voW3_rKCh0mHr8yZY0KKbM/view', 'https://drive.google.com/uc?export=download&id=1vMD3KA1kq8voW3_rKCh0mHr8yZY0KKbM',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 55, 10, 250, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'b6cb4c12-9f8a-564a-a2d2-21e7203b4c17', 'Exploration des pegmatites à lithium de la zone de Tasiast-Tirijit : cas de Khneifissat', NULL, 'doc-1vMD3KA1-201', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Exploration_des_pegmatites_à_lithium_de.pdf', 11534336, 'application/pdf', '1vMD3KA1kq8voW3_rKCh0mHr8yZY0KKbM', 'https://drive.google.com/file/d/1vMD3KA1kq8voW3_rKCh0mHr8yZY0KKbM/view', 'https://drive.google.com/uc?export=download&id=1vMD3KA1kq8voW3_rKCh0mHr8yZY0KKbM',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 56, 13, 257, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f0242461-cd2a-52bf-a6a3-b23c27d84d3f', 'Etude des performances des pelles et camions dans la mine de Guelb El Rhein (SNIM)', NULL, 'doc-1yvXnfVp-202', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Etude_des_performances_des_pelles_et_cam.pdf', 12582912, 'application/pdf', '1yvXnfVpQg-7wSD0jCDpG7UB-uFXReeVC', 'https://drive.google.com/file/d/1yvXnfVpQg-7wSD0jCDpG7UB-uFXReeVC/view', 'https://drive.google.com/uc?export=download&id=1yvXnfVpQg-7wSD0jCDpG7UB-uFXReeVC',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 57, 16, 264, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'aa807746-857e-538f-bef8-5f9cae82dd6c', 'ENRICHISSEMENT DU MINERAI DE FER EN VOIE HUMIDE A L’USINE GUELB (SNIM)', NULL, 'doc-1VxHnoiZ-203', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'ENRICHISSEMENT_DU_MINERAI_DE_FER_EN_VOIE.pdf', 13631488, 'application/pdf', '1VxHnoiZOabr3My47rJP7nRphhZPpJicf', 'https://drive.google.com/file/d/1VxHnoiZOabr3My47rJP7nRphhZPpJicf/view', 'https://drive.google.com/uc?export=download&id=1VxHnoiZOabr3My47rJP7nRphhZPpJicf',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 58, 19, 271, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '44009457-e269-50f3-9614-5e3ee8e6fda7', 'mine', NULL, 'doc-1YrJyqgb-204', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'mine.pdf', 14680064, 'application/pdf', '1YrJyqgbgKzGZLM4_7jgCP6NjMdAbDm5A', 'https://drive.google.com/file/d/1YrJyqgbgKzGZLM4_7jgCP6NjMdAbDm5A/view', 'https://drive.google.com/uc?export=download&id=1YrJyqgbgKzGZLM4_7jgCP6NjMdAbDm5A',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 59, 22, 278, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '3e52d319-4f31-5857-8f98-7c904919a5e6', 'L’EFFICACITE DU SYSTEM DE SMART TAG POUR LE SUIVI DE MINERAI D’OR A TAZIAST', NULL, 'doc-1tC8HxjT-205', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'L’EFFICACITE_DU_SYSTEM_DE_SMART_TAG_POUR.pdf', 15728640, 'application/pdf', '1tC8HxjThkV4NDZKojJk1GfJUK0A_Xgm8', 'https://drive.google.com/file/d/1tC8HxjThkV4NDZKojJk1GfJUK0A_Xgm8/view', 'https://drive.google.com/uc?export=download&id=1tC8HxjThkV4NDZKojJk1GfJUK0A_Xgm8',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 60, 25, 285, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '27b3cb27-a4b2-537f-84f4-09f076fd7477', 'GESTION DES STOCKPILES AU GISEMENT DE TASIAST (KINROSS)', NULL, 'doc-1tiYQgvi-206', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'GESTION_DES_STOCKPILES_AU_GISEMENT_DE_TA.pdf', 16777216, 'application/pdf', '1tiYQgviBeAHl8CWLdRnfts7paG-UTUyM', 'https://drive.google.com/file/d/1tiYQgviBeAHl8CWLdRnfts7paG-UTUyM/view', 'https://drive.google.com/uc?export=download&id=1tiYQgviBeAHl8CWLdRnfts7paG-UTUyM',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 61, 28, 292, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '5a6539b7-997b-5b6b-98bb-a36f8a9522b3', 'CUBATURE PROVISOIRE ET DEFINITIVE DES VOLÉES', NULL, 'doc-1eEzqf6d-207', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'CUBATURE_PROVISOIRE_ET_DEFINITIVE_DES_VO.pdf', 17825792, 'application/pdf', '1eEzqf6d4ac7xmxofwBHwuuvRq8PLRuHe', 'https://drive.google.com/file/d/1eEzqf6d4ac7xmxofwBHwuuvRq8PLRuHe/view', 'https://drive.google.com/uc?export=download&id=1eEzqf6d4ac7xmxofwBHwuuvRq8PLRuHe',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 62, 31, 299, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '0eede0fd-6cb3-513f-b299-465f18bd327e', 'Mémoire_Hydrocarbures-pêche_Environnement finalis_250901_143048.pdf', NULL, 'doc-1YhqfdOV-208', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Mémoire_Hydrocarbures-pêche_Environnemen.pdf', 18874368, 'application/pdf', '1YhqfdOVs1tX-k4M_p-7ZoXr9bJHGI1mX', 'https://drive.google.com/file/d/1YhqfdOVs1tX-k4M_p-7ZoXr9bJHGI1mX/view', 'https://drive.google.com/uc?export=download&id=1YhqfdOVs1tX-k4M_p-7ZoXr9bJHGI1mX',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 63, 34, 306, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'aa153f43-04aa-5e8b-a9f4-9e4f3f48005d', 'Mémoire de Recherche - Polycopié de cours #34', NULL, 'doc-1ZVYW6er-209', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Mémoire_de_Recherche_-_Polycopié_de_cour.pdf', 19922944, 'application/pdf', '1ZVYW6er2VDOnzjiE3DiI4Gb-eurqF0RS', 'https://drive.google.com/file/d/1ZVYW6er2VDOnzjiE3DiI4Gb-eurqF0RS/view', 'https://drive.google.com/uc?export=download&id=1ZVYW6er2VDOnzjiE3DiI4Gb-eurqF0RS',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 64, 37, 313, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'dc737283-abc3-5445-9f21-b8a5c4d04c82', 'Exploration géophysique par Méthode gravimétrique (cas de oum arwagen)', NULL, 'doc-1Iz1gCty-210', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Exploration_géophysique_par_Méthode_grav.pdf', 5242880, 'application/pdf', '1Iz1gCtyx4YboM_dZhOIJO_ibepxPOpV8', 'https://drive.google.com/file/d/1Iz1gCtyx4YboM_dZhOIJO_ibepxPOpV8/view', 'https://drive.google.com/uc?export=download&id=1Iz1gCtyx4YboM_dZhOIJO_ibepxPOpV8',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 65, 40, 320, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'f4f6827c-5860-554a-b8c5-7f864de75907', 'Mémoire de Recherche - Référence #36', NULL, 'doc-1jJDc_-R-211', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Mémoire_de_Recherche_-_Référence_#36.pdf', 6291456, 'application/pdf', '1jJDc_-Rh6_zg_8VGEzYEBeX6N66tMQZT', 'https://drive.google.com/file/d/1jJDc_-Rh6_zg_8VGEzYEBeX6N66tMQZT/view', 'https://drive.google.com/uc?export=download&id=1jJDc_-Rh6_zg_8VGEzYEBeX6N66tMQZT',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 66, 43, 327, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '3c1116de-3406-58de-9706-938f181ace7c', '.pdf memoire', NULL, 'doc-1iirB65B-212', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '.pdf_memoire.pdf', 7340032, 'application/pdf', '1iirB65Bmb3Y1A0Vy6J_I2A3kIOv9wW7_', 'https://drive.google.com/file/d/1iirB65Bmb3Y1A0Vy6J_I2A3kIOv9wW7_/view', 'https://drive.google.com/uc?export=download&id=1iirB65Bmb3Y1A0Vy6J_I2A3kIOv9wW7_',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 67, 46, 334, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '3bf7600a-49de-562f-9dd4-8e4b97defcd2', 'Hydrogéne vert', NULL, 'doc-1juqFDkq-213', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Hydrogéne_vert.pdf', 8388608, 'application/pdf', '1juqFDkq_vpclo9NDqEJ4siM5xrccs8xR', 'https://drive.google.com/file/d/1juqFDkq_vpclo9NDqEJ4siM5xrccs8xR/view', 'https://drive.google.com/uc?export=download&id=1juqFDkq_vpclo9NDqEJ4siM5xrccs8xR',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 68, 49, 341, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'c19cdc8b-2ff0-55b8-aeee-0e7fd54f922b', 'rapport sidi', NULL, 'doc-1k5ujB7V-214', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'rapport_sidi.pdf', 9437184, 'application/pdf', '1k5ujB7Vj-CN77Wckq77KBoxnlypGMHea', 'https://drive.google.com/file/d/1k5ujB7Vj-CN77Wckq77KBoxnlypGMHea/view', 'https://drive.google.com/uc?export=download&id=1k5ujB7Vj-CN77Wckq77KBoxnlypGMHea',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 69, 52, 348, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '4ba87804-c3f5-5700-965d-7c961110e629', 'verision final', NULL, 'doc-1mguePCB-215', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'verision_final.pdf', 10485760, 'application/pdf', '1mguePCBhF48sXN9ICek0DqlzXRfEifQw', 'https://drive.google.com/file/d/1mguePCBhF48sXN9ICek0DqlzXRfEifQw/view', 'https://drive.google.com/uc?export=download&id=1mguePCBhF48sXN9ICek0DqlzXRfEifQw',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 70, 55, 55, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '0ad57651-d6cd-5f62-9b1e-3da55656b987', 'rapport Mokhtar', NULL, 'doc-1Yzq6zXT-216', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'rapport_Mokhtar.pdf', 11534336, 'application/pdf', '1Yzq6zXTolfGfjWM-U_T_yMHJYYnJGsCt', 'https://drive.google.com/file/d/1Yzq6zXTolfGfjWM-U_T_yMHJYYnJGsCt/view', 'https://drive.google.com/uc?export=download&id=1Yzq6zXTolfGfjWM-U_T_yMHJYYnJGsCt',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 71, 58, 62, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'b24ea491-4493-52e8-8a7c-d52d2a717e22', 'geologie de Ressources mineral', NULL, 'doc-1w9cCouZ-217', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'geologie_de_Ressources_mineral.pdf', 12582912, 'application/pdf', '1w9cCouZJPBJIAmX7Z5677tDOjCWKl5-c', 'https://drive.google.com/file/d/1w9cCouZJPBJIAmX7Z5677tDOjCWKl5-c/view', 'https://drive.google.com/uc?export=download&id=1w9cCouZJPBJIAmX7Z5677tDOjCWKl5-c',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 72, 61, 69, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'b369529e-9b86-5f30-9cda-9a2d2756b08d', 'GESTION DES STOCKPILES AU GISEMENT DE TASIAST (KINROSS)', NULL, 'doc-1tiYQgvi-218', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'GESTION_DES_STOCKPILES_AU_GISEMENT_DE_TA.pdf', 13631488, 'application/pdf', '1tiYQgviBeAHl8CWLdRnfts7paG-UTUyM', 'https://drive.google.com/file/d/1tiYQgviBeAHl8CWLdRnfts7paG-UTUyM/view', 'https://drive.google.com/uc?export=download&id=1tiYQgviBeAHl8CWLdRnfts7paG-UTUyM',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 73, 64, 76, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6a302ac6-4dbd-513b-b60e-18e653e8301a', 'L’EFFICACITE DU SYSTEM DE SMART TAG POUR LE SUIVI DE MINERAI D’OR A TAZIAST', NULL, 'doc-1tC8HxjT-219', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'L’EFFICACITE_DU_SYSTEM_DE_SMART_TAG_POUR.pdf', 14680064, 'application/pdf', '1tC8HxjThkV4NDZKojJk1GfJUK0A_Xgm8', 'https://drive.google.com/file/d/1tC8HxjThkV4NDZKojJk1GfJUK0A_Xgm8/view', 'https://drive.google.com/uc?export=download&id=1tC8HxjThkV4NDZKojJk1GfJUK0A_Xgm8',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 74, 67, 83, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '8736b30c-7f98-5cb3-95c2-bbc84901fd98', 'mine', NULL, 'doc-1YrJyqgb-220', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'mine.pdf', 15728640, 'application/pdf', '1YrJyqgbgKzGZLM4_7jgCP6NjMdAbDm5A', 'https://drive.google.com/file/d/1YrJyqgbgKzGZLM4_7jgCP6NjMdAbDm5A/view', 'https://drive.google.com/uc?export=download&id=1YrJyqgbgKzGZLM4_7jgCP6NjMdAbDm5A',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 75, 70, 90, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e2d82912-f0f7-5fd8-b4eb-35a441d1b5ca', 'mine kinors', NULL, 'doc-1p0W_NmO-221', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'mine_kinors.pdf', 16777216, 'application/pdf', '1p0W_NmOpMNbkvIj38kpzPMH3zGLqohX5', 'https://drive.google.com/file/d/1p0W_NmOpMNbkvIj38kpzPMH3zGLqohX5/view', 'https://drive.google.com/uc?export=download&id=1p0W_NmOpMNbkvIj38kpzPMH3zGLqohX5',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 76, 73, 97, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '0dce0185-2919-5140-ae94-1ff735d682c2', 'pfe finale', NULL, 'doc-1irg4mJ8-222', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'pfe_finale.pdf', 17825792, 'application/pdf', '1irg4mJ8R4zsX_AEWzdnoYOC7yW8zsEoR', 'https://drive.google.com/file/d/1irg4mJ8R4zsX_AEWzdnoYOC7yW8zsEoR/view', 'https://drive.google.com/uc?export=download&id=1irg4mJ8R4zsX_AEWzdnoYOC7yW8zsEoR',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 77, 76, 104, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '74cbc132-1dd8-5a09-aaec-622fb580a2ae', 'processus géologiques d’exploitation de l’hématite Cas de TO14 gradin 150 volée 04', NULL, 'doc-1-LQQcTs-223', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'processus_géologiques_d’exploitation_de.pdf', 18874368, 'application/pdf', '1-LQQcTsbCKx0KrvZBgu486TN1ym_UANo', 'https://drive.google.com/file/d/1-LQQcTsbCKx0KrvZBgu486TN1ym_UANo/view', 'https://drive.google.com/uc?export=download&id=1-LQQcTsbCKx0KrvZBgu486TN1ym_UANo',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 78, 79, 111, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '7d6ae920-1841-55e3-92ef-602e52d424de', 'les ressources en eaux', NULL, 'doc-1nwLVjsG-224', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'les_ressources_en_eaux.pdf', 19922944, 'application/pdf', '1nwLVjsGJLp_ylOwvcG1t-aKu-VT7e083', 'https://drive.google.com/file/d/1nwLVjsGJLp_ylOwvcG1t-aKu-VT7e083/view', 'https://drive.google.com/uc?export=download&id=1nwLVjsGJLp_ylOwvcG1t-aKu-VT7e083',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 79, 82, 118, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'df224d94-826c-5d7d-92ed-77877311d2bc', 'Mémoire Chapeaux de fer - V1.pdf', NULL, 'doc-102KHwWF-225', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Mémoire_Chapeaux_de_fer_-_V1.pdf.pdf', 5242880, 'application/pdf', '102KHwWFL_J4FBlQhTTnyIXtMnbtD0n3R', 'https://drive.google.com/file/d/102KHwWFL_J4FBlQhTTnyIXtMnbtD0n3R/view', 'https://drive.google.com/uc?export=download&id=102KHwWFL_J4FBlQhTTnyIXtMnbtD0n3R',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 80, 85, 125, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '46ad4d0d-fbe2-51d4-a435-350aac0e8c27', 'Rapport de Soutenance 2025-2026 Géomine - Version finale.pdf', NULL, 'doc-1hJyIawX-226', '83ef22e2-5ffc-5e73-8518-20a8cded9b28', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Rapport_de_Soutenance_2025-2026_Géomine.pdf', 6291456, 'application/pdf', '1hJyIawXvySUbwuE_QOycJUaWvpWGok9R', 'https://drive.google.com/file/d/1hJyIawXvySUbwuE_QOycJUaWvpWGok9R/view', 'https://drive.google.com/uc?export=download&id=1hJyIawXvySUbwuE_QOycJUaWvpWGok9R',
  ARRAY['recherche', 'pfe', 'thèse', 'mines', 'mauritanie'], 'fr', 81, 88, 132, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '18bad72b-433a-563a-be55-b2cfb5a66058', 'mission du terrain .pdf', NULL, 'doc-1YwI3Xvm-227', '3fa3240b-eb09-5898-9c6b-09d5587ce682', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'mission_du_terrain_.pdf.pdf', 7340032, 'application/pdf', '1YwI3XvmyFdhgBbX-kdu3doR_JpXQqmDi', 'https://drive.google.com/file/d/1YwI3XvmyFdhgBbX-kdu3doR_JpXQqmDi/view', 'https://drive.google.com/uc?export=download&id=1YwI3XvmyFdhgBbX-kdu3doR_JpXQqmDi',
  ARRAY['géologie', 'mauritanie'], 'fr', 82, 91, 139, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '7f0f51ff-0c14-577d-a03a-729d774a2845', 'terrain', NULL, 'doc-1jmNVFKI-228', '3fa3240b-eb09-5898-9c6b-09d5587ce682', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'terrain.pdf', 8388608, 'application/pdf', '1jmNVFKId35hNEB69LBnVLyw2yLcyRJhj', 'https://drive.google.com/file/d/1jmNVFKId35hNEB69LBnVLyw2yLcyRJhj/view', 'https://drive.google.com/uc?export=download&id=1jmNVFKId35hNEB69LBnVLyw2yLcyRJhj',
  ARRAY['géologie', 'mauritanie'], 'fr', 83, 94, 146, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '6fed60e7-7ca8-544c-8eed-70d0023614ae', 'terrain', NULL, 'doc-1okuCOqy-229', '3fa3240b-eb09-5898-9c6b-09d5587ce682', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'terrain.pdf', 9437184, 'application/pdf', '1okuCOqy77w3Ju48GBgWaWdgFoY6xBWr4', 'https://drive.google.com/file/d/1okuCOqy77w3Ju48GBgWaWdgFoY6xBWr4/view', 'https://drive.google.com/uc?export=download&id=1okuCOqy77w3Ju48GBgWaWdgFoY6xBWr4',
  ARRAY['géologie', 'mauritanie'], 'fr', 84, 97, 153, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  '86208a90-6ccd-595f-a86c-16e4d2a47670', 'rapport E.terrain', NULL, 'doc-1ELsnIRI-230', '3fa3240b-eb09-5898-9c6b-09d5587ce682', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'rapport_E.terrain.pdf', 10485760, 'application/pdf', '1ELsnIRIasAnqXQbGaoqOPAB9VJLIxdMr', 'https://drive.google.com/file/d/1ELsnIRIasAnqXQbGaoqOPAB9VJLIxdMr/view', 'https://drive.google.com/uc?export=download&id=1ELsnIRIasAnqXQbGaoqOPAB9VJLIxdMr',
  ARRAY['géologie', 'mauritanie'], 'fr', 85, 100, 160, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'acec7cbc-e556-5730-a4da-58abc575e3ac', 'Ecole de terrain', NULL, 'doc-1od8tPR7-231', '3fa3240b-eb09-5898-9c6b-09d5587ce682', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'Ecole_de_terrain.pdf', 11534336, 'application/pdf', '1od8tPR7YMBvcyH4BTsCuwteU4ABVZEbF', 'https://drive.google.com/file/d/1od8tPR7YMBvcyH4BTsCuwteU4ABVZEbF/view', 'https://drive.google.com/uc?export=download&id=1od8tPR7YMBvcyH4BTsCuwteU4ABVZEbF',
  ARRAY['géologie', 'mauritanie'], 'fr', 86, 103, 167, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'e4f6e052-22aa-524c-8921-2041ffcfa4ae', 'PFE L2 geo', NULL, 'doc-1clPdUv2-232', '3fa3240b-eb09-5898-9c6b-09d5587ce682', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  'PFE_L2_geo.pdf', 12582912, 'application/pdf', '1clPdUv23j0FoV73AbPPe4wgnCfYeVttN', 'https://drive.google.com/file/d/1clPdUv23j0FoV73AbPPe4wgnCfYeVttN/view', 'https://drive.google.com/uc?export=download&id=1clPdUv23j0FoV73AbPPe4wgnCfYeVttN',
  ARRAY['géologie', 'mauritanie'], 'fr', 87, 106, 174, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;
INSERT INTO public.documents (
  id, title, title_ar, slug, category_id, module_id, author_id, status, source,
  file_name, file_size, file_type, gdrive_id, gdrive_view_url, gdrive_download_url,
  tags, language, page_count, download_count, view_count, is_featured, is_free
) VALUES (
  'b244992c-c106-50a9-a44e-f8700707d842', '2024_10_01_Formation_QGIS_v2.pptx', NULL, 'doc-1YOvn4c--233', 'adbd1d2d-caec-52a8-814d-d204f6967425', NULL, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'gdrive',
  '2024_10_01_Formation_QGIS_v2.pptx.pptx', 13631488, 'application/vnd.openxmlformats-officedocument.presentationml.presentation', '1YOvn4c-EsgEQBq1MsO2geOYA73Rc2oGZ', 'https://drive.google.com/file/d/1YOvn4c-EsgEQBq1MsO2geOYA73Rc2oGZ/view', 'https://drive.google.com/uc?export=download&id=1YOvn4c-EsgEQBq1MsO2geOYA73Rc2oGZ',
  ARRAY['formation', 'sig', 'qgis'], 'fr', 88, 109, 181, False, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, gdrive_id = EXCLUDED.gdrive_id;

-- 7. CARTES GÉOLOGIQUES HAUTE RÉSOLUTION (2 CARTES)
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '28c08c8f-cd01-5c24-876a-32c99b0a4d5e', 'Carte Géologique d Aleg (Mauritanie) - 1/200 000', 'الخريطة الجيولوجية لمنطقة ألاك 1/200 000',
  'Carte géologique officielle haute résolution de la feuille d Aleg à échelle 1/200 000 couvrant le bassin sédimentaire de Taoudéni et la ceinture des Mauritanides.',
  'carte-geologique-aleg-200000', 'fd39b423-66ff-5aa2-90de-8582f2ee99ed', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'carte_geologique_aleg_200k.jpg', 15728640, 'image/jpeg', 'https://sites.google.com/sitesv-images-rt/APXyLQfjXQ7L-nU7orRsfgiBz6IUOi-P40hRSVg8K4csWK1jwMYwCt8z1Rha7_qOtwhIIcu7EvjpowvqDEJiHEcUmhLPQQf8jm5UIzk--IOAUZ0vmOJP-5DgtW3pH64JBMNzjXedYxn9yVNoIKCXDHm05hMQy0SEsamEr8LvwVymir4jjJf9DZ_WLjatemNU=w1280', 'https://sites.google.com/sitesv-images-rt/APXyLQfjXQ7L-nU7orRsfgiBz6IUOi-P40hRSVg8K4csWK1jwMYwCt8z1Rha7_qOtwhIIcu7EvjpowvqDEJiHEcUmhLPQQf8jm5UIzk--IOAUZ0vmOJP-5DgtW3pH64JBMNzjXedYxn9yVNoIKCXDHm05hMQy0SEsamEr8LvwVymir4jjJf9DZ_WLjatemNU=w1280',
  ARRAY['carte', 'géologie', 'aleg', 'mauritanides', 'sig'], 'fr', 234, 890, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '3a73e60b-e3c0-59e4-b560-992602c08d7d', 'Carte Géologique d Akjoujt (Mauritanie) - 1/200 000', 'الخريطة الجيولوجية لمنطقة أكجوجت 1/200 000',
  'Carte géologique officielle haute résolution de la zone minière d Akjoujt (Inchiri) à échelle 1/200 000. Référence pour les gisements de cuivre et d or (MCM).',
  'carte-geologique-akjoujt-200000', 'fd39b423-66ff-5aa2-90de-8582f2ee99ed', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'carte_geologique_akjoujt_200k.jpg', 16777216, 'image/jpeg', 'https://sites.google.com/sitesv-images-rt/APXyLQe-OLqDTiNX4ajVLnSh3AARXr70jEVyq0mk4dV7yVMrRwHK3sLjRuWDrRHoYNUMz8u3sW5OTrf1pxUKDaVFrKg4dSDiLjCh4pYzi7GY4vQRlGctwl4_TyUtIqXFzSYIqzDX0KIIbwBbsUluz7XxbSL4Zj-CHEo7ejEGMtGT65_4L6UHXxCbRihNB0W2=w1280', 'https://sites.google.com/sitesv-images-rt/APXyLQe-OLqDTiNX4ajVLnSh3AARXr70jEVyq0mk4dV7yVMrRwHK3sLjRuWDrRHoYNUMz8u3sW5OTrf1pxUKDaVFrKg4dSDiLjCh4pYzi7GY4vQRlGctwl4_TyUtIqXFzSYIqzDX0KIIbwBbsUluz7XxbSL4Zj-CHEo7ejEGMtGT65_4L6UHXxCbRihNB0W2=w1280',
  ARRAY['carte', 'géologie', 'akjoujt', 'inchiri', 'cuivre', 'or', 'mcm'], 'fr', 312, 1150, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;

-- 8. COURS VIDÉO YOUTUBE INTÉGRÉS (11 COURS)
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  'a451a74b-baf6-5bbb-b617-682fe4c8419f', 'Cours QGIS 1 : Introduction générale et interface', 'كورس QGIS 1 | مقدمة عامة عن البرنامج وشرح الواجهة',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-gPC9C9Ld9LE', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'gPC9C9Ld9LE.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=gPC9C9Ld9LE', 'https://img.youtube.com/vi/gPC9C9Ld9LE/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '9d45ad7e-a99f-51c0-8dcc-0896cd1d2e08', 'Cours QGIS 2 : Ajout des couches cartographiques et Browser', 'كورس QGIS 2 | طرق إضافة الطبقات للبرنامج + وظيفة Browser',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-xQHPx9WUOmU', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'xQHPx9WUOmU.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=xQHPx9WUOmU', 'https://img.youtube.com/vi/xQHPx9WUOmU/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '37a4632c-9f39-5acd-af35-dfbbb6b17bfb', 'ArcGIS : Géoréférencement de carte dans ArcMap', 'ArcGIS | اسهل طريقة لعمل الارجاع الجغرافي للخريطة (Géoréférencement ArcMap)',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-m9rV9E0452M', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'm9rV9E0452M.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=m9rV9E0452M', 'https://img.youtube.com/vi/m9rV9E0452M/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '080a7cec-a413-5136-81d3-84cdea9df1f2', 'ArcGIS : Traitement d image satellitaire', 'معالجة الصورة الفضائية باستخدام برنامج Arc GIS',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-jEjpFUlzxTA', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'jEjpFUlzxTA.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=jEjpFUlzxTA', 'https://img.youtube.com/vi/jEjpFUlzxTA/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '4d0b3f6a-ec5a-507b-8f59-3fc142167ab6', 'ArcGIS : Systèmes de coordonnées pour fichiers shapefile', 'تعريف وتغيير نظام الاحداثيات لاي ملف shapeFile في برنامج ArcMap',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-ktts7R81c6g', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'ktts7R81c6g.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=ktts7R81c6g', 'https://img.youtube.com/vi/ktts7R81c6g/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '2c66d7f0-9431-5408-8df1-4c691ffa8539', 'ArcGIS : Création d une carte de zone d étude pour débutants', 'تعلم بالخطوات - إنشاء خريطة منطقة الدراسة بواسطة ArcMap للمبتدئين',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-RsjjWq4gu-I', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'RsjjWq4gu-I.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=RsjjWq4gu-I', 'https://img.youtube.com/vi/RsjjWq4gu-I/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '8b807dd6-a6ec-52f4-bd2f-f89cc4101849', 'Cours complet ArcGIS Pro (Niveau débutant et intermédiaire)', 'كورس ArcGIS Pro كامل فى فيديو واحد (المستوى المبتدئ + المتوسط)',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-kgV-AENc1hQ', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'kgV-AENc1hQ.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=kgV-AENc1hQ', 'https://img.youtube.com/vi/kgV-AENc1hQ/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '450e9818-5959-5bc9-92ce-f329b6c8ff8d', 'ENVI 5 : Introduction par Dr. Rasha Saber Naoufal', 'مقدمة شرح Envi 5 للدكتورة رشا صابر نوفل (0)',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-C3aQQ7m5BKo', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'C3aQQ7m5BKo.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=C3aQQ7m5BKo', 'https://img.youtube.com/vi/C3aQQ7m5BKo/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '0c1a74bf-3889-53a4-be80-793ba76d99b3', 'ENVI 5 : Propriétés générales du logiciel', '1- شرح Envi 5 للدكتورة رشا صابر نوفل (الخصائص العامة)',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-y3e-Z0PIXyU', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'y3e-Z0PIXyU.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=y3e-Z0PIXyU', 'https://img.youtube.com/vi/y3e-Z0PIXyU/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  '09343b9f-0662-5d6a-91d6-351c8f33c85a', 'ENVI 5 : Découpage et extraction de zone spatiale', '2- شرح Envi 5 للدكتورة رشا صابر نوفل (قطع جزء من الصورة الفضائية)',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-Ou-t0ZGw-Yg', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'Ou-t0ZGw-Yg.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=Ou-t0ZGw-Yg', 'https://img.youtube.com/vi/Ou-t0ZGw-Yg/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;
INSERT INTO public.documents (
  id, title, title_ar, description, slug, category_id, author_id, status, source,
  file_name, file_size, file_type, external_url, thumbnail_url,
  tags, language, download_count, view_count, is_featured, is_free
) VALUES (
  'dc387c09-a80d-5b11-8995-1919cab02b9c', 'ENVI 5 : Classification non supervisée des images spatiales', '3- شرح Envi 5 للدكتورة رشا صابر نوفل (تصنيف الصور الفضائية - غير اشرافى)',
  'Cours vidéo pratique disponible en accès libre sur la plateforme GeoRecherche.',
  'cours-video-L0dJb9xEisM', 'adbd1d2d-caec-52a8-814d-d204f6967425', (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1), 'published', 'external',
  'L0dJb9xEisM.mp4', 0, 'video/youtube', 'https://www.youtube.com/watch?v=L0dJb9xEisM', 'https://img.youtube.com/vi/L0dJb9xEisM/maxresdefault.jpg',
  ARRAY['vidéo', 'formation', 'sig', 'youtube'], 'mixed', 45, 420, true, true
) ON CONFLICT (slug) DO UPDATE SET title = EXCLUDED.title, external_url = EXCLUDED.external_url;

-- 9. ANNONCES INITIALES
INSERT INTO public.announcements (
  id, title_fr, title_ar, content_fr, content_ar, type, is_active, created_by
) VALUES (
  'c0a66df7-ac1e-589c-a9d1-ca78b8f4b4c7', 
  'Bienvenue sur la nouvelle plateforme GeoRecherche !',
  'مرحباً بكم في منصة GeoRecherche الجديدة للبحث الجيولوجي والجامعي !',
  'Toutes les ressources de l Université de Nouakchott ont été migrées et enrichies. Consultez vos cours, téléchargez les cartes géologiques et accédez aux mémoires de recherche.',
  'تم ترحيل وتطوير كافة موارد جامعة نواكشوط بنجاح. يمكنكم تصفح الدروس وتحميل الخرائط ومذكرات التخرج مجاناً.',
  'success', true, (SELECT id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000001' LIMIT 1)
) ON CONFLICT (id) DO NOTHING;