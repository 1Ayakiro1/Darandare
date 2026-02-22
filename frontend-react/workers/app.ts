/**
 * Cloudflare Pages/Workers entry for React Router v7 SSR.
 * Use: npm run build:cloudflare then deploy with wrangler.
 */
import { createRequestHandler } from "@react-router/cloudflare";

const requestHandler = createRequestHandler({
  build: () => import("virtual:react-router/server-build"),
  mode: import.meta.env.MODE,
});

export default {
  async fetch(request: Request, env: unknown, ctx: ExecutionContext) {
    try {
      return await requestHandler({
        request,
        env,
        ctx,
        waitUntil: ctx.waitUntil.bind(ctx),
        passThroughOnException: ctx.passThroughOnException.bind(ctx),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const stack = err instanceof Error ? err.stack : undefined;
      console.error("[Worker] Unhandled exception:", message, stack);
      return new Response(
        `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Error</title></head><body><h1>Application Error</h1><pre>${escapeHtml(message)}</pre>${stack ? `<pre>${escapeHtml(stack)}</pre>` : ""}</body></html>`,
        { status: 500, headers: { "Content-Type": "text/html; charset=utf-8" } }
      );
    }
  },
};

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
