/**
 * Stub for virtual:pwa-register/react when building for Tauri.
 * Tauri uses asset/local protocol; Service Worker requires http(s).
 */
export function useRegisterSW() {
  return {
    needRefresh: [false] as const,
    updateServiceWorker: (_reload?: boolean) => Promise.resolve(),
    offlineReady: [false] as const,
  }
}
