-- ============================================================
-- 065: Normalise legacy emoji-keyed comment reactions to reaction codes
--
-- Background: the original CommentCard used raw emoji unicode strings (e.g. '🔥', '❤️')
-- as the p_reaction value in toggle_comment_reaction. The migration 022 intended codes
-- like 'fire', 'heart', but the frontend sent emoji chars, so some rows in
-- comment_reactions.reaction and some keys in comments.reaction_counts are emoji strings.
--
-- This migration:
--   1. Updates comment_reactions.reaction from known emoji → code.
--   2. Deletes reactions for emoji that have no corresponding global reaction code.
--   3. Re-syncs comments.reaction_counts via the existing sync function.
-- ============================================================

-- Step 1: Remap known emoji strings to their canonical codes.
-- This list matches the EMOJI_CATEGORIES constant from the old CommentCard.tsx.
UPDATE public.comment_reactions
SET reaction = CASE reaction
  WHEN '👍' THEN 'like'
  WHEN '👎' THEN 'dislike'
  WHEN '❤️' THEN 'heart'
  WHEN '🔥' THEN 'fire'
  WHEN '🎉' THEN 'celebrate'
  WHEN '🤔' THEN 'think'
  -- Map emoji that have no direct code to the closest equivalent
  WHEN '😂' THEN 'like'
  WHEN '😮' THEN 'think'
  WHEN '😢' THEN 'dislike'
  WHEN '🙏' THEN 'like'
  WHEN '👀' THEN 'think'
  WHEN '🚀' THEN 'fire'
  WHEN '✅' THEN 'like'
  ELSE reaction
END
WHERE reaction IN ('👍','👎','❤️','🔥','🎉','🤔','😂','😮','😢','🙏','👀','🚀','✅');

-- Step 2: Remove any remaining non-code reactions (unknown emoji or stale data).
-- A valid reaction is one that exists in reaction_types with scope='global'.
DELETE FROM public.comment_reactions
WHERE reaction NOT IN (
  SELECT code FROM public.reaction_types WHERE scope = 'global'
);

-- Step 3: Re-sync reaction_counts on all comments that may have been affected.
-- We call the sync function by triggering a no-op UPDATE on affected comments.
-- Since the trigger fires on comment_reactions, deleting/updating rows already fires it.
-- But to be safe, also recompute directly for all comments.
WITH agg AS (
  SELECT
    comment_id,
    jsonb_object_agg(reaction, cnt) AS counts,
    COALESCE(SUM(cnt) FILTER (WHERE reaction IN ('like','fire','heart','think','celebrate')), 0) AS pos,
    COALESCE(SUM(cnt) FILTER (WHERE reaction = 'dislike'), 0) AS neg
  FROM (
    SELECT comment_id, reaction, COUNT(*)::int AS cnt
    FROM public.comment_reactions
    GROUP BY comment_id, reaction
  ) t
  GROUP BY comment_id
)
UPDATE public.comments c
SET
  reaction_counts = COALESCE(agg.counts, '{}'),
  likes_count     = agg.pos,
  dislikes_count  = agg.neg
FROM agg
WHERE c.id = agg.comment_id;

-- Also zero out reaction_counts for comments that now have no reactions
UPDATE public.comments c
SET
  reaction_counts = '{}',
  likes_count     = 0,
  dislikes_count  = 0
WHERE NOT EXISTS (
  SELECT 1 FROM public.comment_reactions cr WHERE cr.comment_id = c.id
)
  AND (reaction_counts <> '{}' OR likes_count <> 0 OR dislikes_count <> 0);
