# App Shell stable (single location subscriber + settings animation) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** One subscriber to router location in AppShellLayoutInner; shell components receive pathname-derived props and are memoized; Settings button animates then navigates so animation is not interrupted.

**Architecture:** Layout is the only component that calls useLocation(). It computes pathname, pathnameNormalized, section, isSettingsPage, isAdmin and passes them as props to AppShellLeftCluster, AppShellNav, AppShellSecondPanel, AppShellTopBar, AppShellFAB. Each of these stops using useLocation() for route data and uses props; each is wrapped in React.memo. Settings control is a button that sets gearPressed, and onAnimationComplete calls navigate(settingsPath) with a guard against double navigation.

**Tech Stack:** React 18, React Router 7, motion (Motion), TypeScript. Existing: getSectionFromPath, normalizeCommunityPathname (constants.ts / lib/realms).

---

### Task 1: Define ShellRouteProps type and compute in layout

**Files:**
- Create: `frontend-react/src/components/app-shell/shellRouteProps.ts`
- Modify: `frontend-react/src/components/app-shell/AppShellLayout.tsx`

**Step 1: Create shellRouteProps.ts**

Add a small module that exports the type and a function to compute props from location:

```ts
import type { AppShellSectionId } from './constants'
import { getSectionFromPath } from './constants'
import { normalizeCommunityPathname } from '@/lib/realms'

export interface ShellRouteProps {
  pathname: string
  pathnameNormalized: string
  search: string
  section: AppShellSectionId
  isSettingsPage: boolean
  isAdmin: boolean
}

export function getShellRouteProps(pathname: string, search: string): ShellRouteProps {
  const pathnameNormalized = normalizeCommunityPathname(pathname)
  return {
    pathname,
    pathnameNormalized,
    search: search ?? '',
    section: getSectionFromPath(pathname),
    isSettingsPage:
      pathnameNormalized === '/community/settings' || pathnameNormalized.startsWith('/community/settings/'),
    isAdmin: pathname.startsWith('/admin'),
  }
}
```

**Step 2: Use in AppShellLayoutInner**

In `AppShellLayout.tsx`:
- Import `getShellRouteProps` and `ShellRouteProps` from `./shellRouteProps`.
- In AppShellLayoutInner, after `const location = useLocation()`, add: `const shellRoute = getShellRouteProps(location.pathname, location.search ?? '')`.
- Replace `isAdminContext` usage with `shellRoute.isAdmin`; replace `location.pathname === '/auth'` with `location.pathname === '/auth'` (keep for overflow class, or use a derived flag if desired).
- Pass props to children: `<AppShellLeftCluster {...shellRoute} />`, `<AppShellTopBar isMobile={...} showContentColumn={...} {...shellRoute} />`, `<AppShellFAB {...shellRoute} />`. For AppShellNav and AppShellSecondPanel we will add in later tasks; for now add the same spread to them so the type is satisfied once we add props to those components in subsequent tasks.
- AppShellNav and AppShellSecondPanel do not yet accept ShellRouteProps; so in this task only pass to LeftCluster, TopBar, FAB. For Nav and SecondPanel we will add props in Tasks 4 and 5. So: only LeftCluster, TopBar, FAB receive `{...shellRoute}`. AppShellNav and AppShellSecondPanel stay as they are (no new props yet).

**Step 3: Run build**

Run: `cd frontend-react && npm run build`
Expected: Fails because AppShellLeftCluster, AppShellTopBar, AppShellFAB do not accept the new props yet.

**Step 4: Add optional props to LeftCluster, TopBar, FAB**

- In AppShellLeftCluster: add props so it can accept ShellRouteProps (or a subset). Use optional so existing call site still works: e.g. `pathname?: string`, `pathnameNormalized?: string`, `section?: AppShellSectionId`, `isSettingsPage?: boolean`, `isAdmin?: boolean`, `search?: string`. Use them inside when present; otherwise fall back to useLocation() for now. So: accept ShellRouteProps as optional spread; if provided use pathname, isSettingsPage; if not, use location (backward compat). Actually the design is to remove useLocation from children, so we will pass always from layout. So make the props required for the three components we pass to. So: AppShellLeftCluster receives and uses pathname, pathnameNormalized, isSettingsPage (and for auth we need pathname === '/auth'). Add to LeftCluster: `pathname: string`, `pathnameNormalized: string`, `isSettingsPage: boolean`, `isAdmin?: boolean`, `search?: string` (search not needed for LeftCluster). Same for TopBar and FAB: require the props they need from ShellRouteProps.
- This will force layout to pass them (already done). Run build again; fix any type errors until build passes.

**Step 5: Commit**

```bash
git add frontend-react/src/components/app-shell/shellRouteProps.ts frontend-react/src/components/app-shell/AppShellLayout.tsx frontend-react/src/components/app-shell/AppShellLeftCluster.tsx frontend-react/src/components/app-shell/AppShellTopBar.tsx frontend-react/src/components/app-shell/AppShellFAB.tsx
git commit -m "refactor(app-shell): add ShellRouteProps and pass from layout to LeftCluster, TopBar, FAB"
```

---

### Task 2: AppShellLeftCluster — use props, remove useLocation for route, memo

**Files:**
- Modify: `frontend-react/src/components/app-shell/AppShellLeftCluster.tsx`

**Step 1: Require ShellRouteProps (subset) and use them**

- Component already receives pathname, isSettingsPage from layout. Remove `useLocation()` and any `location.pathname` / `location` usage for route-related logic. Use only props: pathname, isSettingsPage. For auth button use `pathname === '/auth'` (pathname is from props).
- Keep `useNavigate()` and `useCommunityBasePath()`; keep `communityBase` for settings path and realm.
- Ensure isSettingsPage is used for Settings link/button active state and aria-current.

**Step 2: Wrap in React.memo**

- At the end of the file: `export const AppShellLeftCluster = memo(AppShellLeftClusterInner)` and rename current export to AppShellLeftClusterInner, or export default memo(AppShellLeftCluster). Use a named export for the memoized component so layout can keep importing it. If the component is currently `export function AppShellLeftCluster`, change to `function AppShellLeftClusterInner(props) { ... }` and `export const AppShellLeftCluster = memo(AppShellLeftClusterInner)`.

**Step 3: Run build and lint**

Run: `cd frontend-react && npm run build && npm run lint`
Expected: PASS.

**Step 4: Commit**

```bash
git add frontend-react/src/components/app-shell/AppShellLeftCluster.tsx
git commit -m "refactor(app-shell): LeftCluster use route props, remove useLocation, memo"
```

---

### Task 3: Settings button — button + onAnimationComplete → navigate

**Files:**
- Modify: `frontend-react/src/components/app-shell/AppShellLeftCluster.tsx`

**Step 1: Replace Link with button**

- Replace the Settings `<Link to={...}>` with a `<button type="button">` that has the same className and aria-label/aria-current. onClick: call `setGearPressed(true)` only. Do not call navigate in onClick.

**Step 2: Navigate in onAnimationComplete**

- In the motion.div's onAnimationComplete callback: call `navigate(\`${communityBase}/settings\`)` only if `communityBase` is truthy. Add a ref or flag so we only navigate once per click (e.g. `const hasNavigatedRef = useRef(false)`; in onAnimationComplete set it and call navigate; reset hasNavigatedRef when gearPressed becomes false or on next click). Simpler: just call navigate once in onAnimationComplete; if user double-clicks, two animations may run and we might call navigate twice — prevent by checking a ref "navigated" set to true when we call navigate, and don't call again if already true; reset ref when gearPressed goes false.

**Step 3: Guard against empty communityBase**

- Before navigate(), if !communityBase return early (no-op).

**Step 4: Run build**

Run: `cd frontend-react && npm run build`
Expected: PASS.

**Step 5: Commit**

```bash
git add frontend-react/src/components/app-shell/AppShellLeftCluster.tsx
git commit -m "fix(app-shell): Settings button animates then navigates; no Link"
```

---

### Task 4: AppShellNav — accept props, remove useLocation/useParams for route, memo

**Files:**
- Modify: `frontend-react/src/components/app-shell/AppShellNav.tsx`
- Modify: `frontend-react/src/components/app-shell/AppShellLayout.tsx`

**Step 1: Pass shellRoute to AppShellNav**

- In AppShellLayout.tsx, AppShellNav is rendered inside AppShellLeftCluster (check structure). Actually AppShellNav is inside LeftCluster. So LeftCluster must receive and pass down to Nav. Check: AppShellLeftCluster renders AppShellNav. So we need to pass pathname/pathnameNormalized/section from layout to LeftCluster (already done), then LeftCluster passes to AppShellNav. So in LeftCluster, add: `<AppShellNav pathname={pathname} pathnameNormalized={pathnameNormalized} section={section} ... />` (and whatever Nav needs: communityBase from useCommunityBasePath in Nav or passed from LeftCluster). AppShellNav currently uses useLocation and useParams. So Nav needs pathname, pathnameNormalized, and communityBase (or realm). Realm can stay from useParams in Nav or be passed from layout/LeftCluster. Design says pass pathname/pathnameNormalized; communityBase can remain from useCommunityBasePath in Nav. So: Nav accepts pathname, pathnameNormalized, section (optional for Nav). Remove useLocation and useParams from Nav; use props for active state and path logic. LeftCluster passes pathname, pathnameNormalized, section to Nav.

**Step 2: AppShellNav props and memo**

- Add props: pathname: string, pathnameNormalized: string, section?: AppShellSectionId. Remove useLocation() and useParams() for pathname/realm; use props. Keep useNavigate and useCommunityBasePath if Nav needs them for building links. Export as memo(AppShellNav).

**Step 3: LeftCluster passes props to Nav**

- In AppShellLeftCluster, render <AppShellNav pathname={pathname} pathnameNormalized={pathnameNormalized} section={section} ... /> (plus any other props Nav already receives like onRailItemClick).

**Step 4: Run build**

Run: `cd frontend-react && npm run build`
Expected: PASS.

**Step 5: Commit**

```bash
git add frontend-react/src/components/app-shell/AppShellNav.tsx frontend-react/src/components/app-shell/AppShellLeftCluster.tsx
git commit -m "refactor(app-shell): Nav use route props, remove useLocation, memo"
```

---

### Task 5: AppShellSecondPanel — accept props, remove useLocation/useSearchParams, memo

**Files:**
- Modify: `frontend-react/src/components/app-shell/AppShellSecondPanel.tsx`
- Modify: `frontend-react/src/components/app-shell/AppShellLeftCluster.tsx`

**Step 1: SecondPanel accepts ShellRouteProps (pathname, pathnameNormalized, search, section)**

- Add props pathname, pathnameNormalized, search, section. Remove useLocation() and useSearchParams() from SecondPanel; use props for all isActive and section logic.

**Step 2: LeftCluster passes shellRoute to SecondPanel**

- SecondPanel is rendered inside LeftCluster. Pass pathname, pathnameNormalized, search, section from LeftCluster (which gets them from layout via props).

**Step 3: Wrap SecondPanel in React.memo**

**Step 4: Run build**

Run: `cd frontend-react && npm run build`
Expected: PASS.

**Step 5: Commit**

```bash
git add frontend-react/src/components/app-shell/AppShellSecondPanel.tsx frontend-react/src/components/app-shell/AppShellLeftCluster.tsx
git commit -m "refactor(app-shell): SecondPanel use route props, remove useLocation, memo"
```

---

### Task 6: AppShellTopBar and AppShellFAB — use props only, memo

**Files:**
- Modify: `frontend-react/src/components/app-shell/AppShellTopBar.tsx`
- Modify: `frontend-react/src/components/app-shell/AppShellFAB.tsx`

**Step 1: TopBar**

- Already receives shellRoute from layout. Remove useLocation() from TopBar; use only props (pathname, isAdmin, pathnameNormalized etc.). Wrap in React.memo.

**Step 2: FAB**

- Already receives shellRoute from layout. Remove useLocation() from FAB; use only props. Wrap in React.memo.

**Step 3: Run build**

Run: `cd frontend-react && npm run build`
Expected: PASS.

**Step 4: Commit**

```bash
git add frontend-react/src/components/app-shell/AppShellTopBar.tsx frontend-react/src/components/app-shell/AppShellFAB.tsx
git commit -m "refactor(app-shell): TopBar and FAB use props only, memo"
```

---

### Task 7: Tests — layout passes props; Settings defers navigate; shell uses props

**Files:**
- Create or modify: `frontend-react/src/components/app-shell/AppShellLayout.test.tsx` (or equivalent)
- Create or modify: `frontend-react/src/components/app-shell/AppShellLeftCluster.test.tsx` (or equivalent)

**Step 1: Test layout passes shell route props**

- Render AppShellLayout (with Router and AppShellProvider) with initialEntries=['/it/community/settings']. Assert that a child that receives props (e.g. via mock or by checking behavior) gets isSettingsPage true. Minimal test: render layout, navigate to /it/community/settings, expect document to contain something that only shows when isSettingsPage (e.g. aria-current on settings button). If no existing test file, add one under app-shell or pages that renders shell and checks active state.

**Step 2: Test Settings button defers navigate**

- Render AppShellLeftCluster with user, pathname='/it/community', isSettingsPage=false, communityBase='/it/community', and mock useNavigate. Simulate click on Settings button. Assert navigate was not called yet. Then trigger onAnimationComplete (e.g. by jest.advanceTimersByTime(500) if animation uses timers, or by getting the motion callback from a mock). Assert navigate was called with '/it/community/settings'.

**Step 3: Run tests**

Run: `cd frontend-react && npm run test -- --run`
Expected: All relevant tests pass.

**Step 4: Commit**

```bash
git add frontend-react/src/components/app-shell/*.test.tsx
git commit -m "test(app-shell): layout passes route props; Settings defers navigate"
```

---

## Execution

After completing the plan, run full test suite and build once more:

```bash
cd frontend-react && npm run build && npm run test -- --run && npm run lint
```

Plan complete and saved to `docs/plans/2026-02-28-app-shell-stable-implementation.plan.md`.

**Two execution options:**

1. **Subagent-Driven (this session)** — Dispatch a fresh subagent per task, review between tasks, fast iteration.
2. **Parallel Session (separate)** — Open a new session with executing-plans and run the plan task-by-task with checkpoints.

Which approach do you want to use?

---

### Update: Gear animation (useAnimate)

**Problem:** Declarative `motion.div` + `animate` + `gearPressed` state was restarted on every parent re-render (e.g. after `navigate()`), so the spin animation was interrupted when opening settings.

**Solution (by design, no workaround):** Use **imperative** animation via Motion’s `useAnimate()` (see [Motion: useAnimate](https://motion.dev/docs/react-use-animate)). On click: `navigate()` then `animateGear(scope.current, { rotate: 360, scale: [1, 1.15, 1] }, { duration: 0.5, ease: 'easeOut' })`. The animation runs on the DOM element and is not driven by React state, so it completes even when the layout re-renders with new route props. After completion we reset transform (`rotate: 0`, `scale: 1`) so the next click can run the same animation. Guard with `isGearAnimatingRef` to avoid double-trigger; `.catch()` on the animate promise to always clear the ref.

---

### Update: Gear animation from different route branches (portal)

**Problem:** App has multiple route trees that each render their own `AppShellLayout`: `_appshell.tsx` (e.g. `/for-you`), `admin.tsx` (`/admin/*`), `$realm.tsx` (`/:realm/community/*`). When the user clicks Settings from «Для вас» or «Админ», navigation goes to `/:realm/community/settings` — so the **current** layout unmounts and the **realm** layout mounts. The sidebar (and the gear element) unmounts, so any animation started on it is lost.

**Solution:** Run the gear spin in a **root-level portal** that never unmounts on navigation. On Settings click: read `getBoundingClientRect()` of the gear wrapper, call `gearAnimationStore.playAt(rect)`, then `navigate()`. A `GearAnimationPortal` component in `app/root.tsx` subscribes to the store; when `rect` is set it renders a portal at `document.body` with a clone of the gear at that position and runs the spin with Motion’s imperative `animate()` from `"motion"`. When the animation completes (or `useReducedMotion`), the store is cleared and the portal unmounts. Thus the animation always completes regardless of which layout is mounting/unmounting. No route restructure required; one code path for all sections.
