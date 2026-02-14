# Security

## Environment and secrets

- **Never commit** `.env` or any file containing real credentials. They are listed in `.gitignore`.
- Variables with the `VITE_` prefix are embedded in the client bundle at build time. Do not put secret keys (R2 secret key, Supabase service role, etc.) in `VITE_` variables—only use them for non-secret configuration (e.g. Supabase URL, anon key is public by design; R2 secret must not be in frontend).

## If `.env` or secrets were committed

1. **Rotate all exposed credentials immediately:**
   - Supabase: create a new anon key in Dashboard → Settings → API and revoke the old one.
   - Cloudflare R2: create new API tokens and delete the old ones.
   - Cloudflare Turnstile: create a new site key if the production key was exposed.
2. Remove the file from git history (e.g. `git filter-repo` or BFG Repo-Cleaner) so the secrets are not in clones or forks.
3. Ensure `.env` and `frontend-react/.env` remain in `.gitignore` so they are not committed again.
