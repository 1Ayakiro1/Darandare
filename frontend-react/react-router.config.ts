import type { Config } from '@react-router/dev/config';

export default {
  appDirectory: 'app',
  buildDirectory: 'dist',
  /** SPA mode: no SSR. Avoids 500 / Quirks Mode / hydration issues. Server only serves index.html + assets. */
  ssr: false,
  future: {
    /** Enable so that `vite build` runs both client and SSR builds; SSR build generates index.html with __reactRouterContext for HydratedRouter. */
    v8_viteEnvironmentApi: true,
  },
} satisfies Config;
