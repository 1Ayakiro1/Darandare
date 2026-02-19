-- ============================================================
-- 018: Hubs (feed taxonomy) and user hub subscriptions
-- Tables: hub_groups, hubs, user_hub_subscriptions, article_hubs, post_hubs
-- RPC: toggle_hub_subscription
-- ============================================================

-- hub_groups: top-level grouping (e.g. Development, Career)
CREATE TABLE IF NOT EXISTS public.hub_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_hub_groups_sort ON public.hub_groups(sort_order);
COMMENT ON TABLE public.hub_groups IS 'Groups of hubs for feed settings (e.g. Development, Career)';

-- hubs: individual topics (e.g. Frontend, Backend)
CREATE TABLE IF NOT EXISTS public.hubs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.hub_groups(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(group_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_hubs_group ON public.hubs(group_id);
CREATE INDEX IF NOT EXISTS idx_hubs_sort ON public.hubs(group_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_hubs_slug ON public.hubs(slug);
COMMENT ON TABLE public.hubs IS 'Feed hubs (topics); user subscribes to hubs to personalize feed';

-- user_hub_subscriptions: which hubs a user follows
CREATE TABLE IF NOT EXISTS public.user_hub_subscriptions (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  hub_id uuid NOT NULL REFERENCES public.hubs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, hub_id)
);

CREATE INDEX IF NOT EXISTS idx_user_hub_subscriptions_hub ON public.user_hub_subscriptions(hub_id);
COMMENT ON TABLE public.user_hub_subscriptions IS 'User subscriptions to hubs for feed personalization';

-- article_hubs: many-to-many articles <-> hubs
CREATE TABLE IF NOT EXISTS public.article_hubs (
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  hub_id uuid NOT NULL REFERENCES public.hubs(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, hub_id)
);

CREATE INDEX IF NOT EXISTS idx_article_hubs_hub ON public.article_hubs(hub_id);
COMMENT ON TABLE public.article_hubs IS 'Which hubs an article belongs to';

-- post_hubs: many-to-many posts <-> hubs
CREATE TABLE IF NOT EXISTS public.post_hubs (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  hub_id uuid NOT NULL REFERENCES public.hubs(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, hub_id)
);

CREATE INDEX IF NOT EXISTS idx_post_hubs_hub ON public.post_hubs(hub_id);
COMMENT ON TABLE public.post_hubs IS 'Which hubs a post belongs to';

-- RLS: hub_groups, hubs — public read
ALTER TABLE public.hub_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hubs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read hub_groups"
  ON public.hub_groups FOR SELECT USING (true);

CREATE POLICY "Anyone can read hubs"
  ON public.hubs FOR SELECT USING (true);

-- RLS: user_hub_subscriptions — user sees/edits own
ALTER TABLE public.user_hub_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own hub subscriptions"
  ON public.user_hub_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own hub subscriptions"
  ON public.user_hub_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own hub subscriptions"
  ON public.user_hub_subscriptions FOR DELETE
  USING (auth.uid() = user_id);

-- RLS: article_hubs — public read; insert/update/delete by article author or admin
ALTER TABLE public.article_hubs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read article_hubs"
  ON public.article_hubs FOR SELECT USING (true);

CREATE POLICY "Article author or admin can manage article_hubs"
  ON public.article_hubs FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_hubs.article_id
        AND (a.author_id = auth.uid() OR EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid() AND p.role IN ('admin', 'super_admin')
        ))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_hubs.article_id
        AND (a.author_id = auth.uid() OR EXISTS (
          SELECT 1 FROM public.profiles p
          WHERE p.id = auth.uid() AND p.role IN ('admin', 'super_admin')
        ))
    )
  );

-- RLS: post_hubs — public read; insert/update/delete by post author or admin
ALTER TABLE public.post_hubs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read post_hubs"
  ON public.post_hubs FOR SELECT USING (true);

CREATE POLICY "Post author or admin can manage post_hubs"
  ON public.post_hubs FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_hubs.post_id
        AND (p.author_id = auth.uid() OR EXISTS (
          SELECT 1 FROM public.profiles pr
          WHERE pr.id = auth.uid() AND pr.role IN ('admin', 'super_admin')
        ))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_hubs.post_id
        AND (p.author_id = auth.uid() OR EXISTS (
          SELECT 1 FROM public.profiles pr
          WHERE pr.id = auth.uid() AND pr.role IN ('admin', 'super_admin')
        ))
    )
  );

-- RPC: toggle hub subscription (insert or delete for current user)
CREATE OR REPLACE FUNCTION public.toggle_hub_subscription(p_hub_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_subscribed boolean;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.hubs WHERE id = p_hub_id) THEN
    RAISE EXCEPTION 'Hub not found';
  END IF;

  IF EXISTS (SELECT 1 FROM public.user_hub_subscriptions WHERE user_id = v_user_id AND hub_id = p_hub_id) THEN
    DELETE FROM public.user_hub_subscriptions WHERE user_id = v_user_id AND hub_id = p_hub_id;
    v_subscribed := false;
  ELSE
    INSERT INTO public.user_hub_subscriptions (user_id, hub_id) VALUES (v_user_id, p_hub_id)
    ON CONFLICT (user_id, hub_id) DO NOTHING;
    v_subscribed := true;
  END IF;

  RETURN jsonb_build_object('subscribed', v_subscribed, 'hub_id', p_hub_id);
END;
$$;

COMMENT ON FUNCTION public.toggle_hub_subscription(uuid) IS 'Toggle current user subscription to a hub; returns { subscribed, hub_id }';

-- Seed: 2–3 groups and hubs (Development: Frontend, Backend, DevOps; optional Career)
INSERT INTO public.hub_groups (id, name, slug, sort_order) VALUES
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Development', 'development', 10),
  ('a0000002-0002-4000-8000-000000000002'::uuid, 'Career', 'career', 20)
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order;

INSERT INTO public.hubs (group_id, name, slug, description, sort_order) VALUES
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Frontend', 'frontend', 'React, Vue, CSS, a11y', 10),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Backend', 'backend', 'Servers, APIs, Node, Go, Python', 20),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'DevOps', 'devops', 'CI/CD, Docker, Kubernetes', 30),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Mobile', 'mobile', 'iOS, Android, React Native, Flutter', 40),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'AI / ML', 'ai-ml', 'Machine learning, LLMs', 50),
  ('a0000002-0002-4000-8000-000000000002'::uuid, 'Career', 'career', 'Jobs, interviews, remote work', 10)
ON CONFLICT (group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;
