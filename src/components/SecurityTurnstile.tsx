import { useEffect, useRef, useState } from "react";

const TURNSTILE_SITE_KEY = '0x4AAAAAAF1rD3_kl_i-tVxx';

type TurnstileAPI = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
  reset: (id: string) => void;
};

declare global {
  interface Window { turnstile?: TurnstileAPI; }
}

export function SecurityTurnstile({ onToken, resetKey, action, size, deferUntilNearViewport = false }: {
  onToken: (token: string | null) => void;
  resetKey: number;
  action?: string;
  size?: "normal" | "compact";
  deferUntilNearViewport?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const callback = useRef(onToken);
  callback.current = onToken;
  const [activated, setActivated] = useState(!deferUntilNearViewport);

  useEffect(() => {
    if (activated) return;

    const element = container.current;
    const form = element?.closest("form");
    const activate = () => setActivated(true);

    if (!deferUntilNearViewport || !element ||
        typeof IntersectionObserver === "undefined") {
      activate();
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          activate();
        }
      },
      { rootMargin: "400px" }
    );

    observer.observe(form ?? element);

    form?.addEventListener("focusin", activate);
    form?.addEventListener("pointerdown", activate);
    form?.addEventListener("submit", activate, true);

    return () => {
      observer.disconnect();
      form?.removeEventListener("focusin", activate);
      form?.removeEventListener("pointerdown", activate);
      form?.removeEventListener("submit", activate, true);
    };
  }, [activated, deferUntilNearViewport]);

  useEffect(() => {
    if (!activated) return;
    let cancelled = false;
    const renderWidget = () => {
      if (cancelled || !container.current || !window.turnstile || widgetId.current) return;
      widgetId.current = window.turnstile.render(container.current, {
        sitekey: TURNSTILE_SITE_KEY,
        theme: 'auto',
        ...(action ? { action } : {}),
        ...(size ? { size } : {}),
        callback: (token: string) => callback.current(token),
        'expired-callback': () => callback.current(null),
        'error-callback': () => callback.current(null),
      });
    };
    if (!document.querySelector('script[data-epbl-turnstile]')) {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset.epblTurnstile = 'true';
      document.head.appendChild(script);
    }
    const poll = window.setInterval(renderWidget, 150);
    renderWidget();
    return () => {
      cancelled = true;
      window.clearInterval(poll);
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [activated, action, size]);

  useEffect(() => {
    if (resetKey > 0 && widgetId.current && window.turnstile) {
      window.turnstile.reset(widgetId.current);
      callback.current(null);
    }
  }, [resetKey]);
  return (
    <div
      ref={container}
      role="group"
      aria-label="Security verification"
      style={deferUntilNearViewport
        ? { minHeight: size === "compact" ? 140 : 65 }
        : undefined}
    />
  );
}
