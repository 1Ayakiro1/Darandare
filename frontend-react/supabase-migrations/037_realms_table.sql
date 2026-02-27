-- 037: Realms table (IT, Science, Life) for three-realms architecture
-- Design: docs/plans/2026-02-26-three-realms-it-science-life-design.md

CREATE TABLE IF NOT EXISTS public.realms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_realms_slug ON public.realms(slug);
COMMENT ON TABLE public.realms IS 'Realms: IT, Science, Life; path-based routing and realm-scoped content';

-- Seed: IT (0), Science (1), Life (2)
INSERT INTO public.realms (slug, name, sort_order) VALUES
  ('it', 'IT', 0),
  ('science', 'Science', 1),
  ('life', 'Life', 2)
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order;

ALTER TABLE public.realms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read realms"
  ON public.realms FOR SELECT USING (true);
