import type { Config } from '@react-router/dev/config';

export default {
  appDirectory: 'app',
  buildDirectory: 'dist',
  /** SSR only when CLOUDFLARE=1 (workerd). Otherwise SPA — avoids Node SSR 500 / Quirks Mode / hydration issues. */
  ssr: process.env.CLOUDFLARE === '1' || process.env.CLOUDFLARE === 'true',
  future: {
    /** Enable so that `vite build` runs both client and SSR builds; SSR build generates index.html with __reactRouterContext for HydratedRouter. */
    v8_viteEnvironmentApi: true,
  },
} satisfies Config;
