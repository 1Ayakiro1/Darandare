-- 049: Seed discussion_categories for Science realm
-- Ref: docs/analysis-science-life-realms-taxonomy.md

INSERT INTO public.discussion_categories (realm_id, group_name, name, slug, description, sort_order)
SELECT r.id, v.group_name, v.name, v.slug, v.description, v.sort_order
FROM public.realms r,
LATERAL (VALUES
  ('General', 'Free talk', 'free-talk', 'Casual chat and off-topic', 10),
  ('General', 'Introductions', 'introductions', 'Introduce yourself', 20),
  ('General', 'Off-topic', 'off-topic', 'Anything goes', 30),
  ('General', 'News & Trends', 'news-trends', 'Science news and trends', 40),
  ('Physics & Math', 'Physics', 'physics', 'Physics discussions', 100),
  ('Physics & Math', 'Mathematics', 'mathematics', 'Mathematics', 110),
  ('Physics & Math', 'Applied Math', 'applied-math', 'Applied mathematics', 120),
  ('Physics & Math', 'Statistics Theory', 'statistics-theory', 'Theoretical statistics', 130),
  ('Life Sciences', 'Biology', 'biology', 'Biology', 200),
  ('Life Sciences', 'Molecular Biology', 'molecular-biology', 'Molecular biology', 210),
  ('Life Sciences', 'Ecology', 'ecology', 'Ecology', 220),
  ('Life Sciences', 'Evolution', 'evolution', 'Evolution', 230),
  ('Life Sciences', 'Neuroscience', 'neuroscience', 'Neuroscience', 240),
  ('Life Sciences', 'Medicine Research', 'medicine-research', 'Medical research', 250),
  ('Chemistry & Materials', 'Chemistry', 'chemistry', 'Chemistry', 300),
  ('Chemistry & Materials', 'Biochemistry', 'biochemistry', 'Biochemistry', 310),
  ('Chemistry & Materials', 'Materials Science', 'materials-science', 'Materials science', 320),
  ('Earth & Space', 'Earth Science', 'earth-science', 'Earth sciences', 400),
  ('Earth & Space', 'Astronomy', 'astronomy', 'Astronomy', 410),
  ('Earth & Space', 'Climate Science', 'climate-science', 'Climate science', 420),
  ('Earth & Space', 'Planetary Science', 'planetary-science', 'Planetary science', 430),
  ('Research & Career', 'PhD Life', 'phd-life', 'PhD and postdoc life', 500),
  ('Research & Career', 'Grants', 'grants', 'Grants and funding', 510),
  ('Research & Career', 'Publishing', 'publishing', 'Academic publishing', 520),
  ('Research & Career', 'Research Ethics', 'research-ethics', 'Research ethics', 530),
  ('Research & Career', 'Career', 'career', 'Academic career', 540),
  ('Formats', 'Q&A', 'forum-qa', 'Questions and answers', 600),
  ('Formats', 'Ideas', 'forum-ideas', 'Ideas and proposals', 610),
  ('Formats', 'Polls', 'forum-polls', 'Polls', 620),
  ('Formats', 'Show and tell', 'show-and-tell', 'Show and tell', 630),
  ('Formats', 'Announcements', 'announcements', 'Announcements', 640),
  ('Learning', 'Beginners corner', 'beginners-corner', 'For beginners', 700),
  ('Learning', 'Textbooks & Resources', 'textbooks-resources', 'Learning resources', 710),
  ('Learning', 'Seminars', 'seminars', 'Seminars', 720),
  ('Events', 'Conferences', 'conferences', 'Conferences', 800),
  ('Events', 'Workshops', 'workshops', 'Workshops', 810),
  ('Events', 'Summer Schools', 'summer-schools', 'Summer schools', 820),
  ('Interdisciplinary', 'Open Science', 'open-science', 'Open science', 900),
  ('Interdisciplinary', 'Science Policy', 'science-policy', 'Science policy', 910),
  ('Interdisciplinary', 'History & Philosophy of Science', 'history-philosophy-science', 'History and philosophy of science', 920)
) AS v(group_name, name, slug, description, sort_order)
WHERE r.slug = 'science'
ON CONFLICT (realm_id, slug) DO UPDATE SET
  group_name = EXCLUDED.group_name,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;
