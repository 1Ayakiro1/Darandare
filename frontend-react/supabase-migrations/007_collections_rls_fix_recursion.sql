-- Fix: infinite recursion in RLS between collections and collection_members.
-- collections SELECT → collection_members; collection_members SELECT → collections → ...
-- Break cycle by checking membership in a SECURITY DEFINER function (bypasses RLS).

-- Helper: check if user is member of collection (no RLS recursion)
CREATE OR REPLACE FUNCTION public.user_is_collection_member(p_collection_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.collection_members m
    WHERE m.collection_id = p_collection_id AND m.user_id = p_user_id
  );
$$;

COMMENT ON FUNCTION public.user_is_collection_member IS 'Used by RLS to avoid recursion: collections ↔ collection_members.';

-- Recreate collections SELECT policy using the helper (no direct read of collection_members)
DROP POLICY IF EXISTS "collections_select_public" ON public.collections;
CREATE POLICY "collections_select_public"
  ON public.collections FOR SELECT
  USING (
    is_public = true
    OR owner_id = auth.uid()
    OR public.user_is_collection_member(id, auth.uid())
  );
