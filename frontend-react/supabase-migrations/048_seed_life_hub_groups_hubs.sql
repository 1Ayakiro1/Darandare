-- 048: Seed hub_groups and hubs for Life realm
-- Ref: docs/analysis-science-life-realms-taxonomy.md

DO $$
DECLARE
  v_realm_id uuid;
  v_health uuid := 'c0000001-0001-4000-8000-000000000001';
  v_finance uuid := 'c0000002-0002-4000-8000-000000000002';
  v_family uuid := 'c0000003-0003-4000-8000-000000000003';
  v_home uuid := 'c0000004-0004-4000-8000-000000000004';
  v_travel uuid := 'c0000005-0005-4000-8000-000000000005';
  v_food uuid := 'c0000006-0006-4000-8000-000000000006';
  v_hobbies uuid := 'c0000007-0007-4000-8000-000000000007';
  v_pets uuid := 'c0000008-0008-4000-8000-000000000008';
  v_worklife uuid := 'c0000009-0009-4000-8000-000000000009';
  v_lifestyle uuid := 'c0000010-0010-4000-8000-000000000010';
  v_sports uuid := 'c0000011-0011-4000-8000-000000000011';
BEGIN
  SELECT id INTO v_realm_id FROM public.realms WHERE slug = 'life' LIMIT 1;
  IF v_realm_id IS NULL THEN
    RAISE EXCEPTION 'Realm life not found';
  END IF;

  -- Hub groups
  INSERT INTO public.hub_groups (id, realm_id, name, slug, sort_order) VALUES
    (v_health, v_realm_id, 'Health & Fitness', 'health-fitness', 10),
    (v_finance, v_realm_id, 'Personal Finance', 'personal-finance', 20),
    (v_family, v_realm_id, 'Family & Parenting', 'family-parenting', 30),
    (v_home, v_realm_id, 'Home & DIY', 'home-diy', 40),
    (v_travel, v_realm_id, 'Travel', 'travel', 50),
    (v_food, v_realm_id, 'Food & Cooking', 'food-cooking', 60),
    (v_hobbies, v_realm_id, 'Hobbies & Creativity', 'hobbies-creativity', 70),
    (v_pets, v_realm_id, 'Pets', 'pets', 80),
    (v_worklife, v_realm_id, 'Work & Life', 'work-life', 90),
    (v_lifestyle, v_realm_id, 'Lifestyle & Culture', 'lifestyle-culture', 100),
    (v_sports, v_realm_id, 'Sports & Outdoors', 'sports-outdoors', 110)
  ON CONFLICT (id) DO UPDATE SET realm_id = EXCLUDED.realm_id, name = EXCLUDED.name, slug = EXCLUDED.slug, sort_order = EXCLUDED.sort_order;

  -- Health & Fitness
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_health, 'Mental Health', 'mental-health', 'Mental health and wellbeing', 10),
    (v_realm_id, v_health, 'Nutrition', 'nutrition', 'Nutrition and diet', 20),
    (v_realm_id, v_health, 'Fitness', 'fitness', 'Fitness and exercise', 30),
    (v_realm_id, v_health, 'Sleep', 'sleep', 'Sleep and rest', 40),
    (v_realm_id, v_health, 'Longevity', 'longevity', 'Longevity and aging', 50),
    (v_realm_id, v_health, 'Preventive Health', 'preventive-health', 'Prevention and checkups', 60),
    (v_realm_id, v_health, 'Sports Medicine', 'sports-medicine', 'Sports medicine', 70),
    (v_realm_id, v_health, 'Wellness', 'wellness', 'General wellness', 80),
    (v_realm_id, v_health, 'Meditation', 'meditation', 'Meditation and mindfulness', 90),
    (v_realm_id, v_health, 'Healthy Habits', 'healthy-habits', 'Building healthy habits', 100)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Personal Finance
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_finance, 'Budgeting', 'budgeting', 'Budgeting and planning', 10),
    (v_realm_id, v_finance, 'Investing', 'investing', 'Investing', 20),
    (v_realm_id, v_finance, 'Taxes', 'taxes', 'Tax planning', 30),
    (v_realm_id, v_finance, 'Insurance', 'insurance', 'Insurance', 40),
    (v_realm_id, v_finance, 'Pensions', 'pensions', 'Pensions and retirement', 50),
    (v_realm_id, v_finance, 'Real Estate Personal', 'real-estate-personal', 'Personal real estate', 60),
    (v_realm_id, v_finance, 'Frugality', 'frugality', 'Frugal living', 70),
    (v_realm_id, v_finance, 'Crypto Personal', 'crypto-personal', 'Personal crypto', 80),
    (v_realm_id, v_finance, 'Loans & Credit', 'loans-credit', 'Loans and credit', 90),
    (v_realm_id, v_finance, 'Financial Literacy', 'financial-literacy', 'Financial education', 100)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Family & Parenting
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_family, 'Parenting', 'parenting', 'Parenting', 10),
    (v_realm_id, v_family, 'Early Years', 'early-years', 'Early childhood', 20),
    (v_realm_id, v_family, 'School & Education', 'school-education', 'School and education', 30),
    (v_realm_id, v_family, 'Teens', 'teens', 'Teenagers', 40),
    (v_realm_id, v_family, 'Large Families', 'large-families', 'Large families', 50),
    (v_realm_id, v_family, 'Adoption & Foster', 'adoption-foster', 'Adoption and foster care', 60),
    (v_realm_id, v_family, 'Eldercare', 'eldercare', 'Caring for elders', 70),
    (v_realm_id, v_family, 'Work-Family Balance', 'work-family-balance', 'Work and family balance', 80)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Home & DIY
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_home, 'DIY & Repairs', 'diy-repairs', 'DIY and repairs', 10),
    (v_realm_id, v_home, 'Interior Design', 'interior-design', 'Interior design', 20),
    (v_realm_id, v_home, 'Gardening', 'gardening', 'Gardening', 30),
    (v_realm_id, v_home, 'Appliances', 'appliances', 'Home appliances', 40),
    (v_realm_id, v_home, 'Cleaning & Organization', 'cleaning-organization', 'Cleaning and organizing', 50),
    (v_realm_id, v_home, 'Tools & Workshop', 'tools-workshop', 'Tools and workshop', 60),
    (v_realm_id, v_home, 'Smart Home', 'smart-home-life', 'Smart home', 70),
    (v_realm_id, v_home, 'Sustainability at Home', 'sustainability-home', 'Eco-friendly home', 80)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Travel
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_travel, 'Travel Tips', 'travel-tips', 'Travel tips', 10),
    (v_realm_id, v_travel, 'Destinations', 'destinations', 'Destinations', 20),
    (v_realm_id, v_travel, 'Visas & Logistics', 'visas-logistics', 'Visas and logistics', 30),
    (v_realm_id, v_travel, 'Budget Travel', 'budget-travel', 'Budget travel', 40),
    (v_realm_id, v_travel, 'Solo Travel', 'solo-travel', 'Solo travel', 50),
    (v_realm_id, v_travel, 'Family Travel', 'family-travel', 'Family travel', 60),
    (v_realm_id, v_travel, 'Digital Nomads', 'digital-nomads', 'Digital nomads', 70),
    (v_realm_id, v_travel, 'Travel Gear', 'travel-gear', 'Gear and packing', 80)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Food & Cooking
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_food, 'Recipes', 'recipes', 'Recipes', 10),
    (v_realm_id, v_food, 'Cuisines', 'cuisines', 'World cuisines', 20),
    (v_realm_id, v_food, 'Baking', 'baking', 'Baking', 30),
    (v_realm_id, v_food, 'Diets & Nutrition Cooking', 'diets-nutrition-cooking', 'Diet and nutrition in cooking', 40),
    (v_realm_id, v_food, 'Drinks', 'drinks', 'Drinks and beverages', 50),
    (v_realm_id, v_food, 'Food Safety', 'food-safety', 'Food safety', 60),
    (v_realm_id, v_food, 'Vegetarian & Vegan', 'vegetarian-vegan', 'Plant-based cooking', 70),
    (v_realm_id, v_food, 'Meal Prep', 'meal-prep', 'Meal preparation', 80)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Hobbies & Creativity
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_hobbies, 'Crafts', 'crafts', 'Crafts', 10),
    (v_realm_id, v_hobbies, 'Photography', 'photography-hobby', 'Photography', 20),
    (v_realm_id, v_hobbies, 'Music', 'music-hobby', 'Music', 30),
    (v_realm_id, v_hobbies, 'Reading', 'reading', 'Reading', 40),
    (v_realm_id, v_hobbies, 'Board Games', 'board-games', 'Board games', 50),
    (v_realm_id, v_hobbies, 'Collecting', 'collecting', 'Collecting', 60),
    (v_realm_id, v_hobbies, 'Art & DIY', 'art-diy', 'Art and DIY', 70),
    (v_realm_id, v_hobbies, 'Creative Writing', 'writing-creative', 'Creative writing', 80),
    (v_realm_id, v_hobbies, 'Languages', 'languages-hobby', 'Language learning', 90)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Pets
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_pets, 'Dogs', 'dogs', 'Dogs', 10),
    (v_realm_id, v_pets, 'Cats', 'cats', 'Cats', 20),
    (v_realm_id, v_pets, 'Other Pets', 'other-pets', 'Other pets', 30),
    (v_realm_id, v_pets, 'Pet Health', 'pet-health', 'Pet health', 40),
    (v_realm_id, v_pets, 'Adoption & Rescue', 'adoption-rescue', 'Adoption and rescue', 50),
    (v_realm_id, v_pets, 'Pet Behavior', 'pet-behavior', 'Pet behavior', 60)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Work & Life
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_worklife, 'Work-Life Balance', 'work-life-balance', 'Work-life balance', 10),
    (v_realm_id, v_worklife, 'Productivity', 'productivity-personal', 'Personal productivity', 20),
    (v_realm_id, v_worklife, 'Relocation', 'relocation-life', 'Relocation', 30),
    (v_realm_id, v_worklife, 'Sabbatical', 'sabbatical', 'Sabbaticals', 40),
    (v_realm_id, v_worklife, 'Burnout Recovery', 'burnout-recovery', 'Burnout recovery', 50),
    (v_realm_id, v_worklife, 'Time Management', 'time-management', 'Time management', 60)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Lifestyle & Culture
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_lifestyle, 'Books', 'books', 'Books', 10),
    (v_realm_id, v_lifestyle, 'Movies & TV', 'movies-tv', 'Movies and TV', 20),
    (v_realm_id, v_lifestyle, 'Culture & Events', 'culture-events', 'Culture and events', 30),
    (v_realm_id, v_lifestyle, 'Minimalism', 'minimalism', 'Minimalism', 40),
    (v_realm_id, v_lifestyle, 'Mindfulness', 'mindfulness', 'Mindfulness', 50),
    (v_realm_id, v_lifestyle, 'Etiquette & Communication', 'etiquette-communication', 'Etiquette', 60)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Sports & Outdoors
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_sports, 'Running', 'running', 'Running', 10),
    (v_realm_id, v_sports, 'Cycling', 'cycling', 'Cycling', 20),
    (v_realm_id, v_sports, 'Hiking', 'hiking', 'Hiking', 30),
    (v_realm_id, v_sports, 'Swimming', 'swimming', 'Swimming', 40),
    (v_realm_id, v_sports, 'Gym', 'gym', 'Gym', 50),
    (v_realm_id, v_sports, 'Outdoor Activities', 'outdoor-activities', 'Outdoor activities', 60),
    (v_realm_id, v_sports, 'Fishing & Hunting', 'fishing-hunting', 'Fishing and hunting', 70),
    (v_realm_id, v_sports, 'Winter Sports', 'winter-sports', 'Winter sports', 80)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

END $$;
