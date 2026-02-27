# Three Realms (IT, Science, Life) — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Ввести три реалма (IT, Science, Life) с shared schema: таблица `realms`, `realm_id` во всех realm-scoped таблицах, доступ через RPC; роутинг `/:realm/community/*`, глобальные маршруты без реалма; переключатели реалмов и миграция существующих данных в IT.

**Architecture:** Подход A из дизайна: одна БД, таблица `realms`, колонка `realm_id` в таблицах контента и таксономии; профили и геймификация по (user_id, realm_id); чтение realm-scoped данных только через RPC с `p_realm_id`. React Router 7: layout `$realm.tsx`, дочерние `$realm.community.*` и т.д.; редиректы старых URL → `/it/...`.

**Tech Stack:** Supabase (Postgres, RLS, RPC), React Router 7 (file-based, `@react-router/fs-routes`), TypeScript, Zustand, TanStack Query.

**Design doc:** `docs/plans/2026-02-26-three-realms-it-science-life-design.md`

---

## Phase 1: Database — Realms and schema changes

### Task 1.1: Create `realms` table and seed IT, Science, Life

**Files:**
- Create: `frontend-react/supabase-migrations/037_realms_table.sql`

**Step 1: Add migration file**

Create migration that:
- Creates table `public.realms` with columns: `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `slug text NOT NULL UNIQUE`, `name text NOT NULL`, `sort_order int NOT NULL DEFAULT 0`, `created_at timestamptz NOT NULL DEFAULT now()`.
- Creates index `idx_realms_slug ON realms(slug)`.
- Inserts three rows: `(slug, name, sort_order)` = `('it', 'IT', 0)`, `('science', 'Science', 1)`, `('life', 'Life', 2)`.
- Enables RLS; policy "Anyone can read realms" for SELECT.

**Step 2: Run migration locally**

Run: `cd frontend-react && npx supabase db push` (or your local migration command).  
Expected: migration applies without error.

**Step 3: Commit**

```bash
git add frontend-react/supabase-migrations/037_realms_table.sql
git commit -m "feat(realms): add realms table and seed it, science, life"
```

---

### Task 1.2: Add `realm_id` to hub_groups and hubs

**Files:**
- Create: `frontend-react/supabase-migrations/038_realm_id_hub_groups_hubs.sql`
- Modify: all RPCs and selects that touch hub_groups/hubs (later tasks)

**Step 1: Add migration**

- Add column `realm_id uuid NOT NULL REFERENCES public.realms(id) ON DELETE CASCADE` to `public.hub_groups`. Create index `idx_hub_groups_realm ON hub_groups(realm_id)`.
- Add column `realm_id` to `public.hubs` (same FK and index). Update UNIQUE to `(realm_id, group_id, slug)` or keep (group_id, slug) per realm by adding realm_id to unique.
- Backfill: set `realm_id` to the IT realm id for all existing rows (subquery selecting id from realms where slug = 'it').
- Add NOT NULL constraint after backfill if needed.

**Step 2: Run migration**

Run migrations. Expected: success.

**Step 3: Commit**

```bash
git add frontend-react/supabase-migrations/038_realm_id_hub_groups_hubs.sql
git commit -m "feat(realms): add realm_id to hub_groups and hubs, backfill IT"
```

---

### Task 1.3: Add `realm_id` to articles, posts, discussions, channels

**Files:**
- Create: `frontend-react/supabase-migrations/039_realm_id_content_tables.sql`

**Step 1: Add migration**

Add `realm_id uuid NOT NULL REFERENCES public.realms(id) ON DELETE CASCADE` and index on `realm_id` to:
- `public.articles` (or v2_articles if that’s the primary table — verify in codebase)
- `public.posts`
- `public.discussions` (or equivalent discussion table)
- `public.channels`

Backfill all with IT realm id. Add NOT NULL after backfill.

**Step 2: Run migration**

Apply and verify.

**Step 3: Commit**

```bash
git add frontend-react/supabase-migrations/039_realm_id_content_tables.sql
git commit -m "feat(realms): add realm_id to articles, posts, discussions, channels"
```

---

### Task 1.4: Realm-scoped profile table (realm_profiles)

**Files:**
- Create: `frontend-react/supabase-migrations/040_realm_profiles.sql`

**Step 1: Add migration**

- Create table `public.realm_profiles` with: `user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `realm_id uuid NOT NULL REFERENCES public.realms(id) ON DELETE CASCADE`, plus profile fields (nickname, tag, bio, avatar, cover_image or equivalent — align with current `profiles`). Primary key `(user_id, realm_id)`. Index on `(realm_id, user_id)`.
- RLS: users can read any realm_profile; users can insert/update only their own row (`user_id = auth.uid()`).
- Optional: keep `public.profiles` as “global” default and have realm_profiles override per realm; or migrate to realm_profiles only. Design doc says “one profile in onboarding used as default for all realms” — so either one row in realm_profiles per realm (copied at first visit) or profiles stays and realm_profiles holds overrides. Simplest: realm_profiles is the only profile store; onboarding creates one row per realm with same data (or one row and app treats “no realm_profile” as use default from first created). Specify in migration comment: “One row per (user, realm). Onboarding creates rows for all realms with same data.”

**Step 2: Backfill from profiles**

Insert into realm_profiles from profiles for all users, for realm_id = IT (so existing users get IT profile). Other realms get same data or leave for “first visit” creation per product decision.

**Step 3: Run migration and commit**

---

### Task 1.5: Gamification per realm (user_xp or equivalent)

**Files:**
- Create: `frontend-react/supabase-migrations/041_gamification_realm_id.sql`

**Step 1: Add migration**

Identify gamification tables (e.g. user_levels, xp, achievements). Add `realm_id uuid NOT NULL REFERENCES public.realms(id)` (and index) to those tables. Backfill IT. Adjust primary/unique keys if needed (e.g. (user_id, realm_id)).

**Step 2: Run and commit**

---

### Task 1.6: Notifications `realm_id` (nullable)

**Files:**
- Create: `frontend-react/supabase-migrations/042_notifications_realm_id.sql`

**Step 1: Add migration**

Add column `realm_id uuid NULL REFERENCES public.realms(id) ON DELETE SET NULL` to notifications table. Index on `realm_id`. Backfill: set to IT realm for existing rows where applicable; leave NULL for system notifications.

**Step 2: Run and commit**

---

### Task 1.7: Update RPCs — search_articles and article RPCs with p_realm_id

**Files:**
- Create or modify: new migration `043_rpc_search_articles_realm.sql`
- Modify: `frontend-react/src/lib/supabase.ts` (Database types) when RPC signatures change

**Step 1: Migration**

- Alter `search_articles` (and any get_article_*) to accept `p_realm_id uuid` (or p_realm_slug text and resolve to id). Add to all relevant RPCs `WHERE realm_id = p_realm_id` (and join through realm_id where needed). Ensure existing callers can be updated to pass realm (next phase).

**Step 2: Run migration and commit**

---

### Task 1.8: Update remaining RPCs (hubs, posts, discussions, profile, gamification)

**Files:**
- Create: `frontend-react/supabase-migrations/044_rpc_realm_id_remaining.sql`

**Step 1: Migration**

Update all RPCs that return or filter realm-scoped data to accept `p_realm_id` (or slug) and filter by `realm_id`. List: get_hub_groups_with_hubs, get_hub_details, toggle_hub_subscription, search/load posts, discussions, get_user_profile (by realm), gamification reads/writes. Add indexes used in new WHERE clauses if missing.

**Step 2: Run and commit**

---

## Phase 2: Frontend — Constants, types, and realm context

### Task 2.1: Realms constant and types

**Files:**
- Create: `frontend-react/src/lib/realms.ts`
- Modify: (none yet)

**Step 1: Add realms constant and helper**

In `frontend-react/src/lib/realms.ts`:
- Export `REALM_SLUGS = ['it', 'science', 'life'] as const` and type `RealmSlug = typeof REALM_SLUGS[number]`.
- Export `REALMS: { slug: RealmSlug; name: string; sortOrder: number }[]` for display (or fetch from API; for now constant is fine).
- Export `isValidRealmSlug(slug: string): slug is RealmSlug`.
- Export `DEFAULT_REALM_SLUG: RealmSlug = 'it'` for redirects.

**Step 2: Commit**

```bash
git add frontend-react/src/lib/realms.ts
git commit -m "feat(realms): add REALMS constant and RealmSlug type"
```

---

### Task 2.2: localStorage key for last selected realm

**Files:**
- Modify: `frontend-react/src/lib/realms.ts` or `frontend-react/src/lib/constants.ts`

**Step 1: Add key and helpers**

- Constant `LAST_REALM_STORAGE_KEY = 'aetheris_last_realm'`.
- `getLastRealmSlug(): RealmSlug | null` — read from localStorage, validate with isValidRealmSlug, return or null.
- `setLastRealmSlug(slug: RealmSlug): void` — write to localStorage.

**Step 2: Commit**

```bash
git add frontend-react/src/lib/realms.ts
git commit -m "feat(realms): last realm localStorage key and get/set helpers"
```

---

### Task 2.3: Realm picker page (choose realm before /:realm/community)

**Files:**
- Create: `frontend-react/src/pages/RealmPickerPage.tsx`
- Create: `frontend-react/app/routes/realm-picker.tsx` (or similar — route without realm prefix)

**Step 1: Implement RealmPickerPage**

- Page shows three cards/buttons: IT, Science, Life (use REALMS). On click: call setLastRealmSlug(slug), navigate to `/${slug}/community`. Use i18n for labels. Optional: brief description per realm.

**Step 2: Add route**

- Add `app/routes/realm-picker.tsx` that renders RealmPickerPage (or use existing route name per your convention). URL e.g. `/realm-picker` or `/choose-realm`.

**Step 3: Commit**

```bash
git add frontend-react/src/pages/RealmPickerPage.tsx frontend-react/app/routes/realm-picker.tsx
git commit -m "feat(realms): add realm picker page and route"
```

---

## Phase 3: Routing — Realm layout and redirects

### Task 3.1: Realm layout route ($realm.tsx)

**Files:**
- Create: `frontend-react/app/routes/$realm.tsx`
- Modify: (none yet)

**Step 1: Create layout**

- File `app/routes/$realm.tsx`: default export component that reads `useParams().realm`. If `!isValidRealmSlug(realm)` → `<Navigate to="/it/community" replace />` (or to realm-picker). Otherwise render `<Outlet />`. No AppShell here if AppShell is only inside community; or wrap with AppShell so all `/:realm/*` have shell — align with current community.tsx which wraps with AppShellLayout.

**Step 2: Commit**

```bash
git add frontend-react/app/routes/\$realm.tsx
git commit -m "feat(realms): add $realm layout with slug validation"
```

---

### Task 3.2: Move community under realm — create $realm.community.tsx and $realm.community._index.tsx

**Files:**
- Create: `frontend-react/app/routes/$realm.community.tsx`
- Create: `frontend-react/app/routes/$realm.community._index.tsx`
- Modify: later — move remaining community.* under $realm.community.*

**Step 1: Add realm community layout**

- Copy current `app/routes/community.tsx` content to `app/routes/$realm.community.tsx` (AppShellLayout + Outlet). Ensure layout uses realm from params for any realm-specific UI.

**Step 2: Add index**

- Copy `app/routes/community._index.tsx` (or equivalent) to `app/routes/$realm.community._index.tsx`; update any paths in component to use `/${realm}/community/...` (from useParams().realm).

**Step 3: Verify routes**

Run dev server, open `/it/community`. Expected: Community hub page under realm layout.

**Step 4: Commit**

```bash
git add frontend-react/app/routes/\$realm.community.tsx frontend-react/app/routes/\$realm.community._index.tsx
git commit -m "feat(realms): add $realm.community layout and index route"
```

---

### Task 3.3: Move all community.* routes under $realm.community.*

**Files:**
- Many: rename/copy `community.X` → `$realm.community.X` for every community child route.

**Step 1: List and move**

For each file in app/routes that starts with `community.` (and is not the layout):
- Create `$realm.community.<rest>` with same content. Update internal links and navigations to use `/${realm}/community/...` (get realm from useParams()). Remove or keep old community.* for redirect (next task). Prefer creating new files and then adding redirects from old routes.

**Step 2: Commit**

One commit per logical group (e.g. articles, posts, discussions) or one big commit with message "feat(realms): move community routes under $realm.community"

---

### Task 3.4: Redirect old /community and /profile etc. to /it/...

**Files:**
- Modify: `app/routes/community.tsx`, `app/routes/community._index.tsx`, and/or add redirect routes.

**Step 1: Redirect routes**

- Change `app/routes/community.tsx` to: `<Navigate to="/it/community" replace />`. Same for `community._index.tsx` if it still exists. Add `app/routes/community.$.tsx` splat that redirects to `/it/community` (or to `/it/community/...` by mapping path). Alternatively: keep one `community.tsx` that does `<Navigate to="/it/community" replace />` and ensure all `/community/*` hit a redirect to `/it/community/*`.

**Step 2: Profile redirect**

- `_appshell.profile.$id.tsx`: redirect to `/it/profile/:id` (or add $realm.profile.$id and redirect old profile to /it/profile/:id).

**Step 3: Trending, reading-list, drafts**

- Add `$realm.trending.tsx`, `$realm.reading-list.tsx`, `$realm.drafts.tsx` (or under $realm.community if they live under community). Redirect old `trending.tsx`, `reading-list.tsx`, `drafts.tsx` to `/it/trending`, `/it/reading-list`, `/it/drafts`.

**Step 4: Commit**

```bash
git add app/routes/
git commit -m "feat(realms): redirect old /community and /profile to /it/..."
```

---

### Task 3.5: Global routes — for-you, remove rudiments

**Files:**
- Create: `frontend-react/app/routes/for-you.tsx` (if not exists)
- Modify or remove: explore, courses, networking, developers routes per design (remove or redirect to /it)

**Step 1: for-you route**

- Ensure route `for-you.tsx` exists and renders For You page (global, no realm).

**Step 2: Remove or redirect rudiments**

- Delete or redirect `explore._index.tsx`, `courses._index.tsx`, `courses.$slug.tsx`, `networking.tsx`, `developers.tsx` to `/it` or 404 per product. Design says remove; if redirect preferred, redirect to `/it/community`.

**Step 3: Commit**

---

## Phase 4: API layer — pass realm to all RPCs and queries

### Task 4.1: Articles API — add realm to search and get

**Files:**
- Modify: `frontend-react/src/api/articles.ts`
- Modify: `frontend-react/src/lib/supabase.ts` (Database types for RPC)

**Step 1: Update search_articles calls**

- Every call to `supabase.rpc('search_articles', ...)` must include `p_realm_id` or `p_realm_slug`. Resolve slug to id in API or in RPC. Add realm parameter to exported functions (e.g. `searchArticles(realmId: string, ...)` or `searchArticles(realmSlug: RealmSlug, ...)`).

**Step 2: Update getArticle*, getArticleContent, etc.**

- Same: pass realm and add to RPC params. Update types in supabase.ts if RPC return shape changes.

**Step 3: Commit**

```bash
git add frontend-react/src/api/articles.ts
git commit -m "feat(realms): pass realm to articles RPCs"
```

---

### Task 4.2: Hubs API — add realm to getHubGroupsWithHubs and related

**Files:**
- Modify: `frontend-react/src/api/hubs.ts`

**Step 1: Update getHubGroupsWithHubs**

- Add parameter `realmId: string` (or realmSlug). Call RPC with p_realm_id. Filter or ensure backend returns only hubs for that realm.

**Step 2: Update toggleHubSubscription, getSubscribedHubIds, setHubSubscriptions**

- Ensure hub IDs are realm-scoped (no change if hub_id is already unique across realms). If RPC needs realm context, add it.

**Step 3: Commit**

---

### Task 4.3: Profile API — get profile by realm

**Files:**
- Modify: `frontend-react/src/api/profile.ts`
- Modify: `frontend-react/src/types/profile.ts` if needed

**Step 1: Update getUserProfile**

- Accept `realmId: string` (or slug). Call RPC or query realm_profiles for (user_id, realm_id). Return profile for that realm (or fallback to default).

**Step 2: Update updateProfile**

- When updating profile in settings, accept realmId and update realm_profiles row for (user, realm).

**Step 3: Commit**

---

### Task 4.4: Gamification, notifications, posts, discussions APIs

**Files:**
- Modify: `frontend-react/src/api/` (gamification, notifications, posts, discussions)

**Step 1: Add realm to all relevant functions**

- Pass realm_id/slug into every RPC and query that reads or writes realm-scoped data. Update types.

**Step 2: Commit**

---

### Task 4.5: Query keys and invalidation by realm

**Files:**
- Modify: `frontend-react/src/lib/queryConstants.ts`
- Modify: components that use useQuery for realm-scoped data

**Step 1: Include realm in query keys**

- For any query key that fetches realm-scoped data, add realm (slug or id) to the key array so that changing realm invalidates/separates cache. E.g. `['articles', realmSlug, ...]`, `['hubs', realmSlug]`.

**Step 2: Update useQuery call sites**

- Ensure components under `/:realm/*` get realm from useParams() and pass to API and query keys.

**Step 3: Commit**

---

## Phase 5: UI — Realm switchers and onboarding

### Task 5.1: Realm switcher menu (logo click in rail)

**Files:**
- Modify: `frontend-react/src/components/app-shell/AppShellLeftCluster.tsx` (or where logo link lives)
- Create: `frontend-react/src/components/app-shell/RealmSwitcherMenu.tsx` (optional)

**Step 1: Add menu on logo click**

- Logo in rail: on click open a dropdown/popover showing current realm (“Вы в: IT”) and list of other realms (Science, Life). Each item links to same path with other realm: e.g. replace segment in pathname from current realm to selected. Use REALMS and useParams().realm. On select: setLastRealmSlug(slug), navigate to new path.

**Step 2: Commit**

```bash
git add frontend-react/src/components/app-shell/
git commit -m "feat(realms): realm switcher menu on logo click in rail"
```

---

### Task 5.2: Realm switcher on Community Hub page

**Files:**
- Modify: `frontend-react/src/pages/CommunityHubPage.tsx`

**Step 1: Add switcher block**

- At top of main content (above welcome text), add a realm switcher (tabs or pills): IT | Science | Life. Current from useParams().realm; on click navigate to `/${slug}/community`. Optional: use same RealmSwitcherMenu component or inline tabs.

**Step 2: Commit**

---

### Task 5.3: Landing — “Войти в сообщество” to last realm or realm picker

**Files:**
- Modify: component that renders landing “Войти в сообщество” button (likely `frontend-react/src/pages/HomePage.tsx` or landing component)

**Step 1: Change link/onClick**

- If getLastRealmSlug() returns a slug → navigate to `/${slug}/community`. Else → navigate to `/realm-picker` (or whatever route you chose for realm picker).

**Step 2: Commit**

---

### Task 5.4: Onboarding — choose first realm and redirect

**Files:**
- Modify: `frontend-react/src/pages/OnboardingPage.tsx`
- Modify: `frontend-react/app/routes/onboarding.tsx` if needed

**Step 1: Add realm choice step**

- In onboarding, add step (or final step) to choose realm: IT, Science, Life. On submit: setLastRealmSlug(selected), create realm_profiles for all realms with same data (or only selected realm — align with design). Redirect to `/${selected}/community`.

**Step 2: Commit**

---

### Task 5.5: Profile and settings — realm switcher and “other realms” links

**Files:**
- Modify: `frontend-react/src/pages/ProfilePage.tsx`
- Modify: Settings profile section (e.g. `frontend-react/src/pages/settings/` or similar)

**Step 1: Profile page**

- Right panel / sidebar: add links “This user in Science”, “This user in Life” (for current realm IT) using REALMS and building `/${realm}/profile/${id}`. Add hint for own profile: “You can customize profile per realm” (first visit only if desired).

**Step 2: Settings profile section**

- Add realm switcher at top of profile settings block; on change load/save realm_profiles for selected realm.

**Step 3: Commit**

---

### Task 5.6: Notifications — show realm badge

**Files:**
- Modify: notification list component and notification item type

**Step 1: Add realm_id to notification type and API**

- Ensure API returns realm_id (or realm_slug) for each notification. Add to type.

**Step 2: Render badge**

- For each item, if realm_id/slug present (non-system), show small badge with realm name (IT / Science / Life). System notifications: no badge.

**Step 3: Commit**

---

### Task 5.7: Admin — realm filter in relevant sections

**Files:**
- Modify: admin pages (moderation, content, users — as per design)

**Step 1: Add realm dropdown/filter**

- In admin sections that list realm-scoped content, add realm filter (All / IT / Science / Life). Pass filter to API and list only that realm’s data.

**Step 2: Commit**

---

### Task 5.8: Search — default current realm, option “all realms”

**Files:**
- Modify: search command or search page component

**Step 1: Default to current realm**

- When opening search from `/:realm/community`, pass realm to search API by default.

**Step 2: Add toggle**

- Add checkbox or toggle “Search in all realms”. When on, call search with no realm filter (or special value) and show results with realm badge per result.

**Step 3: Commit**

---

## Phase 6: Cleanup and tests

### Task 6.1: Remove deprecated community.* route files (after redirects)

**Files:**
- Delete: old `app/routes/community.*` files that are now replaced by `$realm.community.*`, keeping only redirects where needed.

**Step 1: Delete redundant files**

- Ensure every old path redirects to /it/... then remove duplicate route files. Keep single redirect route if required (e.g. community.tsx → Navigate to /it/community).

**Step 2: Commit**

---

### Task 6.2: Update bottom bar and nav constants for realm paths

**Files:**
- Modify: `frontend-react/src/components/app-shell/constants.ts`, `rightPanelConstants.ts`, bottom bar config

**Step 1: Paths include realm**

- BOTTOM_BAR_NAV_ITEMS and APP_SHELL_NAV_ITEMS: paths must be realm-aware. Either use function `getRealmPath(realm)(path)` that returns `/${realm}${path}` or store current realm in context and build paths with it. Update isActive logic to match `/:realm/community` etc.

**Step 2: Commit**

---

### Task 6.3: Add tests for realm validation and redirects

**Files:**
- Create: `frontend-react/src/lib/realms.test.ts`
- Create or modify: route/loader tests for $realm redirect on invalid slug

**Step 1: Unit tests for realms.ts**

- Test isValidRealmSlug('it' | 'science' | 'life' | 'invalid'). Test getLastRealmSlug/setLastRealmSlug (mock localStorage).

**Step 2: Integration or route test**

- Test that visiting /invalid-realm/community redirects to /it/community or realm-picker.

**Step 3: Commit**

```bash
git add frontend-react/src/lib/realms.test.ts
git commit -m "test(realms): realm validation and storage helpers"
```

---

### Task 6.4: i18n keys for realm names and UI

**Files:**
- Modify: `frontend-react/src/locales/en.json`, `frontend-react/src/locales/ru.json`

**Step 1: Add keys**

- e.g. `realms.it`, `realms.science`, `realms.life`, `realms.current`, `realmPicker.title`, `realmSwitcher.ariaLabel`. Use in RealmPickerPage, realm switcher menu, notifications badge.

**Step 2: Commit**

---

## Execution handoff

Plan complete and saved to `docs/plans/2026-02-26-three-realms-implementation-plan.md`.

**Two execution options:**

1. **Subagent-Driven (this session)** — Dispatch a fresh subagent per task (or per phase), review between tasks, fast iteration.
2. **Parallel Session (separate)** — Open a new session with executing-plans skill and run in a worktree with checkpoint-based execution.

Which approach do you prefer?
