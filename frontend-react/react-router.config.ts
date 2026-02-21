import type { Config } from '@react-router/dev/config';

export default {
  appDirectory: 'app',
  buildDirectory: 'dist',
  /** SPA mode: no SSR. Avoids 500 / Quirks Mode / hydration issues. Server only serves index.html + assets. */
  ssr: false,
  future: {
    v8_viteEnvironmentApi: false,
  },
} satisfies Config;
