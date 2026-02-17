-- ============================================================
-- 016: Discussion categories (forum channels)
-- Table: discussion_categories — groups and channels for Forum section
-- ============================================================

CREATE TABLE IF NOT EXISTS public.discussion_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_name text NOT NULL,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  icon text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(slug)
);

CREATE INDEX IF NOT EXISTS idx_discussion_categories_group ON public.discussion_categories(group_name);
CREATE INDEX IF NOT EXISTS idx_discussion_categories_sort ON public.discussion_categories(sort_order);

COMMENT ON TABLE public.discussion_categories IS 'Forum channel categories (Discord-style), grouped by group_name';

-- Seed: full set so everyone finds their niche
INSERT INTO public.discussion_categories (group_name, name, slug, description, sort_order) VALUES
  ('General', 'Free talk', 'free-talk', 'Casual chat and off-topic', 10),
  ('General', 'Introductions', 'introductions', 'Introduce yourself to the community', 20),
  ('General', 'Off-topic', 'off-topic', 'Anything goes', 30),
  ('General', 'News & Trends', 'news-trends', 'Industry news and trends', 40),
  ('Development', 'Frontend', 'frontend', 'Web frontend: React, Vue, CSS, a11y', 100),
  ('Development', 'Backend', 'backend', 'Servers, APIs, Node, Go, Python', 110),
  ('Development', 'DevOps', 'devops', 'CI/CD, Docker, Kubernetes, cloud', 120),
  ('Development', 'Mobile', 'mobile', 'iOS, Android, React Native, Flutter', 130),
  ('Development', 'Databases', 'databases', 'SQL, NoSQL, migrations', 140),
  ('Development', 'AI / ML', 'ai-ml', 'Machine learning, LLMs, AI tools', 150),
  ('Development', 'Security', 'security', 'Infosec, OWASP, auth', 160),
  ('Development', 'Game Dev', 'game-dev', 'Game engines, graphics, gamedev', 170),
  ('Development', 'Design', 'design', 'UI/UX, design systems, Figma', 180),
  ('Development', 'Testing', 'testing', 'Unit, E2E, TDD, testing tools', 190),
  ('Development', 'Tooling', 'tooling', 'Editors, CLI, productivity', 200),
  ('Development', 'Open Source', 'open-source', 'OSS projects and contributions', 210),
  ('Development', 'Docs & Writing', 'docs-writing', 'Technical writing, docs, specs', 220),
  ('Career', 'Job search', 'job-search', 'Positions, CV, job market', 300),
  ('Career', 'Interviews', 'interviews', 'Interview prep and experiences', 310),
  ('Career', 'Freelance', 'freelance', 'Freelancing and gigs', 320),
  ('Career', 'Remote work', 'remote-work', 'Remote teams and async', 330),
  ('Career', 'Mentorship', 'mentorship', 'Mentors and mentees', 340),
  ('Career', 'Startups & Ideas', 'startups-ideas', 'Startups, side projects, ideas', 350),
  ('Community', 'Showcase', 'showcase', 'Show your projects', 400),
  ('Community', 'Code review', 'code-review', 'Get your code reviewed', 410),
  ('Community', 'Looking for team', 'looking-for-team', 'Find co-founders and teammates', 420),
  ('Community', 'Hackathons', 'hackathons', 'Hackathons and events', 430),
  ('Support', 'Beginner questions', 'beginner-questions', 'No question is too simple', 500),
  ('Support', 'Bug reports', 'bug-reports', 'Report bugs and issues', 510),
  ('Support', 'Suggestions', 'suggestions', 'Feature requests and ideas', 520),
  ('Learning', 'Tutorials', 'tutorials', 'Tutorials and how-tos', 600),
  ('Learning', 'Books & Resources', 'books-resources', 'Books, courses, links', 610),
  ('Learning', 'Certifications', 'certifications', 'Certs and exams', 620)
ON CONFLICT (slug) DO UPDATE SET
  group_name = EXCLUDED.group_name,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;
