import { useEffect, useRef } from "react";

const TURNSTILE_SITE_KEY = '0x4AAAAAAF1rD3_kl_i-tVxx';

type TurnstileAPI = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
  reset: (id: string) => void;
};

declare global {
  interface Window { turnstile?: TurnstileAPI; }
}

export function SecurityTurnstile({ onToken, resetKey, action, size }: {
  onToken: (token: string | null) => void;
  resetKey: number;
  action?: string;
  size?: "normal" | "compact";
}) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const callback = useRef(onToken);
  callback.current = onToken;

  useEffect(() => {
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
  }, [action, size]);

  useEffect(() => {
    if (resetKey > 0 && widgetId.current && window.turnstile) {
      window.turnstile.reset(widgetId.current);
      callback.current(null);
    }
  }, [resetKey]);
  return <div ref={container} aria-label="Security verification" />;
}
