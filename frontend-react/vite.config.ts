import path from "path"
import fs from "node:fs"
import dns from "node:dns"
import { reactRouter } from "@react-router/dev/vite"
import { VitePWA } from "vite-plugin-pwa"
import { defineConfig } from "vite"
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
        if (res.statusCode === 500) return true
        return origWrite(chunk as any, encoding as any, cb)
      }
    }
    res.end = function (chunk: unknown, encoding?: string | (() => void), cb?: () => void) {
      if (res.statusCode === 500) {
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
        httpServer.prependListener("request", (_req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse) => {
          wrapResEndFor500(res, res.end.bind(res), errorHtml)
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
        const r = res as {
          statusCode: number
          end: (c?: unknown, e?: unknown, cb?: () => void) => void
          setHeader: (n: string, v: string) => void
        }
        wrapResEndFor500(r, r.end.bind(r), errorHtml)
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
      server.middlewares.use((err: unknown, _req: unknown, res: unknown, next: (e?: unknown) => void) => {
        if (!err) return next!()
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

/** In dev, clear #root and server-injected links so client <Links /> is the only source; avoids hydration mismatch when RR serves SSR HTML. Also strip preload/modulepreload so unused resources don't trigger console warnings (Tauri entry does not load RR manifest/root). */
const SPA_CLEAR_SCRIPT =
  '<script>(function(){var d=document;var r=d.getElementById("root");if(r)r.innerHTML="";var links=d.head.querySelectorAll("link");for(var i=links.length-1;i>=0;i--){var rel=(links[i].rel||"").toLowerCase();if(rel==="stylesheet"||rel==="modulepreload"||rel.indexOf("preload")!==-1)links[i].remove();}})();</script>'

/** Our client entry path for script src (Vite dev serves it from project root). */
const ENTRY_CLIENT_PATH = "/app/entry.client.tsx"

function vitePluginInjectSpaClearScript() {
  return {
    name: "vite-plugin-inject-spa-clear-script",
    configureServer(server: { httpServer?: import("node:http").Server | null }) {
      const httpServer = server.httpServer
      if (!httpServer) return
      httpServer.prependListener("request", (req: import("node:http").IncomingMessage, res: import("node:http").ServerResponse) => {
        const url = req.url ?? ""
        const pathname = url.split("?")[0]
        // Only when URL has ?tauri=1 (Tauri devUrl). Do NOT use User-Agent — some browsers/envs send "tauri" and then the app never loads in the browser.
        const isTauri = url.includes("tauri=1")
        const isDocumentLike =
          pathname === "" ||
          pathname === "/" ||
          (!pathname.includes(".") && !pathname.startsWith("/@") && !pathname.startsWith("/node_modules"))
        // Only intercept response when we might modify (tauri=1). For browser requests we don't touch res at all so the document is never modified.
        if (!isTauri) return
        if (!isDocumentLike) return
        const chunks: Buffer[] = []
        const origWrite = res.write.bind(res)
        const origEnd = res.end.bind(res)
        res.write = function (chunk: unknown, ...args: unknown[]) {
          if (chunk != null) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
          return true
        }
        res.end = function (chunk?: unknown, ...args: unknown[]) {
          if (chunk != null) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)))
          const body = Buffer.concat(chunks).toString("utf8")
          const isHtml = res.statusCode === 200 && body.trimStart().startsWith("<!")
          const willModify = isHtml && body.length > 0
          if (!res.headersSent) res.setHeader("Cache-Control", "no-store, must-revalidate")
          if (willModify) {
            let injected = body.replace(/<\/body\s*>/i, SPA_CLEAR_SCRIPT + "</body>")
            // Strip modulepreload / preload links for app modules so browser doesn't preload them and warn (Tauri entry doesn't load them)
            injected = injected.replace(/<link\s+[^>]+>/gi, (tag) => {
              const relMatch = tag.match(/rel\s*=\s*["']([^"']*)["']/i)
              const rel = (relMatch?.[1] ?? "").toLowerCase()
              const hrefMatch = tag.match(/href\s*=\s*["']([^"']*)["']/i)
              const href = hrefMatch?.[1] ?? ""
              if (rel === "stylesheet" || rel === "modulepreload") return ""
              if (rel === "preload" && (/@id|virtual|root\.tsx/.test(href))) return ""
              return tag
            })
            let entryReplaced = false
            injected = injected.replace(/<script\s+[^>]+>/gi, (tag) => {
              if (entryReplaced) return tag
              if (!/type\s*=\s*["']module["']/i.test(tag)) return tag
              if (/src\s*=\s*["']\/@vite/i.test(tag)) return tag
              entryReplaced = true
              return `<script type="module" src="${ENTRY_CLIENT_PATH}">`
            })
            return origEnd(injected, ...(args as [any]))
          }
          return origEnd(Buffer.concat(chunks), ...(args as [any]))
        }
      })
    },
  }
}

export default defineConfig(({ command }) => ({
  plugins: [
    ...(process.env.VITEST ? [] : [vitePluginSSRErrorDoc()]),
    ...(process.env.VITEST ? [] : [reactRouter()]),
    ...(command === "serve" && !process.env.VITEST ? [vitePluginInjectSpaClearScript()] : []),
    ...(forCloudflare ? [cloudflare()] : []),
    // No @vitejs/plugin-react: it duplicates React Refresh with RR's HMR and causes "RefreshRuntime has already been declared". Vite's esbuild handles JSX.
    // PWA plugin always loaded so ReloadPrompt can import virtual:pwa-register/react; in dev SW is disabled to avoid serving cached HTML.
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: null,
      manifest: false,
      devOptions: { enabled: false },
      // Disable Workbox for Tauri: SW requires http/https, and navigateFallback can return index.html for chunk 404 → MIME type error + reload loop
      workbox: command === "build" && !forTauri ? {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api/, /\/assets\//, /\/sw\.js$/, /\/workbox-/, /\/manifest\.json$/],
      } : undefined,
    }),
  ],
  base: forTauri ? "./" : "/",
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
          // Single vendor chunk to avoid cross-chunk init order / React reference errors (createContext, forwardRef, lexical 'Vr' in supabase)
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('react-router') || id.includes('@tanstack/react-query') || id.includes('@radix-ui') || id.includes('vaul') || id.includes('lucide-react') || id.includes('@supabase/')) return 'react-vendor'
          // Do NOT split prosemirror into a separate chunk — causes "localsInner" when two copies exist
          if (id.includes('highlight.js') || id.includes('lowlight')) return 'editor'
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
  },
  server: {
    port: 5173,
    host: true, // Listen on all interfaces (IPv4 + IPv6); Firefox often uses ::1 for localhost
    headers: {
      'Cache-Control': 'no-store',
    },
    // ⚠️ Прокси удален - бэкенд теперь полностью на Supabase
    // Все API вызовы идут напрямую через @supabase/supabase-js
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
}))

