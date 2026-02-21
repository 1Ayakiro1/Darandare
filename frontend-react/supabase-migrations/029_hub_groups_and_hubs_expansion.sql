-- 029: Expand hub_groups and hubs (full taxonomy)
-- Existing: Development (a0000001...), Career (a0000002...). Add 5 groups and all new hubs.

-- New hub groups (fixed UUIDs for reproducibility)
INSERT INTO public.hub_groups (id, name, slug, sort_order) VALUES
  ('a0000003-0003-4000-8000-000000000003'::uuid, 'Infrastructure & Ops', 'infrastructure-ops', 30),
  ('a0000004-0004-4000-8000-000000000004'::uuid, 'Data & AI', 'data-ai', 40),
  ('a0000005-0005-4000-8000-000000000005'::uuid, 'Business & Product', 'business-product', 50),
  ('a0000006-0006-4000-8000-000000000006'::uuid, 'Design & Media', 'design-media', 60),
  ('a0000007-0007-4000-8000-000000000007'::uuid, 'Community', 'community', 70)
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order;

-- Development (a0000001...): add new hubs (existing: frontend 10, backend 20, devops 30, mobile 40, ai-ml 50)
INSERT INTO public.hubs (group_id, name, slug, description, sort_order) VALUES
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Web Development', 'web-development', 'Full-stack, web apps', 60),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Game Development', 'game-development', 'Games, engines', 70),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Embedded & IoT', 'embedded-iot', 'Microcontrollers, Arduino, hardware', 80),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Algorithms & CS', 'algorithms-cs', 'Algorithms, data structures', 90),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'JavaScript', 'javascript', 'JS/TS ecosystem', 100),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Python', 'python', 'Python development', 110),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Go', 'go', 'Go language', 120),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Java', 'java', 'JVM, Java, Kotlin', 130),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Rust', 'rust', 'Rust, systems code', 140),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'C++', 'cpp', 'C/C++', 150),
  ('a0000001-0001-4000-8000-000000000001'::uuid, 'Open Source', 'open-source', 'OSS, contributing', 160)
ON CONFLICT (group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

-- Career (a0000002...): add hubs (existing: career 10)
INSERT INTO public.hubs (group_id, name, slug, description, sort_order) VALUES
  ('a0000002-0002-4000-8000-000000000002'::uuid, 'Learning & Courses', 'learning-courses', 'Courses, books, self-study', 20),
  ('a0000002-0002-4000-8000-000000000002'::uuid, 'Remote Work', 'remote-work', 'Remote, relocation', 30),
  ('a0000002-0002-4000-8000-000000000002'::uuid, 'Interviews', 'interviews', 'Interview prep', 40)
ON CONFLICT (group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

-- Infrastructure & Ops (a0000003...)
INSERT INTO public.hubs (group_id, name, slug, description, sort_order) VALUES
  ('a0000003-0003-4000-8000-000000000003'::uuid, 'Cloud', 'cloud', 'AWS, GCP, Azure', 10),
  ('a0000003-0003-4000-8000-000000000003'::uuid, 'Sysadmin', 'sysadmin', 'Servers, Linux, ops', 20),
  ('a0000003-0003-4000-8000-000000000003'::uuid, 'Security', 'security', 'Infosec, security', 30),
  ('a0000003-0003-4000-8000-000000000003'::uuid, 'Databases', 'databases', 'DB admin, optimization', 40)
ON CONFLICT (group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

-- Data & AI (a0000004...)
INSERT INTO public.hubs (group_id, name, slug, description, sort_order) VALUES
  ('a0000004-0004-4000-8000-000000000004'::uuid, 'Data Science', 'data-science', 'Analytics, visualization', 10),
  ('a0000004-0004-4000-8000-000000000004'::uuid, 'Big Data', 'big-data', 'Large-scale data pipelines', 20)
ON CONFLICT (group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

-- Business & Product (a0000005...)
INSERT INTO public.hubs (group_id, name, slug, description, sort_order) VALUES
  ('a0000005-0005-4000-8000-000000000005'::uuid, 'Product Management', 'product-management', 'Product, metrics, backlog', 10),
  ('a0000005-0005-4000-8000-000000000005'::uuid, 'Project Management', 'project-management', 'PM, Agile, Scrum', 20),
  ('a0000005-0005-4000-8000-000000000005'::uuid, 'Startups', 'startups', 'Startups, MVP, funding', 30)
ON CONFLICT (group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

-- Design & Media (a0000006...)
INSERT INTO public.hubs (group_id, name, slug, description, sort_order) VALUES
  ('a0000006-0006-4000-8000-000000000006'::uuid, 'Design', 'design', 'UI/UX, visual, prototypes', 10),
  ('a0000006-0006-4000-8000-000000000006'::uuid, 'Content & Marketing', 'content-marketing', 'Content, growth, SEO', 20)
ON CONFLICT (group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

-- Community (a0000007...)
INSERT INTO public.hubs (group_id, name, slug, description, sort_order) VALUES
  ('a0000007-0007-4000-8000-000000000007'::uuid, 'News', 'news', 'Industry news', 10),
  ('a0000007-0007-4000-8000-000000000007'::uuid, 'Discuss', 'discuss', 'General discussion', 20),
  ('a0000007-0007-4000-8000-000000000007'::uuid, 'Life & Offtopic', 'life-offtopic', 'Life in IT, offtopic', 30)
ON CONFLICT (group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;
