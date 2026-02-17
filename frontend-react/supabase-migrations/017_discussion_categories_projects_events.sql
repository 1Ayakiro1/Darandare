-- ============================================================
-- 017: Add Projects and Events groups + categories
-- ============================================================

INSERT INTO public.discussion_categories (group_name, name, slug, description, sort_order) VALUES
  ('Projects', 'Side projects', 'side-projects', 'Share and discuss side projects', 250),
  ('Projects', 'Collaboration', 'collaboration', 'Find collaborators and team up', 260),
  ('Projects', 'Ideas & Feedback', 'ideas-feedback', 'Pitch ideas and get feedback', 270),
  ('Events', 'Conferences', 'conferences', 'Conferences and big events', 700),
  ('Events', 'Meetups', 'meetups', 'Local meetups and community events', 710),
  ('Events', 'Webinars', 'webinars', 'Online workshops and webinars', 720)
ON CONFLICT (slug) DO UPDATE SET
  group_name = EXCLUDED.group_name,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;
