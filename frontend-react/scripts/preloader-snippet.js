/**
 * Single source of truth for the preloader injected into index.html by generate-spa-index.js (post-build).
 * Structure must match app/critical-head-content.ts and app/root.tsx Layout for hydration.
 */
export const PRELOADER_STYLES = `
  <style>
    html:has(#app-preloader:not([data-hidden])), html.preloader-active { overflow: hidden; }
    /* Match preloader so no white flash when it fades (app CSS loads with JS bundle). */
    body { background: hsl(var(--preloader-bg, 0 0% 93%)) !important; }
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
      -webkit-mask: url(./darandare_logo.svg) center/contain no-repeat;
      mask: url(./darandare_logo.svg) center/contain no-repeat;
      animation: preloader-enter 0.5s ease-out forwards !important;
    }
    @keyframes preloader-enter { 0% { opacity: 0; transform: scale(0.9); } 100% { opacity: 1; transform: scale(1); } }
  </style>`;

export const PRELOADER_DIV =
  '<div id="app-preloader" aria-hidden="false" aria-label="Loading"><div class="preloader-logo"></div></div>';

/** Run as soon as preloader is in DOM: lock body scroll in browsers that don't support :has(). */
export const PRELOADER_ACTIVE_SCRIPT =
  '<script>document.documentElement.classList.add("preloader-active");</script>';

/**
 * Safety-net: if React never calls PreloaderDismiss (network error, JS exception),
 * hide the preloader after 8 s so users aren't stuck on a blank screen forever.
 * Normal fast load: PreloaderDismiss hides it well under 2 s.
 * Build closing tag with string concat so this file does not contain literal </script> (would break when injected into HTML).
 */
const PRELOADER_MAX_MS = 8000;
export const PRELOADER_SAFETY_SCRIPT =
  '<!-- Safety net: hide preloader if React fails to load -->'
  + '<script>(function(){var el=document.getElementById("app-preloader");if(el)setTimeout(function(){if(el&&!el.hasAttribute("data-hidden")){el.setAttribute("data-hidden","");el.setAttribute("aria-hidden","true");document.documentElement.classList.remove("preloader-active");}},'
  + PRELOADER_MAX_MS + ');})();'
  + '</scr' + 'ipt>';
