-- 047: Seed hub_groups and hubs for Science realm
-- Ref: docs/analysis-science-life-realms-taxonomy.md

DO $$
DECLARE
  v_realm_id uuid;
  v_physics uuid := 'b0000001-0001-4000-8000-000000000001';
  v_math uuid := 'b0000002-0002-4000-8000-000000000002';
  v_chemistry uuid := 'b0000003-0003-4000-8000-000000000003';
  v_biology uuid := 'b0000004-0004-4000-8000-000000000004';
  v_earth uuid := 'b0000005-0005-4000-8000-000000000005';
  v_astronomy uuid := 'b0000006-0006-4000-8000-000000000006';
  v_medicine uuid := 'b0000007-0007-4000-8000-000000000007';
  v_cs_theory uuid := 'b0000008-0008-4000-8000-000000000008';
  v_interdisciplinary uuid := 'b0000009-0009-4000-8000-000000000009';
  v_research uuid := 'b0000010-0010-4000-8000-000000000010';
BEGIN
  SELECT id INTO v_realm_id FROM public.realms WHERE slug = 'science' LIMIT 1;
  IF v_realm_id IS NULL THEN
    RAISE EXCEPTION 'Realm science not found';
  END IF;

  -- Hub groups
  INSERT INTO public.hub_groups (id, realm_id, name, slug, sort_order) VALUES
    (v_physics, v_realm_id, 'Physics', 'physics', 10),
    (v_math, v_realm_id, 'Mathematics', 'mathematics', 20),
    (v_chemistry, v_realm_id, 'Chemistry', 'chemistry', 30),
    (v_biology, v_realm_id, 'Biology', 'biology', 40),
    (v_earth, v_realm_id, 'Earth & Environmental Science', 'earth-environmental', 50),
    (v_astronomy, v_realm_id, 'Astronomy & Space', 'astronomy-space', 60),
    (v_medicine, v_realm_id, 'Medicine & Health Science', 'medicine-health-science', 70),
    (v_cs_theory, v_realm_id, 'Computer Science & Theory', 'computer-science-theory', 80),
    (v_interdisciplinary, v_realm_id, 'Interdisciplinary', 'interdisciplinary', 90),
    (v_research, v_realm_id, 'Research & Career', 'research-career', 100)
  ON CONFLICT (id) DO UPDATE SET realm_id = EXCLUDED.realm_id, name = EXCLUDED.name, slug = EXCLUDED.slug, sort_order = EXCLUDED.sort_order;

  -- Physics
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_physics, 'Classical Physics', 'classical-physics', 'Classical mechanics, thermodynamics', 10),
    (v_realm_id, v_physics, 'Quantum Physics', 'quantum-physics', 'Quantum mechanics, QM', 20),
    (v_realm_id, v_physics, 'Nuclear Physics', 'nuclear-physics', 'Nuclear structure, reactions', 30),
    (v_realm_id, v_physics, 'Condensed Matter', 'condensed-matter', 'Solid state, materials', 40),
    (v_realm_id, v_physics, 'High Energy Physics', 'high-energy-physics', 'Particle physics', 50),
    (v_realm_id, v_physics, 'Optics', 'optics', 'Optics, photonics', 60),
    (v_realm_id, v_physics, 'Plasma Physics', 'plasma-physics', 'Plasma, fusion', 70),
    (v_realm_id, v_physics, 'Statistical Mechanics', 'statistical-mechanics', 'Stat mech', 80),
    (v_realm_id, v_physics, 'Mathematical Physics', 'mathematical-physics', 'Math methods in physics', 90),
    (v_realm_id, v_physics, 'Fluid Dynamics', 'fluid-dynamics', 'Fluids, turbulence', 100),
    (v_realm_id, v_physics, 'Physics Education', 'physics-education', 'Teaching physics', 110),
    (v_realm_id, v_physics, 'Biophysics', 'biophysics', 'Physics of living systems', 120)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Mathematics
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_math, 'Algebra', 'algebra', 'Algebra', 10),
    (v_realm_id, v_math, 'Analysis', 'analysis', 'Real and complex analysis', 20),
    (v_realm_id, v_math, 'Geometry', 'geometry', 'Geometry', 30),
    (v_realm_id, v_math, 'Number Theory', 'number-theory', 'Number theory', 40),
    (v_realm_id, v_math, 'Combinatorics', 'combinatorics', 'Combinatorics', 50),
    (v_realm_id, v_math, 'Logic & Foundations', 'logic-foundations', 'Logic, set theory', 60),
    (v_realm_id, v_math, 'Probability & Statistics Theory', 'probability-statistics-theory', 'Theory of probability and statistics', 70),
    (v_realm_id, v_math, 'Dynamical Systems', 'dynamical-systems', 'Dynamical systems', 80),
    (v_realm_id, v_math, 'Topology', 'topology', 'Topology', 90),
    (v_realm_id, v_math, 'Numerical Mathematics', 'numerical-mathematics', 'Numerical methods', 100),
    (v_realm_id, v_math, 'History of Mathematics', 'history-of-mathematics', 'History of math', 110)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Chemistry
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_chemistry, 'Organic Chemistry', 'organic-chemistry', 'Organic chemistry', 10),
    (v_realm_id, v_chemistry, 'Inorganic Chemistry', 'inorganic-chemistry', 'Inorganic chemistry', 20),
    (v_realm_id, v_chemistry, 'Physical Chemistry', 'physical-chemistry', 'Physical chemistry', 30),
    (v_realm_id, v_chemistry, 'Biochemistry', 'biochemistry', 'Biochemistry', 40),
    (v_realm_id, v_chemistry, 'Analytical Chemistry', 'analytical-chemistry', 'Analytical chemistry', 50),
    (v_realm_id, v_chemistry, 'Materials Chemistry', 'materials-chemistry', 'Materials chemistry', 60),
    (v_realm_id, v_chemistry, 'Chemical Education', 'chemical-education', 'Teaching chemistry', 70),
    (v_realm_id, v_chemistry, 'Computational Chemistry', 'computational-chemistry', 'Computational chemistry', 80),
    (v_realm_id, v_chemistry, 'Electrochemistry', 'electrochemistry', 'Electrochemistry', 90),
    (v_realm_id, v_chemistry, 'Green Chemistry', 'green-chemistry', 'Sustainable chemistry', 100)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Biology
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_biology, 'Molecular Biology', 'molecular-biology', 'Molecular biology', 10),
    (v_realm_id, v_biology, 'Genetics', 'genetics', 'Genetics', 20),
    (v_realm_id, v_biology, 'Ecology', 'ecology', 'Ecology', 30),
    (v_realm_id, v_biology, 'Evolution', 'evolution', 'Evolutionary biology', 40),
    (v_realm_id, v_biology, 'Microbiology', 'microbiology', 'Microbiology', 50),
    (v_realm_id, v_biology, 'Cell Biology', 'cell-biology', 'Cell biology', 60),
    (v_realm_id, v_biology, 'Neuroscience', 'neuroscience', 'Neuroscience', 70),
    (v_realm_id, v_biology, 'Plant Science', 'plant-science', 'Botany, plant biology', 80),
    (v_realm_id, v_biology, 'Zoology', 'zoology', 'Zoology', 90),
    (v_realm_id, v_biology, 'Immunology', 'immunology', 'Immunology', 100),
    (v_realm_id, v_biology, 'Genomics', 'genomics', 'Genomics', 110),
    (v_realm_id, v_biology, 'Systems Biology', 'systems-biology', 'Systems biology', 120),
    (v_realm_id, v_biology, 'Synthetic Biology', 'synthetic-biology', 'Synthetic biology', 130),
    (v_realm_id, v_biology, 'Marine Biology', 'marine-biology', 'Marine biology', 140)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Earth & Environmental
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_earth, 'Geology', 'geology', 'Geology', 10),
    (v_realm_id, v_earth, 'Geophysics', 'geophysics', 'Geophysics', 20),
    (v_realm_id, v_earth, 'Climatology', 'climatology', 'Climate science', 30),
    (v_realm_id, v_earth, 'Oceanography', 'oceanography', 'Ocean science', 40),
    (v_realm_id, v_earth, 'Environmental Science', 'environmental-science', 'Environmental science', 50),
    (v_realm_id, v_earth, 'Atmospheric Science', 'atmospheric-science', 'Atmospheric science', 60),
    (v_realm_id, v_earth, 'Paleontology', 'paleontology', 'Paleontology', 70),
    (v_realm_id, v_earth, 'Hydrology', 'hydrology', 'Hydrology', 80),
    (v_realm_id, v_earth, 'Soil Science', 'soil-science', 'Soil science', 90),
    (v_realm_id, v_earth, 'Sustainability Science', 'sustainability-science', 'Sustainability', 100)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Astronomy & Space
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_astronomy, 'Astrophysics', 'astrophysics', 'Astrophysics', 10),
    (v_realm_id, v_astronomy, 'Cosmology', 'cosmology', 'Cosmology', 20),
    (v_realm_id, v_astronomy, 'Planetary Science', 'planetary-science', 'Planetary science', 30),
    (v_realm_id, v_astronomy, 'Stellar Astronomy', 'stellar-astronomy', 'Stars', 40),
    (v_realm_id, v_astronomy, 'Observational Astronomy', 'observational-astronomy', 'Observations', 50),
    (v_realm_id, v_astronomy, 'Space Missions', 'space-missions', 'Space missions', 60),
    (v_realm_id, v_astronomy, 'Astrobiology', 'astrobiology', 'Astrobiology', 70),
    (v_realm_id, v_astronomy, 'Instrumentation', 'instrumentation-astronomy', 'Telescopes, instruments', 80)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Medicine & Health Science
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_medicine, 'Medical Physics', 'medical-physics', 'Medical physics', 10),
    (v_realm_id, v_medicine, 'Epidemiology', 'epidemiology', 'Epidemiology', 20),
    (v_realm_id, v_medicine, 'Pharmacology', 'pharmacology', 'Pharmacology', 30),
    (v_realm_id, v_medicine, 'Neuroscience Medical', 'neuroscience-medical', 'Medical neuroscience', 40),
    (v_realm_id, v_medicine, 'Public Health', 'public-health', 'Public health', 50),
    (v_realm_id, v_medicine, 'Biomedical Research', 'biomedical-research', 'Biomedical research', 60),
    (v_realm_id, v_medicine, 'Clinical Trials', 'clinical-trials', 'Clinical trials', 70),
    (v_realm_id, v_medicine, 'Evidence-Based Medicine', 'evidence-based-medicine', 'EBM', 80)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Computer Science & Theory
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_cs_theory, 'Algorithms Theory', 'algorithms-theory', 'Algorithm theory', 10),
    (v_realm_id, v_cs_theory, 'Complexity Theory', 'complexity-theory', 'Complexity theory', 20),
    (v_realm_id, v_cs_theory, 'Cryptography', 'cryptography', 'Cryptography', 30),
    (v_realm_id, v_cs_theory, 'Formal Methods', 'formal-methods', 'Formal methods', 40),
    (v_realm_id, v_cs_theory, 'Logic in CS', 'logic-in-cs', 'Logic in computer science', 50),
    (v_realm_id, v_cs_theory, 'Quantum Computing Theory', 'quantum-computing-theory', 'Quantum computing theory', 60),
    (v_realm_id, v_cs_theory, 'Computational Biology', 'computational-biology', 'Bioinformatics, comp bio', 70)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Interdisciplinary
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_interdisciplinary, 'Science Communication', 'science-communication', 'Sci comm', 10),
    (v_realm_id, v_interdisciplinary, 'History of Science', 'history-of-science', 'History of science', 20),
    (v_realm_id, v_interdisciplinary, 'Philosophy of Science', 'philosophy-of-science', 'Philosophy of science', 30),
    (v_realm_id, v_interdisciplinary, 'Open Science', 'open-science', 'Open science', 40),
    (v_realm_id, v_interdisciplinary, 'Reproducibility', 'reproducibility', 'Reproducibility', 50),
    (v_realm_id, v_interdisciplinary, 'Science Policy', 'science-policy', 'Science policy', 60)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

  -- Research & Career
  INSERT INTO public.hubs (realm_id, group_id, name, slug, description, sort_order) VALUES
    (v_realm_id, v_research, 'PhD & Postdoc', 'phd-postdoc', 'Graduate and postdoc life', 10),
    (v_realm_id, v_research, 'Grants & Funding', 'grants-funding', 'Grants, funding', 20),
    (v_realm_id, v_research, 'Academic Publishing', 'academic-publishing', 'Publishing, journals', 30),
    (v_realm_id, v_research, 'Research Career', 'research-career', 'Academic career', 40),
    (v_realm_id, v_research, 'Research Ethics', 'research-ethics', 'Ethics in research', 50),
    (v_realm_id, v_research, 'Peer Review', 'peer-review', 'Peer review', 60)
  ON CONFLICT (realm_id, group_id, slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, sort_order = EXCLUDED.sort_order;

END $$;
