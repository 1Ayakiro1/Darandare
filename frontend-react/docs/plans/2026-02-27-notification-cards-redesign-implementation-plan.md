# Notification Cards Redesign — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Refactor notification cards on the notifications page to the approved two-line Variant B design: who → what → where, relative time, no comment preview, unread = bold name only.

**Architecture:** Extract shared `timeAgo` into `@/lib/date` and use it in both NotificationPopover and NotificationsPage. Refactor `NotificationRow` in `NotificationsPage.tsx` to a strict two-line layout (line 1: avatar + name/badges + relative time; line 2: action text + «Title» in one truncated line), remove comment block, and apply unread styling only to the name.

**Tech Stack:** React 18, TypeScript, Tailwind, existing `@/lib/notifications` and `@/lib/constants` (FEED_CARD_GAP_CLASS), i18n keys `notifications.popover.justNow|minutesAgo|hoursAgo|daysAgo`.

**Design reference:** `docs/plans/2026-02-27-notification-cards-redesign-design.md`

---

## Task 1: Shared timeAgo helper

**Files:**
- Create: `frontend-react/src/lib/date.ts`
- Modify: `frontend-react/src/components/NotificationPopover.tsx` (remove local `timeAgo`, import from `@/lib/date`)
- Test: `frontend-react/src/lib/date.test.ts` (new)

**Step 1: Create `src/lib/date.ts` with `timeAgo`**

Implement a function that takes `(createdAt: string, t: (key: string, params?: Record<string, unknown>) => string)` and returns a string using the same logic as in NotificationPopover (minutes &lt; 1 → justNow, &lt; 60 → minutesAgo, &lt; 24h → hoursAgo, else daysAgo). Use i18n keys `notifications.popover.justNow`, `notifications.popover.minutesAgo`, `notifications.popover.hoursAgo`, `notifications.popover.daysAgo` (with `{ count }` where needed).

**Step 2: Write failing test for timeAgo**

In `frontend-react/src/lib/date.test.ts`: mock `t` to return the key; call `timeAgo` with a date 5 minutes ago and assert the second argument to `t` was `notifications.popover.minutesAgo` with `{ count: 5 }` (or equivalent). Add a case for "just now" (date now) and one for hours/days.

**Step 3: Run test to verify it fails**

Run: `cd frontend-react && npm run test:run -- src/lib/date.test.ts`  
Expected: FAIL (e.g. module not found or function not defined).

**Step 4: Implement timeAgo in `src/lib/date.ts` and run test**

Copy logic from NotificationPopover into `date.ts`, export `timeAgo`. Run the same test command. Expected: PASS.

**Step 5: Switch NotificationPopover to use shared timeAgo**

In `frontend-react/src/components/NotificationPopover.tsx`: delete the local `timeAgo` function (lines ~26–36). Add: `import { timeAgo } from '@/lib/date'`. Run: `npm run test:run` (or at least tests that touch NotificationPopover if any). Expected: no regressions.

**Step 6: Commit**

```bash
git add frontend-react/src/lib/date.ts frontend-react/src/lib/date.test.ts frontend-react/src/components/NotificationPopover.tsx
git commit -m "refactor: extract timeAgo to @/lib/date for reuse"
```

---

## Task 2: NotificationRow two-line layout and styling

**Files:**
- Modify: `frontend-react/src/pages/NotificationsPage.tsx` (NotificationRow, ~523–637)

**Step 1: Import timeAgo and FEED_CARD_GAP_CLASS**

At top of NotificationsPage: add `import { timeAgo } from '@/lib/date'` and `import { FEED_CARD_GAP_CLASS } from '@/lib/constants'`. Ensure the list of notifications uses `FEED_CARD_GAP_CLASS` for spacing between cards (if not already).

**Step 2: Line 1 — avatar, name, badges, relative time**

In NotificationRow, keep avatar (40×40, existing). First line layout: avatar + flex container with `min-w-0 flex-1` containing: name (with unread: `font-semibold text-foreground`, read: `font-medium text-muted-foreground`) + optional realm badge + optional "Платформа" for system; then time with `text-xs text-muted-foreground shrink-0 ml-auto` using `timeAgo(notification.createdAt, t)`. Remove the absolute date (toLocaleString). Name truncate with `truncate`/`min-w-0` so time stays visible.

**Step 3: Line 2 — single line, no comment block**

Second line: one div with `text-sm text-muted-foreground truncate`. Content: `notification.message` (or formatted message) + when article/post/discussion title exists, append ` «${truncateTitle(title, 40)}»` (one line, truncate by width). Remove the entire block that renders `notification.comment?.text` (comment preview).

**Step 4: Unread styling only on name**

Remove from the Card className: `isUnread && 'border border-primary/60 bg-primary/5 hover:bg-primary/5'` and `!isUnread && 'opacity-75'`. Keep card background as in design (e.g. `bg-surface-subtle`). Unread state is expressed only by name typography (font-semibold + text-foreground vs font-medium + text-muted-foreground).

**Step 5: A11y and interaction**

Ensure Card keeps: `role="button"`, `tabIndex={0}`, `onKeyDown` for Enter/Space with `preventDefault`, focus-visible ring, `cursor-pointer`. Click still: mark read if unread, then `navigate(getNotificationNavigationPath(notification))`.

**Step 6: Run tests**

Run: `cd frontend-react && npm run test:run -- src/pages/NotificationsPage.test.tsx src/lib/notifications.test.ts`  
Fix any failures (e.g. snapshots or assertions that expected old structure). Expected: all pass.

**Step 7: Commit**

```bash
git add frontend-react/src/pages/NotificationsPage.tsx
git commit -m "feat(notifications): two-line card layout, relative time, no comment preview, unread = bold name"
```

---

## Task 3: Optional — extract NotificationCard component

**Files:**
- Create: `frontend-react/src/components/notification-card/NotificationCard.tsx` (optional)
- Modify: `frontend-react/src/pages/NotificationsPage.tsx` (use NotificationCard if created)

Only do this if you want to reuse the same card in NotificationPopover later. If so: move the NotificationRow JSX and logic into a shared `NotificationCard` that accepts `notification`, `onMarkRead`, and optional `onActivate`; use it in NotificationsPage and optionally in NotificationPopover. Otherwise skip this task.

---

## Verification

- Notifications page: two-line cards, relative time, no comment block, unread = bold name only.
- Popover: still shows relative time (via shared timeAgo).
- `npm run test:run` in frontend-react passes.
- Manual check: mark read/unread, keyboard nav, click navigates correctly.
