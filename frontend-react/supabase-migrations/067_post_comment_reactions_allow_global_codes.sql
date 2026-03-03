-- ============================================================
-- 067: Allow all global reaction codes in post_comment_reactions
--
-- The table had CHECK (reaction IN ('like','dislike')) which blocked
-- heart, fire, think, celebrate. Align with comment_reactions and
-- reaction_types: allow any code (app validates against reaction_types).
-- ============================================================

ALTER TABLE public.post_comment_reactions
  DROP CONSTRAINT IF EXISTS post_comment_reactions_reaction_check;
