# Глубокий анализ: таксономия реалмов «Наука» и «Жизнь»

**Цель:** предложить для реалмов **Наука** (Science) и **Жизнь** (Life) наборы **hub groups**, **hubs**, **групп форума** (discussion category groups) и **категорий форума** (discussion categories) в объёме не меньше, чем в IT (желательно больше).  
**Ограничение:** только анализ и перечни; код и миграции не трогаем.

---

## 1. Референс: что есть в IT

### 1.1 Hub groups (IT)

| # | Slug | Name |
|---|------|------|
| 1 | development | Development |
| 2 | career | Career |
| 3 | infrastructure-ops | Infrastructure & Ops |
| 4 | data-ai | Data & AI |
| 5 | business-product | Business & Product |
| 6 | design-media | Design & Media |
| 7 | community | Community |
| 8 | quality-testing | Quality & Testing |
| 9 | web3-blockchain | Web3 & Blockchain |
| 10 | people-culture | People & Culture |

**Итого: 10 групп.**

### 1.2 Hubs (IT) — сводно по группам

- **Development:** frontend, backend, devops, mobile, ai-ml, web-development, game-development, embedded-iot, algorithms-cs, javascript, python, go, java, rust, cpp, open-source, typescript, csharp, kotlin, swift, php, ruby, dart, react, vue, nodejs — **~25 хабов**
- **Career:** career, learning-courses, remote-work, interviews — **4**
- **Infrastructure & Ops:** cloud, sysadmin, security, databases, networking, virtualization, observability-monitoring, kubernetes, linux, windows-server — **~10**
- **Data & AI:** data-science, big-data, mlops, nlp, computer-vision — **5**
- **Business & Product:** product-management, project-management, startups, lowcode-nocode — **4**
- **Design & Media:** design, content-marketing, technical-writing — **3**
- **Community:** news, discuss, life-offtopic, accessibility, ethics-responsible-tech — **5**
- **Quality & Testing:** qa-testing, performance-reliability, test-automation — **3**
- **Web3 & Blockchain:** web3-blockchain, smart-contracts — **2**
- **People & Culture:** mentorship, wellbeing-mental-health, diversity-inclusion — **3**

**Итого хабов в IT: порядка 64.**

### 1.3 Группы форума (discussion category groups) в IT

Сейчас в UI показываются (после скрытия People & Culture и Community):

- General  
- Development  
- Career  
- Projects  
- Support  
- Learning  
- Events  
- Formats  
- Quality & Testing  

**Итого: 9 групп.** Плюс скрытые: People & Culture, Community.

### 1.4 Категории форума (IT)

Около **40+ категорий** (General: 4, Development: 13, Career: 6, Community/Projects/Support/Learning/Events/Formats/Quality & Testing — остальные). Точное число можно взять из миграций 016, 017, 039.

**Итоговый референс IT:** ~10 hub groups, ~64 hubs, ~9–11 forum groups, ~40+ forum categories.

---

## 2. Источники и подход

- **arXiv category taxonomy** — физика, математика, quantitative biology, астрофизика, статистика и др.  
- **Science Forums, Physics Forums, PLOS, Springer Nature, Reddit science** — разбивка по дисциплинам (physics, chemistry, biology, medicine, earth science, astronomy).  
- **FindAReddit / Reddit** — 740+ science/engineering сабреддитов: formal, physical, life, social, applied sciences.  
- **Lifestyle-платформы (7 Cups, ThriftyFun, MetaFilter, Habr «Жизнь»)** — health, fitness, food, parenting, pets, DIY, travel, finance, hobbies.  
- **Best practice:** иерархия «группа → много хабов/категорий», slug’и в lowercase через дефис, нейминг в духе существующего IT.

---

## 3. Реалм «Наука» (Science)

### 3.1 Hub groups (Наука)

Предлагается **10 групп** (как в IT), с опорой на arXiv, PLOS и типичные science-сообщества:

| # | Slug | Name (EN) | Комментарий |
|---|------|-----------|--------------|
| 1 | physics | Physics | Классическая, квантовая, ядерная, математическая физика, оптика, плазма |
| 2 | mathematics | Mathematics | Алгебра, анализ, геометрия, теория чисел, комбинаторика, логика, мат. физика |
| 3 | chemistry | Chemistry | Органическая, неорганическая, физхимия, биохимия, аналитическая |
| 4 | biology | Biology | Молекулярная биология, генетика, экология, эволюция, микробиология, ботаника, зоология |
| 5 | earth-environmental | Earth & Environmental Science | Геология, геофизика, климат, океанография, науки об окружающей среде |
| 6 | astronomy-space | Astronomy & Space | Астрофизика, космология, планетология, космические миссии, наблюдения |
| 7 | medicine-health-science | Medicine & Health Science | Медицинская физика, нейронауки, фармация, эпидемиология, биостатистика (научный угол) |
| 8 | computer-science-theory | Computer Science & Theory | Теория вычислений, алгоритмы, криптография, формальные методы (не прикладной IT) |
| 9 | interdisciplinary | Interdisciplinary | Научная коммуникация, история и философия науки, наука и общество, репродукция и данные |
| 10 | research-career | Research & Career | Аспирантура, постдок, гранты, публикации, карьера в науке, этика исследований |

**Итого: 10 hub groups.**

### 3.2 Hubs (Наука) — по группам

**Physics (10–12 хабов):**  
classical-physics, quantum-physics, nuclear-physics, condensed-matter, high-energy-physics, optics, plasma-physics, statistical-mechanics, mathematical-physics, fluid-dynamics, physics-education, biophysics  

**Mathematics (10–12):**  
algebra, analysis, geometry, number-theory, combinatorics, logic-foundations, probability-statistics-theory, dynamical-systems, topology, mathematical-physics, numerical-mathematics, history-of-mathematics  

**Chemistry (8–10):**  
organic-chemistry, inorganic-chemistry, physical-chemistry, biochemistry, analytical-chemistry, materials-chemistry, chemical-education, computational-chemistry, electrochemistry, green-chemistry  

**Biology (12–14):**  
molecular-biology, genetics, ecology, evolution, microbiology, cell-biology, neuroscience, plant-science, zoology, immunology, genomics, systems-biology, synthetic-biology, marine-biology  

**Earth & Environmental (8–10):**  
geology, geophysics, climatology, oceanography, environmental-science, atmospheric-science, paleontology, hydrology, soil-science, sustainability-science  

**Astronomy & Space (6–8):**  
astrophysics, cosmology, planetary-science, stellar-astronomy, observational-astronomy, space-missions, astrobiology, instrumentation-astronomy  

**Medicine & Health Science (6–8):**  
medical-physics, epidemiology, pharmacology, neuroscience-medical, public-health, biomedical-research, clinical-trials, evidence-based-medicine  

**Computer Science & Theory (5–7):**  
algorithms-theory, complexity-theory, cryptography, formal-methods, logic-in-cs, quantum-computing-theory, computational-biology  

**Interdisciplinary (4–6):**  
science-communication, history-of-science, philosophy-of-science, open-science, reproducibility, science-policy  

**Research & Career (5–6):**  
phd-postdoc, grants-funding, academic-publishing, research-career, research-ethics, peer-review  

**Оценочно хабов в Науке: 75–95** — больше, чем в IT.

### 3.3 Группы форума (Наука)

Предлагается **9–10 групп** (аналог IT):

| # | Group name | Назначение |
|---|------------|------------|
| 1 | General | Знакомства, офтоп, новости науки, общие вопросы |
| 2 | Physics & Math | Обсуждения по физике и математике |
| 3 | Life Sciences | Биология, медицина, экология |
| 4 | Chemistry & Materials | Химия, материаловедение |
| 5 | Earth & Space | Науки о Земле, астрономия, космос |
| 6 | Research & Career | Карьера, гранты, публикации, этика |
| 7 | Formats | Q&A, опросы, «покажи и расскажи», анонсы (как в IT) |
| 8 | Learning | Обучение, учебные материалы, вопросы начинающих |
| 9 | Events | Конференции, семинары, школы |
| 10 | Interdisciplinary | Междисциплинарные темы, наука и общество |

### 3.4 Категории форума (Наука) — примерный список по группам

- **General:** free-talk, introductions, off-topic, news-trends (аналоги IT, можно с префиксом science-* при необходимости уникальности slug в БД).  
- **Physics & Math:** physics, mathematics, applied-math, statistics-theory.  
- **Life Sciences:** biology, molecular-biology, ecology, evolution, neuroscience, medicine-research.  
- **Chemistry & Materials:** chemistry, biochemistry, materials-science.  
- **Earth & Space:** earth-science, astronomy, climate-science, planetary-science.  
- **Research & Career:** phd-life, grants, publishing, research-ethics, career.  
- **Formats:** forum-qa, forum-ideas, forum-polls, show-and-tell, announcements.  
- **Learning:** beginners-corner, textbooks-resources, seminars.  
- **Events:** conferences, workshops, summer-schools.  
- **Interdisciplinary:** open-science, science-policy, history-philosophy-science.

**Оценочно категорий: 40–50.**

---

## 4. Реалм «Жизнь» (Life)

### 4.1 Hub groups (Жизнь)

Предлагается **10–11 групп** (на уровне или выше IT), по мотивам ThriftyFun, 7 Cups, MetaFilter, Habr (здоровье, лайфхаки), типичных lifestyle-форумов:

| # | Slug | Name (EN) | Комментарий |
|---|------|-----------|--------------|
| 1 | health-fitness | Health & Fitness | Здоровье, спорт, питание, сон, ментальное здоровье |
| 2 | personal-finance | Personal Finance | Бюджет, инвестиции, налоги, страхование, пенсии |
| 3 | family-parenting | Family & Parenting | Семья, дети, образование детей, многодетность, усыновление |
| 4 | home-diy | Home & DIY | Ремонт, интерьер, сад, мастерская, бытовая техника |
| 5 | travel | Travel | Путешествия, маршруты, визы, отели, удалённый отдых |
| 6 | food-cooking | Food & Cooking | Рецепты, кухни мира, диеты, продукты, напитки |
| 7 | hobbies-creativity | Hobbies & Creativity | Хобби, рукоделие, музыка, фото, коллекционирование |
| 8 | pets | Pets | Содержание, здоровье, породы, приюты |
| 9 | work-life | Work & Life | Баланс работа/жизнь, продуктивность, отпуска, релокация (не IT-карьера) |
| 10 | lifestyle-culture | Lifestyle & Culture | Книги, кино, культура, этикет, минимализм, осознанность |
| 11 | sports-outdoors | Sports & Outdoors | Виды спорта, походы, рыбалка, охота, велосипед, бег |

**Итого: 11 hub groups.**

### 4.2 Hubs (Жизнь) — по группам

**Health & Fitness (8–10):**  
mental-health, nutrition, fitness, sleep, longevity, preventive-health, sports-medicine, wellness, meditation, healthy-habits  

**Personal Finance (8–10):**  
budgeting, investing, taxes, insurance, pensions, real-estate-personal, frugality, crypto-personal, loans-credit, financial-literacy  

**Family & Parenting (6–8):**  
parenting, early-years, school-education, teens, large-families, adoption-foster, eldercare, work-family-balance  

**Home & DIY (8–10):**  
diy-repairs, interior-design, gardening, appliances, cleaning-organization, tools-workshop, smart-home-life, sustainability-home  

**Travel (6–8):**  
travel-tips, destinations, visas-logistics, budget-travel, solo-travel, family-travel, digital-nomads, travel-gear  

**Food & Cooking (6–8):**  
recipes, cuisines, baking, diets-nutrition-cooking, drinks, food-safety, vegetarian-vegan, meal-prep  

**Hobbies & Creativity (8–10):**  
crafts, photography-hobby, music-hobby, reading, board-games, collecting, art-diy, writing-creative, languages-hobby  

**Pets (4–6):**  
dogs, cats, other-pets, pet-health, adoption-rescue, pet-behavior  

**Work & Life (4–6):**  
work-life-balance, productivity-personal, relocation-life, sabbatical, burnout-recovery, time-management  

**Lifestyle & Culture (4–6):**  
books, movies-tv, culture-events, minimalism, mindfulness, etiquette-communication  

**Sports & Outdoors (6–8):**  
running, cycling, hiking, swimming, gym, outdoor-activities, fishing-hunting, winter-sports  

**Оценочно хабов в Жизни: 78–96** — не меньше IT, с запасом.

### 4.3 Группы форума (Жизнь)

Предлагается **9–10 групп**:

| # | Group name | Назначение |
|---|------------|------------|
| 1 | General | Знакомства, офтоп, общие вопросы жизни |
| 2 | Health & Wellness | Здоровье, спорт, питание, ментальное здоровье |
| 3 | Money & Finance | Бюджет, инвестиции, налоги, крупные покупки |
| 4 | Family & Home | Семья, дети, дом, DIY, питомцы |
| 5 | Travel & Leisure | Путешествия, отдых, хобби |
| 6 | Food & Lifestyle | Еда, кулинария, культура, книги, кино |
| 7 | Formats | Q&A, опросы, «покажи и расскажи», анонсы |
| 8 | Support & Advice | Поддержка, советы, личный опыт |
| 9 | Events & Meetups | Встречи, ивенты, локальные тусовки |

### 4.4 Категории форума (Жизнь) — примерно

- **General:** free-talk, introductions, off-topic, news-life.  
- **Health & Wellness:** mental-health, fitness, nutrition, sleep, wellness.  
- **Money & Finance:** budgeting, investing, real-estate, insurance, taxes.  
- **Family & Home:** parenting, diy-home, pets, eldercare.  
- **Travel & Leisure:** travel, hobbies, outdoor.  
- **Food & Lifestyle:** cooking, books, culture, minimalism.  
- **Formats:** forum-qa, forum-ideas, forum-polls, show-and-tell, announcements.  
- **Support & Advice:** advice, experience-sharing, support.  
- **Events & Meetups:** meetups, local-events.

**Оценочно категорий: 35–45.**

---

## 5. Сводная таблица

| Реалм   | Hub groups | Hubs (прибл.) | Forum groups | Forum categories (прибл.) |
|---------|------------|----------------|--------------|---------------------------|
| IT      | 10         | ~64            | 9–11         | ~40+                      |
| Наука   | 10         | 75–95          | 9–10         | 40–50                     |
| Жизнь   | 11         | 78–96          | 9–10         | 35–45                     |

По объёму Наука и Жизнь не уступают IT и могут быть чуть шире по хабам.

---

## 6. Важные замечания по архитектуре

1. **realm_id для контента** уже есть у articles, posts, discussions, channels; у hub_groups и hubs — тоже (038).  
2. **discussion_categories** в текущих миграциях **не имеют realm_id** — таблица общая. Чтобы у Науки и Жизни были **свои** форумы и группы:
   - либо добавлять **realm_id** в `discussion_categories` и заводить отдельные наборы категорий (и групп) на реалм;
   - либо ввести отдельные таблицы/наборы «форум по реалму» и при выборе реалма подставлять соответствующий набор категорий.
3. **Локализация:** для Science и Life понадобятся те же ключи, что и для IT (forumCategoryLabels, forumCategoryGroupLabels, hubGroups, hubs) — с префиксом/неймспейсом по реалму или с уникальными slug (например science-physics, life-health), чтобы не пересекаться с IT.
4. **API и RPC** уже принимают `p_realm_id` для статей, обсуждений, постов, хабов — список хабов и групп форума для Науки/Жизни нужно отдавать с тем же `p_realm_id` (realm = science / life).

---

## 7. Рекомендуемые следующие шаги (без кода в этой задаче)

1. Утвердить списки hub groups и hubs для Science и Life (при необходимости ужать/расширить по вашим приоритетам).  
2. Решить, как в схеме развести форумы по реалмам: `realm_id` в `discussion_categories` vs отдельные сущности.  
3. Завести миграции: вставка hub_groups и hubs с `realm_id` = science, life.  
4. Завести миграции: вставка discussion_categories (и при необходимости групп) с привязкой к реалму.  
5. Добавить ключи локализации (en/ru) для Science и Life (хабы, группы хабов, категории и группы форума).  
6. На фронте: при переключении реалма подставлять соответствующие наборы хабов и категорий форума и передавать `realm_id` в API.

Документ можно использовать как единый референс для таксономии Науки и Жизни и для проектирования миграций и локализации без костылей и техдолга.
