-- Fix notification triggers to include comment_id for navigation to specific comments
-- This enables deep-linking from notifications to the exact comment/reply

-- 1. Fix notify_on_discussion_reply: add comment_id (the reply ID) so we can navigate to the specific reply
CREATE OR REPLACE FUNCTION public.notify_on_discussion_reply()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_discussion_author_id uuid;
BEGIN
  SELECT d.author_id INTO v_discussion_author_id
  FROM public.discussions d
  WHERE d.id = NEW.discussion_id;
  IF v_discussion_author_id IS NULL OR v_discussion_author_id = NEW.author_id THEN
    RETURN NEW;
  END IF;
  -- Now includes comment_id (the reply id) for navigation to specific reply
  INSERT INTO public.notifications (user_id, type, actor_id, discussion_id, comment_id, is_read)
  VALUES (v_discussion_author_id, 'discussion_reply', NEW.author_id, NEW.discussion_id, NEW.id, false);
  RETURN NEW;
END;
$function$;

-- 2. Fix notify_on_post_comment: add post_id and comment_id for navigation
CREATE OR REPLACE FUNCTION public.notify_on_post_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_post_author_id uuid;
BEGIN
  SELECT p.author_id INTO v_post_author_id
  FROM public.posts p
  WHERE p.id = NEW.post_id;
  IF v_post_author_id IS NULL OR v_post_author_id = NEW.author_id THEN
    RETURN NEW;
  END IF;
  -- Now includes post_id and comment_id for navigation to specific comment
  INSERT INTO public.notifications (user_id, type, actor_id, post_id, comment_id, is_read)
  VALUES (v_post_author_id, 'post_comment', NEW.author_id, NEW.post_id, NEW.id, false);
  RETURN NEW;
END;
$function$;

-- 3. Fix notify_on_post_reaction: ensure post_id is stored (already correct, just for consistency)
CREATE OR REPLACE FUNCTION public.notify_on_post_reaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_post_author_id uuid;
BEGIN
  SELECT p.author_id INTO v_post_author_id
  FROM public.posts p
  WHERE p.id = NEW.post_id;
  IF v_post_author_id IS NULL OR v_post_author_id = NEW.user_id THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.notifications (user_id, type, actor_id, post_id, is_read)
  VALUES (v_post_author_id, 'post_reaction', NEW.user_id, NEW.post_id, false);
  RETURN NEW;
END;
$function$;

-- 4. Update get_user_notifications RPC to return post_id, post_title,
--    and resolve comment_content from both comments and discussion_replies tables
DROP FUNCTION IF EXISTS public.get_user_notifications(uuid, integer, integer, boolean, text[]);

CREATE OR REPLACE FUNCTION public.get_user_notifications(
  p_user_id uuid,
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0,
  p_unread_only boolean DEFAULT false,
  p_types text[] DEFAULT NULL::text[]
)
RETURNS TABLE(
  id uuid,
  type text,
  actor_id uuid,
  actor_username text,
  actor_avatar_url text,
  article_id uuid,
  article_title text,
  article_slug text,
  comment_id uuid,
  comment_content text,
  post_id uuid,
  post_title text,
  discussion_id uuid,
  discussion_title text,
  metadata jsonb,
  is_read boolean,
  read_at timestamp with time zone,
  created_at timestamp with time zone,
  realm_id uuid,
  realm_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
    v_current_user_id UUID;
BEGIN
    v_current_user_id := auth.uid();
    IF v_current_user_id IS NULL OR v_current_user_id != p_user_id THEN
        RAISE EXCEPTION 'Доступ запрещен';
    END IF;

    RETURN QUERY
    SELECT 
        n.id,
        n.type,
        n.actor_id,
        actor.username,
        actor.avatar_url,
        n.article_id,
        article.title,
        article.slug,
        n.comment_id,
        CASE
            WHEN c.content IS NOT NULL THEN
                CASE
                    WHEN length(c.content) > 100 THEN substring(c.content, 1, 100) || '...'
                    ELSE c.content
                END
            WHEN dr.content IS NOT NULL THEN
                CASE
                    WHEN length(dr.content) > 100 THEN substring(dr.content, 1, 100) || '...'
                    ELSE dr.content
                END
            ELSE NULL
        END,
        n.post_id,
        post.title,
        n.discussion_id,
        discussion.title,
        n.metadata,
        n.is_read,
        n.read_at,
        n.created_at,
        n.realm_id,
        realm.name
    FROM notifications n
    LEFT JOIN profiles actor ON n.actor_id = actor.id
    LEFT JOIN articles article ON n.article_id = article.id
    LEFT JOIN comments c ON n.comment_id = c.id AND n.type IN ('comment', 'comment_reply', 'comment_like')
    LEFT JOIN discussion_replies dr ON n.comment_id = dr.id AND n.type IN ('discussion_reply', 'discussion_reply_accepted', 'discussion_mention')
    LEFT JOIN posts post ON n.post_id = post.id
    LEFT JOIN discussions discussion ON n.discussion_id = discussion.id
    LEFT JOIN realms realm ON n.realm_id = realm.id
    WHERE n.user_id = p_user_id
        AND (p_unread_only IS FALSE OR n.is_read = FALSE)
        AND (p_types IS NULL OR n.type = ANY(p_types))
    ORDER BY n.created_at DESC
    LIMIT p_limit
    OFFSET p_offset;
END;
$function$;
