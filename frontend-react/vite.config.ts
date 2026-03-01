import path from "path"
import fs from "node:fs"
import dns from "node:dns"
import { reactRouter } from "@react-router/dev/vite"
import { VitePWA } from "vite-plugin-pwa"
import { defineConfig, loadEnv } from "vite"
import { cloudflare } from "@cloudflare/vite-plugin"
import { OPTIMIZE_DEPS_INCLUDE } from "./vite.optimize-deps-include"

// Avoid localhost DNS reordering (Node <17): Chrome/Firefox can resolve to different addresses and get 500/connection issues.
dns.setDefaultResultOrder("verbatim")

const forCloudflare = process.env.CLOUDFLARE === "1" || process.env.CLOUDFLARE === "true"
const forTauri = process.env.BUILD_FOR_TAURI === "1" || process.env.BUILD_FOR_TAURI === "true"

/** Ensure 500 responses include DOCTYPE (avoid Quirks Mode in Firefox) and log when 500 is sent. */
function vitePluginSSRErrorDoc() {
  const errorHtml = (msg: string) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Error</title></head>
<body><h1>Internal Server Error</h1><p>Check the dev server terminal for the error.</p><pre>${escapeHtml(msg)}</pre></body></html>`

  function wrapResEndFor500(
    req: { headers?: { accept?: string } },
    res: {
      statusCode: number
      setHeader: (n: string, v: string) => void
      end: (c?: unknown, e?: unknown, cb?: () => void) => void
      write?: (c: unknown, e?: string | (() => void), cb?: () => void) => boolean
    },
    origEnd: (c?: unknown, e?: unknown, cb?: () => void) => void,
    errorHtmlFn: (msg: string) => string
  ) {
    const writeBuffer: Buffer[] = []
    const origEndBound = origEnd.bind(res)
    const origWrite =
      typeof res.write === "function"
        ? (res.write as (c: unknown, e?: unknown, cb?: () => void) => boolean).bind(res)
        : null
    if (origWrite) {
      res.write = function (chunk: unknown, encoding?: string | (() => void), cb?: () => void) {
        if (chunk != null) writeBuffer.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
        if (res.statusCode === 500 && req.headers?.accept?.includes('text/html')) return true
        return origWrite(chunk as any, encoding as any, cb)
      }
    }
    res.end = function (chunk: unknown, encoding?: string | (() => void), cb?: () => void) {
      if (res.statusCode === 500 && req.headers?.accept?.includes('text/html')) {
        const fromWrite = writeBuffer.length ? Buffer.concat(writeBuffer).toString() : ""
        const fromEnd = typeof chunk === "string" ? chunk : (chunk != null && typeof (chunk as Buffer).toString === "function" ? (chunk as Buffer).toString() : "") ?? ""
        const body = fromWrite + fromEnd
        if (!body.trimStart().startsWith("<!DOCTYPE") && !body.trimStart().startsWith("<!doctype")) {
          console.error("[Vite] 500 response; replacing body for DOCTYPE. Original:", body.slice(0, 200))
          res.setHeader("Content-Type", "text/html; charset=utf-8")
          return origEndBound(errorHtmlFn(body || "Internal Server Error"), typeof encoding === "function" ? encoding : cb)
        }
        for (const b of writeBuffer) origWrite!(b)
      }
      return origEndBound(chunk as any, encoding as any, cb)
    }
  }

  return {
    name: "vite-plugin-ssr-error-doc",
    configureServer(server: {
      httpServer?: import("node:http").Server | null
      config: { root: string }
      middlewares: {
        use: (fn: (err?: unknown, req?: unknown, res?: unknown, next?: (err?: unknown) => void) => void) => void
        stack?: Array<{ route: string; handle: (req: unknown, res: unknown, next: (err?: unknown) => void) => void }>
      }
    }) {
      // Apply HTTP-level patch in post-callback so httpServer is definitely available
      const applyHttpPatch = () => {
        const httpServer = server.httpServer
        if (!httpServer) {
          console.warn("[vite-plugin-ssr-error-doc] httpServer is null, 500 body replacement may not run")
          return
        }
        httpServer.prependListener("request", (req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse) => {
          wrapResEndFor500(req, res, res.end.bind(res), errorHtml)
        })
      }
      // Favicon redirect only; document requests (GET /, GET /pricing, etc.) go to RR plugin so HTML gets __reactRouterContext and full route tree.
      const faviconRedirect = (req: unknown, res: unknown, next: (err?: unknown) => void) => {
        const method = (req as { method?: string }).method
        const pathname = (req as { url?: string }).url?.split("?")[0] ?? ""
        if (method === "GET" && pathname === "/favicon.ico") {
          ;(res as { writeHead: (a: number, b: Record<string, string>) => void; end: () => void }).writeHead(302, { Location: "/favicon-32x32.png" })
          ;(res as { end: () => void }).end()
          return
        }
        next()
      }

      // Wrap res.end so 500 responses get DOCTYPE (avoid Quirks Mode in Firefox)
      const wrapResEnd = (req: unknown, res: unknown, next: (err?: unknown) => void) => {
        const request = req as { headers?: { accept?: string } }
        const r = res as {
          statusCode: number
          end: (c?: unknown, e?: unknown, cb?: () => void) => void
          setHeader: (n: string, v: string) => void
        }
        wrapResEndFor500(request, r, r.end.bind(r), errorHtml)
        next()
      }

      server.middlewares.use(wrapResEnd)

      const prependFavicon = () => {
        const stack = (server.middlewares as { stack?: Array<{ route: string; handle: (req: unknown, res: unknown, next: (err?: unknown) => void) => void }> }).stack
        if (Array.isArray(stack)) {
          stack.unshift({ route: "", handle: faviconRedirect })
          console.log("[vite-plugin-ssr-error-doc] favicon redirect prepended; document requests go to RR plugin")
        }
      }

      // Error handler when next(err) is called
      server.middlewares.use((err: unknown, req: unknown, res: unknown, next: (e?: unknown) => void) => {
        if (!err) return next!()
        const request = req as { headers?: { accept?: string } }
        // Let Vite's default error handler deal with JS module errors (so it shows the overlay)
        if (!request.headers?.accept?.includes("text/html")) return next(err)

        const r = res as { setHeader: (a: string, b: string) => void; statusCode: number; end: (s: string) => void }
        const msg = err instanceof Error ? err.message : String(err)
        const stack = err instanceof Error ? err.stack : ""
        console.error("[Vite SSR/document error]", msg, stack)
        r.setHeader("Content-Type", "text/html; charset=utf-8")
        r.statusCode = 500
        r.end(errorHtml(msg))
      })

      return () => {
        prependFavicon()
        applyHttpPatch()
      }
    },
  }
}

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const r2PublicUrl = env.VITE_R2_PUBLIC_URL?.trim() || ''
  return {
  plugins: [
    ...(process.env.VITEST ? [] : [vitePluginSSRErrorDoc()]),
    ...(forCloudflare ? [cloudflare({ viteEnvironment: { name: "ssr" } })] : []),
    ...(process.env.VITEST ? [] : [reactRouter()]),
    // No @vitejs/plugin-react: it duplicates React Refresh with RR's HMR and causes "RefreshRuntime has already been declared". Vite's esbuild handles JSX.
    // PWA plugin always loaded so ReloadPrompt can import virtual:pwa-register/react; in dev SW is disabled to avoid serving cached HTML.
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      manifest: false,
      devOptions: { enabled: false },
      // Disable Workbox for Tauri: SW requires http/https, and navigateFallback can return index.html for chunk 404 → MIME type error + reload loop
      workbox: command === "build" && !forTauri ? {
        // Only precache client assets; server/ chunks must not be in SW (they exceed size and are not for browser).
        globPatterns: ["client/**/*.{js,css,html,ico,png,svg,woff2}"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api/, /\/assets\//, /\/sw\.js$/, /\/workbox-/, /\/manifest\.json$/],
      } : undefined,
    }),
  ],
  base: forTauri ? "./" : "/",
  // Inline CLOUDFLARE so entry.server.tsx branches correctly in server bundle (Node vs Workers).
  define: {
    "process.env.CLOUDFLARE": JSON.stringify(process.env.CLOUDFLARE ?? ""),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      ...(forTauri ? { "virtual:pwa-register/react": path.resolve(__dirname, "src/pwa-register-stub.ts") } : {}),
    },
    dedupe: [
      "react",
      "react-dom",
      "react-dom/client",
      "@tanstack/react-query",
      // Single instance for BlockNote/Tiptap/Plate — avoids "localsInner" and Yjs constructor errors
      "yjs",
      "prosemirror-model",
      "prosemirror-state",
      "prosemirror-view",
      "prosemirror-transform",
      "prosemirror-keymap",
      "prosemirror-commands",
      "prosemirror-tables",
      "prosemirror-history",
      "prosemirror-gapcursor",
      "prosemirror-inputrules",
      "prosemirror-dropcursor",
      "prosemirror-highlight",
    ],
  },
  build: {
    // Avoid "Can't resolve original location of error" sourcemap warnings (Radix/shadcn and similar)
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // ── Strategy: split the old monolithic react-vendor into parallel-loadable chunks.
          //
          // All vendor chunks get <link rel="modulepreload"> from React Router 7 (via manifest),
          // so they download simultaneously over HTTP/2 — no waterfall.
          // Smaller individual chunks → faster per-chunk parse time on mobile Safari
          // (Nitro JIT doesn't get V8-style streaming/background compilation).
          //
          // Single React instance is guaranteed by resolve.dedupe — no double-context risk.
          //
          // RULE: only explicitly chunk deps that are ALWAYS loaded on every page.
          // Heavy page-specific deps (recharts, dnd-kit, etc.) are NOT listed here so
          // Rollup auto-splits them into the route chunks that actually need them.
          //
          // prosemirror / yjs / @blocknote / @tiptap / @platejs are intentionally omitted:
          // they must stay inside the lazy editor route chunks to avoid "localsInner" errors.

          // ── 1. React runtime — minimum needed before any component can run ──
          if (
            id.includes('/node_modules/react/') ||
            id.includes('/node_modules/react-dom/') ||
            id.includes('/node_modules/scheduler/')
          ) return 'vendor-react'

          // ── 2. React Router — routing layer ──
          if (id.includes('/react-router') || id.includes('/@react-router/')) return 'vendor-router'

          // ── 3. TanStack — QueryClientProvider in root.tsx; needed on every page ──
          if (id.includes('/@tanstack/')) return 'vendor-tanstack'

          // ── 4. Supabase — auth/data layer; loads in parallel, not blocking ──
          if (id.includes('/@supabase/')) return 'vendor-supabase'

          // ── 5. Radix UI + lightweight UI primitives (vaul, cmdk) ──
          if (
            id.includes('/@radix-ui/') ||
            id.includes('/node_modules/vaul/') ||
            id.includes('/node_modules/cmdk/')
          ) return 'vendor-radix'

          // ── 6. Icon libraries (tree-shaken but sizeable in aggregate) ──
          if (
            id.includes('/node_modules/lucide-react/') ||
            id.includes('/@phosphor-icons/')
          ) return 'vendor-icons'

          // ── 7. Animation library ──
          if (
            id.includes('/node_modules/motion/') ||
            id.includes('/node_modules/framer-motion/')
          ) return 'vendor-motion'

          // ── 8. Tiny universal utilities (always present, cheap to include) ──
          if (
            id.includes('/node_modules/zustand/') ||
            id.includes('/node_modules/nanoid/') ||
            id.includes('/node_modules/clsx/') ||
            id.includes('/node_modules/class-variance-authority/') ||
            id.includes('/node_modules/tailwind-merge/') ||
            id.includes('/node_modules/fast-deep-equal/') ||
            id.includes('/node_modules/extend/') ||
            id.includes('/node_modules/dompurify/') ||
            id.includes('/node_modules/isbot/') ||
            id.includes('/node_modules/@floating-ui/') ||
            id.includes('/node_modules/react-helmet-async/') ||
            id.includes('/node_modules/sonner/')
          ) return 'vendor-utils'

          // ── Syntax highlighting — kept with editor lazy chunks ──
          // highlight.js / lowlight are imported only by @blocknote/code-block; they remain
          // auto-split alongside blocknote (no explicit chunk → Rollup co-locates them).

          // Everything else (recharts, dnd-kit, date-fns, AWS SDK, prosemirror, yjs,
          // @blocknote, @tiptap, @platejs …) → no explicit chunk: Rollup auto-splits
          // these into the route/component chunks that actually import them.
        },
      },
    },
  },
  optimizeDeps: {
    force: true,
    noDiscovery: true,
    include: [...OPTIMIZE_DEPS_INCLUDE],
    // Don't pre-bundle: loads before React in dev → "createContext of undefined"
    exclude: ['@tanstack/react-query'],
  },
  ssr: {
    noExternal: ['react-helmet-async'],
    // Cloudflare Workers: resolve react-dom/server to browser build (renderToReadableStream), not Node (renderToPipeableStream)
    ...(forCloudflare ? { resolve: { conditions: ['worker', 'import', 'module', 'browser', 'default'] } } : {}),
  },
  server: {
    port: 5173,
    host: true, // Listen on all interfaces (IPv4 + IPv6); Firefox often uses ::1 for localhost
    headers: {
      'Cache-Control': 'no-store',
    },
    // R2 images same-origin в dev: избегаем OpaqueResponseBlocking и CORS/404 при загрузке превью
    // Allowed path prefixes (must match ALLOWED_R2_PATH_PREFIXES in r2-url-helper)
    ...(r2PublicUrl ? {
      proxy: {
        '/api/r2-proxy': {
          target: r2PublicUrl.replace(/\/$/, ''),
          changeOrigin: true,
          rewrite: (reqPath: string) => {
            const p = reqPath.replace(/^\/api\/r2-proxy\/?/, '').trim()
            if (!p || p.includes('..')) return '/__invalid__'
            const allowed = ['blogs/', 'channels/', 'avatars/', 'covers/', 'articles/', 'blog-banners/']
            if (!allowed.some((prefix) => p.startsWith(prefix))) return '/__invalid__'
            return '/' + p
          },
        },
      },
    } : {}),
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
  }
})

