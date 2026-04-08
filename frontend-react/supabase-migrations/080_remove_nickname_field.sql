-- 080: Remove nickname field from profiles and realm_profiles tables
-- Nickname is redundant since we use username as the primary display name

-- Remove nickname column from profiles table
ALTER TABLE public.profiles 
DROP COLUMN IF EXISTS nickname;

-- Remove nickname column from realm_profiles table  
ALTER TABLE public.realm_profiles
DROP COLUMN IF EXISTS nickname;

-- Update get_display_profile function to remove nickname references
CREATE OR REPLACE FUNCTION public.get_display_profile(
  p_user_id uuid,
  p_realm_id uuid DEFAULT NULL
)
RETURNS TABLE (
  user_id uuid,
  realm_id uuid,
  display_name text,
  tag text,
  avatar_url text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id AS user_id,
    COALESCE(rp.realm_id, p_realm_id) AS realm_id,
    COALESCE(rp.username, p.username) AS display_name,
    COALESCE(rp.tag, p.tag) AS tag,
    COALESCE(rp.avatar, p.avatar, p.avatar_url) AS avatar_url
  FROM public.profiles p
  LEFT JOIN public.realm_profiles rp
    ON rp.user_id = p.id
   AND (p_realm_id IS NOT NULL AND rp.realm_id = p_realm_id)
  WHERE p.id = p_user_id;
END;
$$;

COMMENT ON FUNCTION public.get_display_profile(uuid, uuid) IS
  'Resolve display name, tag and avatar for a user in a given realm (or globally when realm is NULL), using realm_profiles when present and falling back to profiles. Nickname field removed - only username is used.';

-- Update search_articles to use only username (no nickname references)
-- This is handled by get_display_profile function above

-- Update for_you_feed to use only username (no nickname references)  
-- This is handled by get_display_profile function above

-- Add a function to generate random username for new users
CREATE OR REPLACE FUNCTION public.generate_random_username()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  adjectives TEXT[] := ARRAY['happy', 'clever', 'brave', 'swift', 'bright', 'calm', 'bold', 'kind', 'wise', 'quick'];
  nouns TEXT[] := ARRAY['fox', 'wolf', 'eagle', 'lion', 'bear', 'hawk', 'deer', 'owl', 'tiger', 'shark'];
  random_adj TEXT;
  random_noun TEXT;
  random_num INTEGER;
  new_username TEXT;
BEGIN
  SELECT adjectives[floor(random() * array_length(adjectives, 1)) + 1]
  INTO random_adj;
  
  SELECT nouns[floor(random() * array_length(nouns, 1)) + 1]
  INTO random_noun;
  
  random_num := floor(random() * 9000) + 1000; -- 4-digit number
  
  new_username := random_adj || '_' || random_noun || '_' || random_num;
  
  -- Ensure username is unique
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = new_username) LOOP
    random_num := floor(random() * 9000) + 1000;
    new_username := random_adj || '_' || random_noun || '_' || random_num;
  END LOOP;
  
  RETURN new_username;
END;
$$;

COMMENT ON FUNCTION public.generate_random_username() IS
  'Generate a random unique username in format: adjective_noun_#### (e.g., clever_fox_1234)';
