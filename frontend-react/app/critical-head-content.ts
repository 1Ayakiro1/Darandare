/**
 * Single source for critical head/body content so Layout and (optionally) index.html stay in sync.
 * Used by root.tsx Layout for SSR/build; index.html may duplicate for initial Vite serve.
 */

export const THEME_SCRIPT = `(function () {
  try {
    var r = document.documentElement;
    var raw = localStorage.getItem('darandare:appearance');
    var pref = null;
    var theme = null;
    var trustPreloaderCache = false;

    if (raw) {
      try {
        pref = JSON.parse(raw);
      } catch (_) {
        pref = null;
      }
    }

    if (pref && (pref.theme === 'dark' || pref.theme === 'light')) {
      theme = pref.theme;
      trustPreloaderCache = true;
    } else {
      // Normalize any legacy or unknown theme (including "system") to the product default (dark).
      var legacyTheme = localStorage.getItem('theme');
      if (legacyTheme === 'dark' || legacyTheme === 'light') {
        theme = legacyTheme;
        trustPreloaderCache = true;
      } else {
        theme = 'dark';
      }
      if (pref) {
        pref.theme = theme;
        try {
          localStorage.setItem('darandare:appearance', JSON.stringify(pref));
        } catch (_) { }
      }
    }

    var resolved = theme;

    // Defaults for accent "pure" (product default) when no cache — avoids FOUC on first load.
    var DEFAULT_PRIMARY_LIGHT = '0 0% 0%';
    var DEFAULT_PRIMARY_DARK = '0 0% 100%';
    var DEFAULT_DESTRUCTIVE_LIGHT = '0 72% 48%';
    var DEFAULT_DESTRUCTIVE_DARK = '0 72% 42%';
    var DEFAULT_DESTRUCTIVE_FG = '210 40% 98%';

    if (resolved === 'dark') {
      r.classList.add('dark');
      r.style.setProperty('--background', '0 0% 8%');
      r.style.setProperty('--foreground', '0 0% 96%');
      r.style.setProperty('--card', '0 0% 10%');
      r.style.setProperty('--muted', '0 0% 14%');
      r.style.setProperty('--border', '0 0% 22%');
    } else {
      r.classList.remove('dark');
    }
    r.setAttribute('data-theme', resolved);

    if (pref) {
      if (typeof pref.radius === 'number' && pref.radius >= 0 && pref.radius <= 2) {
        var rad = pref.radius;
        r.style.setProperty('--radius', rad + 'rem');
        r.style.setProperty('--radius-xs', 'min(' + rad + 'rem, 0.375rem)');
        r.style.setProperty('--radius-sm', 'min(' + rad + 'rem, 0.5rem)');
        r.style.setProperty('--radius-md', 'min(' + rad + 'rem, 0.75rem)');
        r.style.setProperty('--radius-lg', rad + 'rem');
      }
      var typoScales = { 'default': 1, 'comfortable': 1.06, 'compact': 0.94 };
      var ts = typoScales[pref.typography];
      if (ts) r.style.setProperty('--aetheris-font-scale', '' + ts);
      if (typeof pref.density === 'number') r.style.setProperty('--aetheris-density', '' + pref.density);
    }

    // Only trust cached preloader colors when the theme was explicitly light/dark.
    var preloaderBg = trustPreloaderCache ? localStorage.getItem('darandare:preloader-bg') : null;
    if (!preloaderBg) {
      preloaderBg = resolved === 'dark' ? '0 0% 8%' : '0 0% 96%';
    }
    r.style.setProperty('--preloader-bg', preloaderBg);

    var preloaderPrimary = trustPreloaderCache ? localStorage.getItem('darandare:preloader-primary') : null;
    if (preloaderPrimary) {
      r.style.setProperty('--primary', preloaderPrimary);
    } else {
      r.style.setProperty('--primary', resolved === 'dark' ? DEFAULT_PRIMARY_DARK : DEFAULT_PRIMARY_LIGHT);
    }
    var preloaderDestructive = trustPreloaderCache ? localStorage.getItem('darandare:preloader-destructive') : null;
    var preloaderDestructiveFg = trustPreloaderCache ? localStorage.getItem('darandare:preloader-destructive-foreground') : null;
    if (preloaderDestructive) r.style.setProperty('--destructive', preloaderDestructive);
    else r.style.setProperty('--destructive', resolved === 'dark' ? DEFAULT_DESTRUCTIVE_DARK : DEFAULT_DESTRUCTIVE_LIGHT);
    if (preloaderDestructiveFg) r.style.setProperty('--destructive-foreground', preloaderDestructiveFg);
    else r.style.setProperty('--destructive-foreground', DEFAULT_DESTRUCTIVE_FG);

    var preloaderColor = trustPreloaderCache ? localStorage.getItem('darandare:preloader-color') : null;
    if (!preloaderColor) {
      preloaderColor = resolved === 'dark' ? '0 0% 98%' : '0 0% 10%';
    }
    r.style.setProperty('--preloader-color', preloaderColor);

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      var bgHsl = preloaderBg;
      var hp = bgHsl.trim().split(/\\s+/);
      if (hp.length === 3) {
        var hh = parseFloat(hp[0]), ss = parseFloat(hp[1]) / 100, ll = parseFloat(hp[2]) / 100;
        var cc = (1 - Math.abs(2 * ll - 1)) * ss, xx = cc * (1 - Math.abs(((hh / 60) % 2) - 1)), mm = ll - cc / 2;
        var rr = 0, gg = 0, bb = 0;
        if (hh < 60) { rr = cc; gg = xx; } else if (hh < 120) { rr = xx; gg = cc; } else if (hh < 180) { gg = cc; bb = xx; } else if (hh < 240) { gg = xx; bb = cc; } else if (hh < 300) { rr = xx; bb = cc; } else { rr = cc; bb = xx; }
        var toH = function (v) { var c = Math.max(0, Math.min(255, Math.round((v + mm) * 255))); return (c < 16 ? '0' : '') + c.toString(16); };
        meta.setAttribute('content', '#' + toH(rr) + toH(gg) + toH(bb));
      } else {
        meta.setAttribute('content', resolved === 'dark' ? '#141414' : '#f5f5f5');
      }
    }
  } catch (_) { }
})();`

/** Preloader styles for hydration. Must match scripts/preloader-snippet.js (post-build inject).
 * body background here avoids white flash when preloader fades: app CSS (index.css) loads with JS,
 * so without this, body stays browser-default white until the bundle applies. */
export const PRELOADER_STYLES = `html:has(#app-preloader:not([data-hidden])){overflow:hidden}html.preloader-active{overflow:hidden}body{background:hsl(var(--preloader-bg, 0 0% 93%))!important}#app-preloader,#app-preloader *{box-sizing:border-box!important;margin:0!important;padding:0!important}#app-preloader{position:fixed!important;inset:0!important;z-index:99999!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:0!important;background:hsl(var(--preloader-bg, 0 0% 93%))!important;transition:opacity .35s ease-out,visibility .35s ease-out!important;contain:layout style paint!important}#app-preloader[data-hidden]{opacity:0!important;visibility:hidden!important;pointer-events:none!important}#app-preloader .preloader-brand{display:flex!important;flex-direction:column!important;align-items:center!important;gap:.75rem!important;margin-bottom:1.5rem!important}#app-preloader .preloader-logo{width:100px!important;height:100px!important;max-width:100px!important;min-width:100px!important;min-height:100px!important;flex-shrink:0!important;display:block!important;margin:0!important;background-color:hsl(var(--preloader-color))!important;-webkit-mask-image:url(/darandare_logo.svg);mask-image:url(/darandare_logo.svg);-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center;animation:preloader-enter .5s ease-out forwards!important}#app-preloader .preloader-text,#app-preloader .preloader-spinner{display:none!important}@keyframes preloader-enter{0%{opacity:0;transform:scale(.9)}100%{opacity:1;transform:scale(1)}}`
