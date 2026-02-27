-- 054: Enforce nickname (username) max 24 chars and profile tag 3–24 chars on profiles and realm_profiles.

-- Normalize existing data: truncate username/nickname to 24 chars
UPDATE public.profiles
SET
  username = left(username, 24),
  nickname = left(nickname, 24)
WHERE char_length(COALESCE(username, '')) > 24 OR char_length(COALESCE(nickname, '')) > 24;

UPDATE public.realm_profiles
SET
  username = left(username, 24),
  nickname = left(nickname, 24)
WHERE char_length(COALESCE(username, '')) > 24 OR char_length(COALESCE(nickname, '')) > 24;

-- Normalize tag: set to NULL where outside 3–24 (so CHECK can apply)
UPDATE public.profiles
SET tag = NULL
WHERE tag IS NOT NULL AND (char_length(tag) < 3 OR char_length(tag) > 24);

UPDATE public.realm_profiles
SET tag = NULL
WHERE tag IS NOT NULL AND (char_length(tag) < 3 OR char_length(tag) > 24);

-- profiles: add CHECK constraints (skip if table/columns differ in your project)
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_username_max_length CHECK (username IS NULL OR char_length(username) <= 24),
  ADD CONSTRAINT profiles_nickname_max_length CHECK (nickname IS NULL OR char_length(nickname) <= 24),
  ADD CONSTRAINT profiles_tag_length CHECK (tag IS NULL OR (char_length(tag) >= 3 AND char_length(tag) <= 24));

ALTER TABLE public.realm_profiles
  ADD CONSTRAINT realm_profiles_username_max_length CHECK (username IS NULL OR char_length(username) <= 24),
  ADD CONSTRAINT realm_profiles_nickname_max_length CHECK (nickname IS NULL OR char_length(nickname) <= 24),
  ADD CONSTRAINT realm_profiles_tag_length CHECK (tag IS NULL OR (char_length(tag) >= 3 AND char_length(tag) <= 24));
