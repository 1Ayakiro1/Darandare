-- 040: Realm-scoped profile table (realm_profiles)
-- One row per (user, realm). Onboarding creates rows for all realms with same data.
-- Existing users: backfill from profiles for realm_id = IT.

CREATE TABLE IF NOT EXISTS public.realm_profiles (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  realm_id uuid NOT NULL REFERENCES public.realms(id) ON DELETE CASCADE,
  username text,
  nickname text,
  tag text,
  bio text,
  avatar text,
  cover_image text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, realm_id)
);

CREATE INDEX IF NOT EXISTS idx_realm_profiles_realm_user ON public.realm_profiles(realm_id, user_id);
COMMENT ON TABLE public.realm_profiles IS 'Profile data per user per realm (IT, Science, Life). Onboarding creates one row per realm with same data.';

ALTER TABLE public.realm_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read realm_profiles"
  ON public.realm_profiles FOR SELECT USING (true);

CREATE POLICY "Users can insert own realm_profiles"
  ON public.realm_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own realm_profiles"
  ON public.realm_profiles FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Backfill: copy from profiles for all users, realm_id = IT
INSERT INTO public.realm_profiles (user_id, realm_id, username, nickname, tag, bio, avatar, cover_image, created_at, updated_at)
SELECT
  p.id,
  (SELECT id FROM public.realms WHERE slug = 'it' LIMIT 1),
  p.username,
  p.nickname,
  p.tag,
  p.bio,
  COALESCE(p.avatar, p.avatar_url),
  COALESCE(p.cover_image, p.cover_url),
  p.created_at,
  p.updated_at
FROM public.profiles p
ON CONFLICT (user_id, realm_id) DO NOTHING;
