-- 075: RPC to return blogs the current user is subscribed to (optionally filtered by realm).
-- Single round-trip, correct realm logic in DB (realm_id = p_realm_id OR realm_id IS NULL when scoped).
-- Replaces two-step client flow (blog_subscriptions + blogs filter) and avoids .or()/RLS edge cases.

CREATE OR REPLACE FUNCTION public.get_my_subscribed_blogs(p_realm_id uuid DEFAULT NULL)
RETURNS TABLE(
  id uuid,
  name text,
  slug text,
  avatar_url text,
  owner_id uuid,
  realm_id uuid
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    b.id,
    b.name,
    b.slug,
    b.avatar_url,
    b.owner_id,
    b.realm_id
  FROM public.blog_subscriptions bs
  JOIN public.blogs b ON b.id = bs.blog_id
  WHERE bs.user_id = auth.uid()
    AND (
      p_realm_id IS NULL
      OR b.realm_id = p_realm_id
      OR b.realm_id IS NULL
    )
  ORDER BY b.name;
$$;

COMMENT ON FUNCTION public.get_my_subscribed_blogs(uuid) IS
  'Returns blogs the current user is subscribed to. When p_realm_id is set, only blogs in that realm or with no realm (legacy). Used by sidebar and feed.';
