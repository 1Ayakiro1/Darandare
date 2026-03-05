-- 072: Additional global reaction types (Phase 1.1)
-- Extends reaction_types with more emoji codes used by the unified ReactionBar.

INSERT INTO public.reaction_types (code, emoji, label, scope, sort_order) VALUES
  ('clap',       '\U0001F44F', 'Clap',        'global', 70),
  ('wow',        '\U0001F62E', 'Wow',         'global', 80),
  ('laugh',      '\U0001F602', 'Laugh',       'global', 90),
  ('sad',        '\U0001F622', 'Sad',         'global', 100),
  ('mindblown',  '\U0001F92F', 'Mind blown',  'global', 110),
  ('eyes',       '\U0001F440', 'Eyes',        'global', 120),
  ('star',       '\u2B50',     'Star',        'global', 130),
  ('idea',       '\U0001F4A1', 'Idea',        'global', 140),
  ('check',      '\u2705',     'Check',       'global', 150),
  ('question',   '\u2753',     'Question',    'global', 160),
  ('rocket',     '\U0001F680', 'Rocket',      'global', 170),
  ('nerd',       '\U0001F913', 'Nerd',        'global', 180),
  ('coffee',     '\u2615',     'Coffee',      'global', 190),
  ('warning',    '\u26A0e0f','Warning',     'global', 200)
ON CONFLICT (code) DO UPDATE
  SET emoji = EXCLUDED.emoji,
      label = EXCLUDED.label,
      sort_order = EXCLUDED.sort_order;

