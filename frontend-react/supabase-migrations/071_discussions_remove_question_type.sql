-- 071: Remove 'question' discussion type in favor of unified 'discussion'.
-- - Normalize existing rows: set type='discussion' where type='question'
-- - Add CHECK constraint to restrict allowed types to 'discussion' and 'poll'

UPDATE public.discussions
SET type = 'discussion'
WHERE type = 'question';

ALTER TABLE public.discussions
  DROP CONSTRAINT IF EXISTS discussions_type_check;

ALTER TABLE public.discussions
  ADD CONSTRAINT discussions_type_check
  CHECK (type IN ('discussion', 'poll'));

