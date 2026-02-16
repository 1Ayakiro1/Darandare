-- Migration 015: Collections (phase 1 — private only)
-- Tables: collections, collection_articles. RLS: owner-only. Extensible for public/slug/editorial later.

-- ============================================================
-- 1. collections
-- ============================================================
CREATE TABLE public.collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  is_public boolean NOT NULL DEFAULT false,
  slug text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.collections IS 'User collections of articles. Phase 1: private only (owner_id = auth.uid()).';
COMMENT ON COLUMN public.collections.is_public IS 'For phase 2: public shareable list.';
COMMENT ON COLUMN public.collections.slug IS 'For phase 2: shareable URL slug.';

CREATE INDEX idx_collections_owner_id ON public.collections(owner_id);
CREATE INDEX idx_collections_owner_created ON public.collections(owner_id, created_at DESC);

-- ============================================================
-- 2. collection_articles
-- ============================================================
CREATE TABLE public.collection_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  position int NOT NULL DEFAULT 0,
  added_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(collection_id, article_id)
);

COMMENT ON TABLE public.collection_articles IS 'Articles in a collection. position for ordering (e.g. learning path).';
COMMENT ON COLUMN public.collection_articles.position IS 'Order within collection; higher = later.';

CREATE INDEX idx_collection_articles_collection_id ON public.collection_articles(collection_id);
CREATE INDEX idx_collection_articles_collection_position ON public.collection_articles(collection_id, position);

-- ============================================================
-- 3. RLS
-- ============================================================
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_articles ENABLE ROW LEVEL SECURITY;

-- collections: only owner can do anything
CREATE POLICY "collections_select_own"
  ON public.collections FOR SELECT
  USING (owner_id = auth.uid());

CREATE POLICY "collections_insert_own"
  ON public.collections FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "collections_update_own"
  ON public.collections FOR UPDATE
  USING (owner_id = auth.uid());

CREATE POLICY "collections_delete_own"
  ON public.collections FOR DELETE
  USING (owner_id = auth.uid());

-- collection_articles: only if user owns the collection
CREATE POLICY "collection_articles_select_own"
  ON public.collection_articles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.collections c
      WHERE c.id = collection_articles.collection_id AND c.owner_id = auth.uid()
    )
  );

CREATE POLICY "collection_articles_insert_own"
  ON public.collection_articles FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.collections c
      WHERE c.id = collection_articles.collection_id AND c.owner_id = auth.uid()
    )
  );

CREATE POLICY "collection_articles_update_own"
  ON public.collection_articles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.collections c
      WHERE c.id = collection_articles.collection_id AND c.owner_id = auth.uid()
    )
  );

CREATE POLICY "collection_articles_delete_own"
  ON public.collection_articles FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.collections c
      WHERE c.id = collection_articles.collection_id AND c.owner_id = auth.uid()
    )
  );

-- ============================================================
-- 4. Trigger: collections.updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER collections_updated_at
  BEFORE UPDATE ON public.collections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
