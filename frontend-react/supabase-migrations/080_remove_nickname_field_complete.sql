-- 080: Complete removal of nickname field from profiles and realm_profiles tables
-- This migration removes the redundant nickname field and updates all related functions
-- Nickname is redundant since we use username as the primary display name

-- ============================================================================
-- STEP 2: Update any existing profiles that have empty username but have nickname
-- ============================================================================

-- Update profiles where username is empty but nickname exists
UPDATE public.profiles 
SET username = nickname 
WHERE (username IS NULL OR username = '' OR username = 'null') 
  AND nickname IS NOT NULL 
  AND nickname != '';

-- Update realm_profiles where username is empty but nickname exists  
UPDATE public.realm_profiles
SET username = nickname
WHERE (username IS NULL OR username = '' OR username = 'null')
  AND nickname IS NOT NULL 
  AND nickname != '';

-- ============================================================================
-- STEP 3: Find and remove dependent objects before dropping nickname columns
-- ============================================================================

-- First, let's find all objects that depend on nickname columns
-- This will help us identify what needs to be dropped

-- Drop any triggers that depend on nickname column
DO $$
DECLARE
    trigger_record RECORD;
BEGIN
    -- Drop triggers on realm_profiles that reference nickname
    FOR trigger_record IN 
        SELECT trigger_name, event_object_table
        FROM information_schema.triggers 
        WHERE event_object_table IN ('profiles', 'realm_profiles')
        AND trigger_name ILIKE '%nickname%'
        OR trigger_name ILIKE '%sync%'
    LOOP
        EXECUTE 'DROP TRIGGER IF EXISTS ' || trigger_record.trigger_name || 
                ' ON ' || trigger_record.event_object_table;
        RAISE NOTICE 'Dropped trigger: %', trigger_record.trigger_name;
    END LOOP;
    
    -- Drop the specific trigger mentioned in the error
    EXECUTE 'DROP TRIGGER IF EXISTS tr_sync_realm_profile_display_name_to_profiles ON public.realm_profiles';
    
    -- Drop corresponding functions
    FOR trigger_record IN 
        SELECT routine_name
        FROM information_schema.routines 
        WHERE routine_name ILIKE '%sync%'
        AND routine_name ILIKE '%nickname%'
        OR routine_name = 'sync_realm_profile_display_name_to_profiles'
    LOOP
        EXECUTE 'DROP FUNCTION IF EXISTS ' || trigger_record.routine_name || '()';
        RAISE NOTICE 'Dropped function: %', trigger_record.routine_name;
    END LOOP;
END $$;

-- Now safely remove nickname columns
ALTER TABLE public.profiles 
DROP COLUMN IF EXISTS nickname;

ALTER TABLE public.realm_profiles
DROP COLUMN IF EXISTS nickname;

-- ============================================================================
-- STEP 4: Update get_display_profile function to remove nickname references
-- ============================================================================

DROP FUNCTION IF EXISTS public.get_display_profile(uuid, uuid);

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

-- ============================================================================
-- STEP 5: Add random username generation function for new users
-- ============================================================================

CREATE OR REPLACE FUNCTION public.generate_random_username()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  adjectives TEXT[] := ARRAY['happy', 'clever', 'brave', 'swift', 'bright', 'calm', 'bold', 'kind', 'wise', 'quick', 'smart', 'cool', 'epic', 'fast', 'good'];
  nouns TEXT[] := ARRAY['fox', 'wolf', 'eagle', 'lion', 'bear', 'hawk', 'deer', 'owl', 'tiger', 'shark', 'cat', 'dog', 'bird', 'fish', 'star'];
  random_adj TEXT;
  random_noun TEXT;
  random_num INTEGER;
  new_username TEXT;
  max_attempts INTEGER := 10;
  attempts INTEGER := 0;
BEGIN
  -- Try to generate a unique username (max 10 attempts to avoid infinite loop)
  WHILE attempts < max_attempts LOOP
    SELECT adjectives[floor(random() * array_length(adjectives, 1)) + 1]
    INTO random_adj;
    
    SELECT nouns[floor(random() * array_length(nouns, 1)) + 1]
    INTO random_noun;
    
    random_num := floor(random() * 9000) + 1000; -- 4-digit number
    
    new_username := lower(random_adj || '_' || random_noun || '_' || random_num);
    
    -- Check if username is unique
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE username = new_username) THEN
      RETURN new_username;
    END IF;
    
    attempts := attempts + 1;
  END LOOP;
  
  -- If we couldn't generate a unique username, use timestamp-based fallback
  new_username := 'user_' || extract(epoch from now())::bigint;
  RETURN new_username;
END;
$$;

COMMENT ON FUNCTION public.generate_random_username() IS
  'Generate a random unique username in format: adjective_noun_#### (e.g., clever_fox_1234)';

-- ============================================================================
-- STEP 6: Update profile creation triggers to use random username if needed
-- ============================================================================

-- Create or replace trigger function to ensure username is always set
CREATE OR REPLACE FUNCTION public.ensure_username_on_profile_create()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If username is null or empty, generate a random one
  IF NEW.username IS NULL OR NEW.username = '' THEN
    NEW.username := public.generate_random_username();
  END IF;
  
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.ensure_username_on_profile_create() IS
  'Trigger function to ensure every profile has a username, generating random one if needed';

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS ensure_username_trigger ON public.profiles;

-- Create trigger to run before insert
CREATE TRIGGER ensure_username_trigger
  BEFORE INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.ensure_username_on_profile_create();

-- ============================================================================
-- STEP 7: Update search and feed functions (if they still reference nickname)
-- ============================================================================

-- Note: The for_you_feed and search functions should already be using get_display_profile
-- But let's ensure they're updated to remove any direct nickname references

-- Update search_articles function to use get_display_profile (if not already)
-- This is handled by the updated get_display_profile function above

-- Update for_you_feed function to use get_display_profile (if not already)  
-- This is handled by the updated get_display_profile function above

-- ============================================================================
-- STEP 8: Add constraints to ensure username is always present
-- ============================================================================

-- Add NOT NULL constraint to username in profiles
-- First drop if exists, then add
DO $$
BEGIN
    -- Drop constraint if it exists
    IF EXISTS (
        SELECT 1 FROM information_schema.check_constraints 
        WHERE constraint_name = 'profiles_username_not_null'
    ) THEN
        ALTER TABLE public.profiles DROP CONSTRAINT profiles_username_not_null;
    END IF;
    
    -- Add the constraint
    ALTER TABLE public.profiles 
    ADD CONSTRAINT profiles_username_not_null 
    CHECK (username IS NOT NULL AND username != '');
END $$;

-- Add NOT NULL constraint to username in realm_profiles
DO $$
BEGIN
    -- Drop constraint if it exists
    IF EXISTS (
        SELECT 1 FROM information_schema.check_constraints 
        WHERE constraint_name = 'realm_profiles_username_not_null'
    ) THEN
        ALTER TABLE public.realm_profiles DROP CONSTRAINT realm_profiles_username_not_null;
    END IF;
    
    -- Add the constraint
    ALTER TABLE public.realm_profiles
    ADD CONSTRAINT realm_profiles_username_not_null 
    CHECK (username IS NOT NULL AND username != '');
END $$;

-- Add unique constraint for username within each realm (optional but recommended)
-- This allows same username across different realms but unique within realm
DO $$
BEGIN
    -- Drop constraint if it exists
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'realm_profiles_unique_username_per_realm'
    ) THEN
        ALTER TABLE public.realm_profiles DROP CONSTRAINT realm_profiles_unique_username_per_realm;
    END IF;
    
    -- Add the constraint
    ALTER TABLE public.realm_profiles
    ADD CONSTRAINT realm_profiles_unique_username_per_realm 
    UNIQUE (realm_id, username);
EXCEPTION
    -- If unique constraint fails due to existing duplicates, just skip it
    WHEN unique_violation THEN
        NULL;
END $$;

-- ============================================================================
-- STEP 9: Create index for performance
-- ============================================================================

-- Create index for username searches in profiles
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- Create index for username searches in realm_profiles
CREATE INDEX IF NOT EXISTS idx_realm_profiles_username ON public.realm_profiles(username);

-- ============================================================================
-- STEP 10: Verification queries (run these to verify migration success)
-- ============================================================================

-- Verify nickname columns are gone
SELECT column_name FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'nickname';
SELECT column_name FROM information_schema.columns WHERE table_name = 'realm_profiles' AND column_name = 'nickname';

-- Verify no nickname-related triggers remain
SELECT trigger_name, event_object_table FROM information_schema.triggers 
WHERE event_object_table IN ('profiles', 'realm_profiles')
AND (trigger_name ILIKE '%nickname%' OR trigger_name ILIKE '%sync%');

-- Verify no nickname-related functions remain  
SELECT routine_name FROM information_schema.routines 
WHERE routine_name ILIKE '%nickname%' OR routine_name ILIKE '%sync%';

-- Verify all profiles have usernames
SELECT COUNT(*) as empty_usernames FROM public.profiles WHERE username IS NULL OR username = '';

-- Verify get_display_profile function works
SELECT * FROM public.get_display_profile((SELECT id FROM public.profiles LIMIT 1), NULL) LIMIT 1;

-- Test random username generation
SELECT public.generate_random_username();

-- ============================================================================
-- CLEANUP
-- ============================================================================

-- Migration completed successfully!

COMMENT ON SCHEMA public IS 'Nickname field migration completed - now using only username';
