-- 050: Seed discussion_categories for Life realm
-- Ref: docs/analysis-science-life-realms-taxonomy.md

INSERT INTO public.discussion_categories (realm_id, group_name, name, slug, description, sort_order)
SELECT r.id, v.group_name, v.name, v.slug, v.description, v.sort_order
FROM public.realms r,
LATERAL (VALUES
  ('General', 'Free talk', 'free-talk', 'Casual chat and off-topic', 10),
  ('General', 'Introductions', 'introductions', 'Introduce yourself', 20),
  ('General', 'Off-topic', 'off-topic', 'Anything goes', 30),
  ('General', 'News & Life', 'news-life', 'Life and lifestyle news', 40),
  ('Health & Wellness', 'Mental Health', 'mental-health', 'Mental health', 100),
  ('Health & Wellness', 'Fitness', 'fitness', 'Fitness', 110),
  ('Health & Wellness', 'Nutrition', 'nutrition', 'Nutrition', 120),
  ('Health & Wellness', 'Sleep', 'sleep', 'Sleep', 130),
  ('Health & Wellness', 'Wellness', 'wellness', 'Wellness', 140),
  ('Money & Finance', 'Budgeting', 'budgeting', 'Budgeting', 200),
  ('Money & Finance', 'Investing', 'investing', 'Investing', 210),
  ('Money & Finance', 'Real Estate', 'real-estate', 'Real estate', 220),
  ('Money & Finance', 'Insurance', 'insurance', 'Insurance', 230),
  ('Money & Finance', 'Taxes', 'taxes', 'Taxes', 240),
  ('Family & Home', 'Parenting', 'parenting', 'Parenting', 300),
  ('Family & Home', 'DIY & Home', 'diy-home', 'DIY and home', 310),
  ('Family & Home', 'Pets', 'pets', 'Pets', 320),
  ('Family & Home', 'Eldercare', 'eldercare', 'Eldercare', 330),
  ('Travel & Leisure', 'Travel', 'travel', 'Travel', 400),
  ('Travel & Leisure', 'Hobbies', 'hobbies', 'Hobbies', 410),
  ('Travel & Leisure', 'Outdoor', 'outdoor', 'Outdoor activities', 420),
  ('Food & Lifestyle', 'Cooking', 'cooking', 'Cooking', 500),
  ('Food & Lifestyle', 'Books', 'books', 'Books', 510),
  ('Food & Lifestyle', 'Culture', 'culture', 'Culture', 520),
  ('Food & Lifestyle', 'Minimalism', 'minimalism', 'Minimalism', 530),
  ('Formats', 'Q&A', 'forum-qa', 'Questions and answers', 600),
  ('Formats', 'Ideas', 'forum-ideas', 'Ideas and proposals', 610),
  ('Formats', 'Polls', 'forum-polls', 'Polls', 620),
  ('Formats', 'Show and tell', 'show-and-tell', 'Show and tell', 630),
  ('Formats', 'Announcements', 'announcements', 'Announcements', 640),
  ('Support & Advice', 'Advice', 'advice', 'Advice', 700),
  ('Support & Advice', 'Experience sharing', 'experience-sharing', 'Share your experience', 710),
  ('Support & Advice', 'Support', 'support', 'Support', 720),
  ('Events & Meetups', 'Meetups', 'meetups', 'Meetups', 800),
  ('Events & Meetups', 'Local events', 'local-events', 'Local events', 810)
) AS v(group_name, name, slug, description, sort_order)
WHERE r.slug = 'life'
ON CONFLICT (realm_id, slug) DO UPDATE SET
  group_name = EXCLUDED.group_name,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;
