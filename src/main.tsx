import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { getCurrentUiLang } from './lib/prefs.ts';
import {
  isStaticStoryCoverRewriteNeeded,
  LIVE_API_ORIGIN,
  resolveStaticApiFallback,
  rewriteStaticStoryCoverUrl,
  shouldBypassBackendOnStaticHost,
  shouldForwardLiveOnlyApi,
  shouldTryLiveBackendFirst,
} from './lib/staticApiFallback.ts';

const RAW_BASE_URL = import.meta.env.BASE_URL || './';
const BASE_PREFIX = RAW_BASE_URL === '/' ? '' : RAW_BASE_URL.replace(/\/$/, '');
const STATIC_ROOT_RE =
  /^\/(src\/assets|assets|ui-i18n|grammar|pronunciation|images|models|draco|static-api|data|app-logo|pwa-|icon\.svg|favicon\.ico|apple-touch-icon\.png|sentence-attributions\.txt)/;
const STORY_COVER_API_RE = /^\/api\/story-cover\//i;

function resolveStaticUrl(raw: string): string {
  if (!raw || raw.startsWith('./') || raw.startsWith('../')) return raw;
  if (STORY_COVER_API_RE.test(raw) && isStaticStoryCoverRewriteNeeded()) {
    return rewriteStaticStoryCoverUrl(raw);
  }
  if (!BASE_PREFIX || raw.startsWith(`${BASE_PREFIX}/`)) return raw;
  if (STATIC_ROOT_RE.test(raw)) {
    return `${BASE_PREFIX}${raw}`;
  }
  return raw;
}

if (typeof window !== 'undefined' && BASE_PREFIX) {
  try {
    const nativeSetAttribute = Element.prototype.setAttribute;
    if (typeof nativeSetAttribute === 'function') {
      Element.prototype.setAttribute = function (name: string, value: string) {
        if (
          (name === 'src' || name === 'href') &&
          typeof value === 'string' &&
          (STATIC_ROOT_RE.test(value) || STORY_COVER_API_RE.test(value))
        ) {
          return nativeSetAttribute.call(this, name, resolveStaticUrl(value));
        }
        return nativeSetAttribute.call(this, name, value);
      };
    }
  } catch {
    // ignore if environment restricts prototype patching
  }

  try {
    const nativeSetAttributeNS = Element.prototype.setAttributeNS;
    if (typeof nativeSetAttributeNS === 'function') {
      Element.prototype.setAttributeNS = function (ns: string | null, name: string, value: string) {
        if (
          (name === 'href' || name === 'xlink:href' || name === 'src') &&
          typeof value === 'string' &&
          STATIC_ROOT_RE.test(value)
        ) {
          return nativeSetAttributeNS.call(this, ns, name, resolveStaticUrl(value));
        }
        return nativeSetAttributeNS.call(this, ns, name, value);
      };
    }
  } catch {
    // ignore if environment restricts prototype patching
  }

  try {
    const imgSrcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    if (imgSrcDesc?.set && imgSrcDesc.configurable) {
      Object.defineProperty(HTMLImageElement.prototype, 'src', {
        ...imgSrcDesc,
        set(val: string) {
          imgSrcDesc.set!.call(this, typeof val === 'string' ? resolveStaticUrl(val) : val);
        },
      });
    }
  } catch {
    // ignore if environment restricts prototype patching
  }
}

if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
  const nativeFetch = window.fetch.bind(window);
  const wrappedFetch: typeof window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    try {
      const rawUrl =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      const isRootRelative = rawUrl.startsWith('/') && !rawUrl.startsWith('//');
      if (isRootRelative && BASE_PREFIX && STATIC_ROOT_RE.test(rawUrl)) {
        const nextStatic = `${BASE_PREFIX}${rawUrl}`;
        if (input instanceof Request) {
          return nativeFetch(new Request(nextStatic, input), init);
        }
        return nativeFetch(nextStatic, init);
      }

      const parsed = new URL(rawUrl, window.location.href);

      if (parsed.origin === window.location.origin && parsed.pathname.startsWith('/api/')) {
        const uiLang = getCurrentUiLang();
        const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
        const isReadOnly = method === 'GET' || method === 'HEAD';

        const headers = new Headers(
          init?.headers || (input instanceof Request ? input.headers : undefined),
        );
        if (!headers.has('X-UI-Lang')) {
          headers.set('X-UI-Lang', uiLang);
        }

        if (shouldForwardLiveOnlyApi(parsed.pathname, method)) {
          const liveUrl = `${LIVE_API_ORIGIN}${parsed.pathname}${parsed.search}`;
          if (input instanceof Request) {
            return nativeFetch(new Request(liveUrl, input), { ...init, headers });
          }
          return nativeFetch(liveUrl, { ...init, headers });
        }

        if (isReadOnly && shouldTryLiveBackendFirst(parsed.pathname, method)) {
          if (!parsed.searchParams.has('uiLang')) {
            parsed.searchParams.set('uiLang', uiLang);
          }
          const liveUrl = `${LIVE_API_ORIGIN}${parsed.pathname}${parsed.search}`;
          return (async () => {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 18000);
            try {
              const res = await nativeFetch(liveUrl, {
                ...init,
                headers,
                signal: init?.signal ?? controller.signal,
              });
              const ct = (res.headers.get('content-type') || '').toLowerCase();
              if (res.ok && ct.includes('application/json')) {
                return res;
              }
            } catch {
              // fall through to clean local snapshot fallback
            } finally {
              clearTimeout(timer);
            }
            const fallback = await resolveStaticApiFallback(nativeFetch, parsed);
            if (fallback) return fallback;
            return new Response(JSON.stringify({ error: 'غير متوفر حالياً' }), {
              status: 503,
              headers: { 'Content-Type': 'application/json; charset=utf-8' },
            });
          })();
        }

        if (isReadOnly && shouldBypassBackendOnStaticHost(parsed.pathname, method)) {
          return (async () => {
            const fallback = await resolveStaticApiFallback(nativeFetch, parsed);
            if (fallback) return fallback;
            return new Response(JSON.stringify({ error: 'غير متوفر حالياً' }), {
              status: 404,
              headers: { 'Content-Type': 'application/json; charset=utf-8' },
            });
          })();
        }

        if (
          isReadOnly &&
          !parsed.pathname.startsWith('/api/ui-translate') &&
          !parsed.searchParams.has('uiLang')
        ) {
          parsed.searchParams.set('uiLang', uiLang);
        }
        const nextUrl =
          rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
            ? parsed.toString()
            : `${parsed.pathname}${parsed.search}${parsed.hash}`;

        const reqPromise =
          input instanceof Request
            ? nativeFetch(new Request(nextUrl, input), { ...init, headers })
            : nativeFetch(nextUrl, { ...init, headers });

        if (!isReadOnly) return reqPromise;

        return reqPromise
          .then(async (res) => {
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            const isMissingBackend =
              res.status === 404 ||
              res.status === 405 ||
              res.status === 502 ||
              res.status === 503 ||
              (res.ok && ct.includes('text/html') && !parsed.pathname.includes('activity-booklet'));
            if (!isMissingBackend) return res;
            const fallback = await resolveStaticApiFallback(nativeFetch, parsed);
            return fallback ?? res;
          })
          .catch(async (err) => {
            const fallback = await resolveStaticApiFallback(nativeFetch, parsed);
            if (fallback) return fallback;
            throw err;
          });
      }
    } catch {
      // fall back to native fetch
    }
    return nativeFetch(input, init);
  };

  try {
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (desc && !desc.configurable) {
      if (desc.writable) {
        window.fetch = wrappedFetch;
      }
    } else {
      Object.defineProperty(window, 'fetch', {
        value: wrappedFetch,
        writable: true,
        configurable: true,
        enumerable: desc?.enumerable ?? true,
      });
    }
  } catch {
    // Ignore if environment forbids overriding window.fetch
  }
}

// Disable pinch-zoom, double-tap zoom, and browser ctrl/cmd zoom for native app feel
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const preventEvent = (ev: Event) => {
    if (ev.cancelable) ev.preventDefault();
  };
  document.addEventListener('gesturestart', preventEvent, { passive: false });
  document.addEventListener('gesturechange', preventEvent, { passive: false });
  document.addEventListener('gestureend', preventEvent, { passive: false });
  document.addEventListener(
    'touchmove',
    (ev: TouchEvent) => {
      if (ev.touches.length > 1 && ev.cancelable) {
        ev.preventDefault();
      }
    },
    { passive: false },
  );
  let lastTouchEndAt = 0;
  document.addEventListener(
    'touchend',
    (ev: TouchEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select, [contenteditable="true"]')) {
        return;
      }
      const now = Date.now();
      if (now - lastTouchEndAt <= 300 && ev.cancelable) {
        ev.preventDefault();
      }
      lastTouchEndAt = now;
    },
    { passive: false },
  );
  window.addEventListener(
    'wheel',
    (ev: WheelEvent) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.cancelable) {
        ev.preventDefault();
      }
    },
    { passive: false },
  );
  window.addEventListener('keydown', (ev: KeyboardEvent) => {
    if (
      (ev.ctrlKey || ev.metaKey) &&
      (ev.key === '+' || ev.key === '-' || ev.key === '=' || ev.key === '0')
    ) {
      ev.preventDefault();
    }
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (ev) => {
    ev.preventDefault();
    try {
      const now = Date.now();
      const key = 'nearfa-chunk-reload-ts';
      const last = Number(sessionStorage.getItem(key) || '0');
      if (!Number.isFinite(last) || now - last >= 15_000) {
        sessionStorage.setItem(key, String(now));
        if (typeof window.caches !== 'undefined') {
          void window.caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => window.caches.delete(k))))
            .finally(() => window.location.reload());
          return;
        }
        window.location.reload();
      }
    } catch {
      // ignore storage/reload errors
    }
  });
}

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(<App />);
  } catch (err) {
    console.error('Startup render failed:', err);
    rootEl.textContent = 'تعذّر تشغيل التطبيق مؤقتاً. يرجى إعادة تحميل الصفحة.';
  }
}
