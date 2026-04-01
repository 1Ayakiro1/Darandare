# Testing (Darandare frontend-react)

## Unit tests (Vitest)

- **Run:** `npm run test` (watch) or `npm run test:run` (single run)
- **Config:** `vite.config.ts` → `test` (globals, jsdom, `src/test/setup.ts`)
- **Coverage:** `src/lib/getErrorMessage.test.ts`, `src/lib/queryConstants.test.ts`, `src/hooks/useRateLimitHandler.test.tsx`

Add new tests next to the module (e.g. `foo.test.ts` or `foo.test.tsx`) or under `src/test/` if shared.

## E2E (planned)

Recommended: **Playwright** for critical user flows. Scenarios to implement when adding E2E:

1. **Auth:** login (OAuth or email), logout, session persistence
2. **Feed:** open home, list articles, open article, pagination/filters
3. **Article:** create draft, edit, publish (or save draft)
4. **Payments / subscriptions:** if applicable, key billing flows

Start with one **smoke test** (e.g. home page loads and main shell is visible) without real Supabase auth, then add flows as needed. Use environment variables or test fixtures for API/base URL so CI can run against a test backend or mocks.
