# Landing Audience Strip (replace Tech Marquee) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the horizontal tech marquee on the landing page with a two-layer block: slogan (audience) + a row of tech tags with rotating highlight (no scroll).

**Architecture:** One new section in `ForumLandingPage` between Hero and Features. Slogan from existing i18n key `forumLanding.hero.audience`. Subset of `TECH_TAG_KEYS` as `LANDING_TAG_KEYS`; state for active index, setInterval to advance; respect `prefers-reduced-motion`. Remove current marquee section and related useMemo.

**Tech Stack:** React, motion (optional for scale), Tailwind, existing i18n (useTranslation), existing TECH_TAG_KEYS and forumLanding.techTags.

**Design reference:** `docs/plans/2026-02-28-landing-audience-strip-design.md`

---

## Task 1: Add LANDING_TAG_KEYS and reduce-motion–aware active index state

**Files:**
- Modify: `frontend-react/src/pages/ForumLandingPage.tsx`

**Step 1:** Add constant and state.

- After `TECH_TAG_KEYS` (around line 35), add a fixed subset for the strip, e.g. 8–10 keys. Example (adjust keys to taste):

```ts
const LANDING_TAG_KEYS = [
  'react', 'typescript', 'rust', 'nodejs', 'python', 'go', 'docker', 'postgresql', 'graphql',
] as const
```

- In the component: add state `const [activeTagIndex, setActiveTagIndex] = useState(0)`.
- Add `useEffect` that:
  - Uses `window.matchMedia('(prefers-reduced-motion: reduce)')`; if matches, do nothing (leave index 0).
  - Otherwise runs `setInterval` every 2500–3000 ms to set `setActiveTagIndex(i => (i + 1) % LANDING_TAG_KEYS.length)`.
  - Returns cleanup that clears the interval.

**Step 2:** Remove the old marquee-only logic: delete the `useMemo` for `techTagKeys` (lines ~96–104) and the `isMobile` usage that was only for that (if `isMobile` is not used elsewhere in the file, remove it; otherwise keep and only remove the useMemo).

**Step 3:** Commit.

```bash
git add frontend-react/src/pages/ForumLandingPage.tsx
git commit -m "refactor(landing): add LANDING_TAG_KEYS and active-tag state with reduced-motion"
```

---

## Task 2: Replace marquee section with two-layer block (slogan + tags row)

**Files:**
- Modify: `frontend-react/src/pages/ForumLandingPage.tsx`

**Step 1:** Replace the Tech Marquee section (the whole `<section className="border-y border-border/50 bg-muted/20 overflow-hidden py-3 sm:py-5">` block including the inner div with `animate-marquee` and the map over `techTagKeys`) with the new block:

- Same outer `<section>` classes: `border-y border-border/50 bg-muted/20 overflow-hidden py-3 sm:py-5` (optionally add a container class for centering if needed).
- Inside: a wrapper (e.g. `container px-6` or similar) with two parts:
  1. **Slogan:** One `<p>` with `t('forumLanding.hero.audience')`, classes e.g. `text-sm sm:text-base text-muted-foreground text-center` (and optional `aria-hidden="true"` if decorative). No animation or a simple opacity on mount is fine.
  2. **Tags row:** A `flex flex-wrap justify-center gap-3 sm:gap-4` (or similar) container. Map over `LANDING_TAG_KEYS` (or a slice for mobile, e.g. first 6 on small screens). Each item: a `<span>` with `t('forumLanding.techTags.' + key)`, and apply:
     - If index === activeTagIndex: stronger color (e.g. `text-foreground`) and scale (e.g. `scale-105` or motion `scale: 1.05`).
     - Else: `text-muted-foreground`.
     - Use transition classes so the change is smooth. For reduced motion, active index will stay 0 so no animation in practice.

**Step 2:** Ensure the section does not use `animate-marquee` or any horizontal scroll; remove any reference to `techTagKeys` in this section.

**Step 3:** Commit.

```bash
git add frontend-react/src/pages/ForumLandingPage.tsx
git commit -m "feat(landing): replace tech marquee with audience strip (slogan + rotating highlight tags)"
```

---

## Task 3: Responsive and a11y pass

**Files:**
- Modify: `frontend-react/src/pages/ForumLandingPage.tsx`

**Step 1:** On narrow viewports, use fewer tags if desired (e.g. `LANDING_TAG_KEYS.slice(0, 6)` when `isMobile` or a media query). Reuse `useMediaQuery('(max-width: 767px)')` if still in the file; otherwise add it back only for this slice.

**Step 2:** Add `aria-hidden="true"` to the tags row container if the block is purely decorative; otherwise leave it so screen readers can read the text. Ensure the slogan is either readable or explicitly decorative.

**Step 3:** Verify in browser: reduced-motion mode (DevTools or OS) disables the rotating highlight; no horizontal overflow on small screens.

**Step 4:** Commit.

```bash
git add frontend-react/src/pages/ForumLandingPage.tsx
git commit -m "fix(landing): audience strip responsive slice and a11y attributes"
```

---

## Task 4: Update docs and optional test

**Files:**
- Modify: `frontend-react/docs/LANDING_PAGE_STUDY.md` (table row for Tech Marquee → Audience strip).
- Optional: Create or extend test for `ForumLandingPage` (e.g. that section renders slogan and tag list, and that with reduced-motion mock the active index does not change).

**Step 1:** In `LANDING_PAGE_STUDY.md`, update the structure table: replace the "Tech Marquee" row with "Audience strip (slogan + rotating highlight tags)".

**Step 2:** If project convention requires a test for changed components, add a minimal test (e.g. render landing, assert slogan text and presence of tag list; optionally mock matchMedia for reduced motion and assert no interval advancement). Otherwise skip.

**Step 3:** Commit.

```bash
git add frontend-react/docs/LANDING_PAGE_STUDY.md [and test file if added]
git commit -m "docs: update landing study for audience strip; add test if applicable"
```

---

## Execution handoff

Plan complete and saved to `docs/plans/2026-02-28-landing-audience-strip.md`.

**Two execution options:**

1. **Subagent-Driven (this session)** — Dispatch a fresh subagent per task, review between tasks, fast iteration.
2. **Parallel Session (separate)** — Open a new session with executing-plans and run the plan there with checkpoints.

Which approach do you want?
