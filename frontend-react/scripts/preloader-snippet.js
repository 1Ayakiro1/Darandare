/**
 * Single source of truth for the preloader injected into index.html by generate-spa-index.js (post-build).
 * Structure must match app/critical-head-content.ts and app/root.tsx Layout for hydration.
 */
export const PRELOADER_STYLES = `
  <style>
    html:has(#app-preloader:not([data-hidden])) { overflow: hidden; }
    #app-preloader, #app-preloader * { box-sizing: border-box !important; margin: 0 !important; padding: 0 !important; }
    #app-preloader {
      position: fixed !important; inset: 0 !important; z-index: 99999 !important;
      display: flex !important; flex-direction: column !important; align-items: center !important; justify-content: center !important;
      background: hsl(var(--preloader-bg, 0 0% 93%)) !important;
      transition: opacity 0.35s ease-out, visibility 0.35s ease-out !important;
      contain: layout style paint !important;
    }
    #app-preloader[data-hidden] { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }
    #app-preloader .preloader-logo {
      width: 100px !important; height: 100px !important;
      background-color: hsl(var(--preloader-color)) !important;
      -webkit-mask: url(./aetheris_logo.svg) center/contain no-repeat;
      mask: url(./aetheris_logo.svg) center/contain no-repeat;
      animation: preloader-enter 0.5s ease-out forwards !important;
    }
    @keyframes preloader-enter { 0% { opacity: 0; transform: scale(0.9); } 100% { opacity: 1; transform: scale(1); } }
  </style>`;

export const PRELOADER_DIV =
  '<div id="app-preloader" aria-hidden="false" aria-label="Loading"><div class="preloader-logo"></div></div>';
