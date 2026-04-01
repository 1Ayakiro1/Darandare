ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS promo_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS promo_title text,
  ADD COLUMN IF NOT EXISTS promo_description text,
  ADD COLUMN IF NOT EXISTS promo_link_url text,
  ADD COLUMN IF NOT EXISTS promo_banner_url text;

CREATE OR REPLACE FUNCTION public.enforce_premium_profile_promo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.promo_enabled IS TRUE OR NEW.promo_title IS NOT NULL OR NEW.promo_description IS NOT NULL OR NEW.promo_link_url IS NOT NULL OR NEW.promo_banner_url IS NOT NULL) THEN
    IF NOT public.check_user_subscription(NEW.id) THEN
      RAISE EXCEPTION 'Premium subscription required';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_enforce_premium_profile_promo ON public.profiles;
CREATE TRIGGER tr_enforce_premium_profile_promo
  BEFORE INSERT OR UPDATE OF promo_enabled, promo_title, promo_description, promo_link_url, promo_banner_url
  ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_premium_profile_promo();

CREATE OR REPLACE FUNCTION public.enforce_premium_image_uploads()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.folder IN ('avatars', 'covers') AND NEW.mime_type IN ('image/gif', 'image/webp') THEN
    IF NOT public.check_user_subscription(NEW.user_id) THEN
      RAISE EXCEPTION 'Premium subscription required for animated profile images';
    END IF;
  END IF;

  IF NEW.folder IN ('profile-ads') THEN
    IF NOT public.check_user_subscription(NEW.user_id) THEN
      RAISE EXCEPTION 'Premium subscription required for profile ads';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_enforce_premium_image_uploads ON public.image_uploads;
CREATE TRIGGER tr_enforce_premium_image_uploads
  BEFORE INSERT ON public.image_uploads
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_premium_image_uploads();

