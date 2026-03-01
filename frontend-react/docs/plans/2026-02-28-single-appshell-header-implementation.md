# Single AppShell Header — Implementation Summary

**Date:** 2026-02-28  
**Goal:** Remove all custom page headers and use only the AppShell TopBar.

## Done

1. **TrendingPage** — Removed standalone layout branch; page always renders ScrollArea content (used at `/:realm/community/articles/trending`).
2. **EditArticlePage** — Removed fixed header; title set via `setPageTitle(t('createArticle.editingTitle'))` in AppShell.
3. **Collections** — New routes `$realm.community.collections._index` and `$realm.community.collections.$id`; legacy `/collections` and `/collections/:id` redirect to realm URLs; headers removed from CollectionsListPage and CollectionDetailPage; CollectionDetailPage uses `setPageTitle(collection.title)` and in-content actions dropdown.
4. **Achievements** — Route moved to `_appshell.achievements` (URL `/achievements`); root `achievements.tsx` removed; headers removed from AchievementsPage; `PATH_TO_TITLE_KEY['/achievements']` added.
5. **Reading list & drafts** — New routes `$realm.community.reading-list` and `$realm.community.drafts`; redirects updated; headers removed; "Clear all" / "New draft" moved into page content.
6. **Constants** — `PATH_TO_TITLE_KEY` and `SECOND_PANEL_CONFIG` updated for `/community/collections`, `/community/reading-list`, `/community/drafts`; `getTitleKeyForPath`, `getParentPath`, `getSectionFromPath` extended; AppShellSecondPanel reading-list `isActive` fixed.
7. **Navigation** — AccountSheet, HotkeysListener, HubBookmarksPreview use `communityBase` for collections, reading-list, drafts links.

## Files Touched

- `src/pages/TrendingPage.tsx`, `EditArticlePage.tsx`, `CollectionsListPage.tsx`, `CollectionDetailPage.tsx`, `AchievementsPage.tsx`, `ReadingListPage.tsx`, `DraftsPage.tsx`
- `app/routes/`: new `$realm.community.collections._index.tsx`, `$realm.community.collections.$id.tsx`, `$realm.community.reading-list.tsx`, `$realm.community.drafts.tsx`, `_appshell.achievements.tsx`; redirects in `collections._index.tsx`, `collections.$id.tsx`, `reading-list.tsx`, `drafts.tsx`; deleted `achievements.tsx`
- `src/components/app-shell/constants.ts`, `AppShellSecondPanel.tsx`, `constants.test.ts`
- `src/components/AccountSheet.tsx`, `HotkeysListener.tsx`, `community/HubBookmarksPreview.tsx`
- `docs/analysis-custom-header-vs-appshell.md`

## Testing

- `npm run test:run -- src/components/app-shell/constants.test.ts` — passed.
