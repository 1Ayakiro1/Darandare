/**
 * Cloudflare Pages/Workers entry for React Router v7 SSR.
 * Use: npm run build:cloudflare then deploy with wrangler.
 */
import { createRequestHandler } from "@react-router/cloudflare";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE
);

export default {
  async fetch(request: Request, env: unknown, ctx: ExecutionContext) {
    return requestHandler(request, {
      cloudflare: { env, ctx },
    } as any);
  },
};
