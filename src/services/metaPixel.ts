const META_PIXEL_ID = '1071951739171747';
const MAX_START_DELAY_MS = 750;

type MetaPixelFunction = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  loaded: boolean;
  version: string;
  push: MetaPixelFunction;
};

declare global {
  interface Window {
    fbq?: MetaPixelFunction;
    _fbq?: MetaPixelFunction;
  }
}

let initialized = false;
let startPendingPixel: (() => void) | undefined;

function schedulePixelStart(start: () => void): void {
  if (typeof window.requestAnimationFrame !== 'function' ||
      typeof window.addEventListener !== 'function' ||
      typeof document.addEventListener !== 'function') {
    start();
    return;
  }

  const params = new URLSearchParams(window.location.search);

  const clickIds = new Set([
    'gclid', 'dclid', 'gbraid', 'wbraid',
    'fbclid', 'msclkid', 'ttclid', 'twclid', 'li_fat_id'
  ]);

  let campaign = false;

  params.forEach((_value, key) => {
    const normalized = key.toLowerCase();

    if (normalized.startsWith('utm_') || clickIds.has(normalized)) {
      campaign = true;
    }
  });

  let externalReferrer = false;

  if (document.referrer) {
    try {
      externalReferrer =
        new URL(document.referrer).origin !== window.location.origin;
    } catch {
      externalReferrer = true;
    }
  }

  if (campaign || externalReferrer || document.visibilityState === 'hidden') {
    start();
    return;
  }

  const events = [
    'pointerdown', 'touchstart', 'keydown',
    'click', 'popstate', 'pagehide'
  ] as const;

  let started = false;
  let deadline: number | undefined;

  const run = () => {
    if (started) return;

    started = true;
    startPendingPixel = undefined;

    if (deadline !== undefined) window.clearTimeout(deadline);

    for (const event of events) {
      window.removeEventListener(event, run, true);
    }

    document.removeEventListener('visibilitychange', onVisibility);

    try {
      start();
    } catch {
      // Provider failures must not interrupt navigation or inquiries.
    }
  };

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') run();
  };

  startPendingPixel = run;

  for (const event of events) {
    window.addEventListener(event, run, true);
  }

  document.addEventListener('visibilitychange', onVisibility);

  deadline = window.setTimeout(run, MAX_START_DELAY_MS);

  window.requestAnimationFrame(() => {
    if (started) return;

    window.requestAnimationFrame(() => {
      if (started) return;

      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(run, { timeout: 150 });
      } else {
        run();
      }
    });
  });
}

export function initializeMetaPixel(): void {
  if (typeof window === 'undefined' || initialized) return;

  let insertScript: (() => void) | undefined;

  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) {
        fbq.callMethod(...args);
      } else {
        fbq.queue.push(args);
      }
    } as MetaPixelFunction;

    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];

    window.fbq = fbq;
    window._fbq = fbq;

    insertScript = () => {
      const script = document.createElement('script');

      script.async = true;
      script.id = 'epbl-meta-pixel-script';
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';

      const firstScript = document.getElementsByTagName('script')[0];

      if (firstScript?.parentNode) {
        firstScript.parentNode.insertBefore(script, firstScript);
      } else {
        document.head.appendChild(script);
      }
    };
  }

  window.fbq?.('init', META_PIXEL_ID);
  initialized = true;

  if (insertScript) schedulePixelStart(insertScript);
}

function trackMeta(event: 'PageView' | 'Lead'): void {
  if (typeof window === 'undefined') return;

  try {
    const wasInitialized = initialized;

    initializeMetaPixel();
    window.fbq?.('track', event);

    if (event === 'Lead' || wasInitialized) {
      startPendingPixel?.();
    }
  } catch {
    // Tracking must not interrupt navigation or inquiries.
  }
}

export function trackMetaPageView(): void {
  trackMeta('PageView');
}

export function trackMetaLead(): void {
  trackMeta('Lead');
}
