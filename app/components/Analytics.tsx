'use client';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import {
  analyticsParameters, analyticsService, commerceParameters, pageFields, sendPurchaseOnce,
  storeTransition, type CommerceEvent,
} from '@/lib/analytics';
import { site } from '@/lib/site';

const key = 'buildzn-analytics-consent';
const measurementId = 'G-FB9PXBHDW9';
const actions = new Set([
  'primary_cta_clicked', 'service_viewed', 'demonstration_viewed', 'pricing_view', 'security_view',
  'demo_run', 'demo_complete', 'form_start', 'form_submit', 'whatsapp_click', 'booking_click',
  'article_view', 'tool_view', 'tool_run', 'tool_export', 'product_view', 'product_sample_filter',
  'product_sample_download', 'product_request_start', 'product_request_submit', 'product_email_click',
]);

// A local design preview starts with analytics off and stores no preference.
let memoryChoice = process.env.NEXT_PUBLIC_STUDIO_LOCAL_DEMO === '1' ? 'declined' : 'pending';
function getConsent() {
  try { const value = localStorage.getItem(key); return value === 'accepted' || value === 'declined' ? value : memoryChoice; } catch { return memoryChoice; }
}
function subscribe(callback: () => void) {
  window.addEventListener('buildzn-consent-changed', callback);
  window.addEventListener('storage', callback);
  return () => { window.removeEventListener('buildzn-consent-changed', callback); window.removeEventListener('storage', callback); };
}

let activePage = '';
const pendingCommerce: Array<() => void> = [];
function allowed() {
  return typeof window !== 'undefined' && activePage === window.location.pathname && getConsent() === 'accepted';
}

// The Google tag consumes arguments objects. Queue privacy settings before
// loading it. Local/preview builds exercise this queue without reporting visits.
function gtag(...command: unknown[]): void;
function gtag() {
  const browser = window as Window & { dataLayer?: unknown[] };
  browser.dataLayer ??= [];
  // eslint-disable-next-line prefer-rest-params -- gtag.js requires an arguments object instead of an array.
  browser.dataLayer.push(arguments);
}
function startTag(fields: NonNullable<ReturnType<typeof pageFields>>) {
  gtag('js', new Date());
  gtag('set', fields);
  gtag('config', measurementId, {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
  });
  if (window.location.origin !== site.url) return;
  const script = document.createElement('script');
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  document.head.append(script);
}
function pauseTag() {
  activePage = '';
  Reflect.set(window, 'ga-disable-' + measurementId, true);
}
export function track(event: string, parameters: Record<string, string> = {}) {
  if (allowed() && actions.has(event)) gtag('event', event, analyticsParameters(activePage, parameters));
}

export function trackCommerce(event: CommerceEvent, slug: string, transactionId?: string) {
  if (typeof window === 'undefined' || getConsent() !== 'accepted') return;
  const pathname = window.location.pathname;
  const payload = commerceParameters(pathname, event, slug, transactionId);
  if (!payload) return;
  const emit = () => {
    if (!allowed() || activePage !== pathname) return;
    const send = () => gtag('event', event, payload);
    if ('transaction_id' in payload) sendPurchaseOnce(payload.transaction_id, send);
    else send();
  };
  // A returning customer can receive payment confirmation before GA initializes.
  if (activePage === pathname) emit();
  else pendingCommerce.push(emit);
}

// The blog index writes searches directly into history. Keep automatic history
// listeners off there and on query-bearing pages except known service choices.
function safeLocation(pathname: string) {
  if (pathname === '/blog') return false;
  const params = new URLSearchParams(window.location.search);
  if (!params.size) return true;
  if (pathname !== '/contact') return false;
  return Array.from(params).every(([key, value]) =>
    (key === 'service' && analyticsService(value) === value && value !== 'unspecified') ||
    (key === 'offer' && value === 'meta-lead-audit'));
}

export default function Analytics({ publicPaths }: { publicPaths: string[] }) {
  const consent = useSyncExternalStore(subscribe, getConsent, () => 'server');
  const pathname = usePathname();
  const lastView = useRef('');
  useEffect(() => {
    if (consent === 'server') return;
    const fields = pageFields(pathname, publicPaths, lastView.current || document.referrer);
    if (consent !== 'accepted' || !fields || !safeLocation(pathname)) {
      pendingCommerce.length = 0;
      pauseTag();
      return;
    }
    activePage = pathname;
    Reflect.set(window, 'ga-disable-' + measurementId, false);
    if (!lastView.current) startTag(fields);
    else gtag('set', fields);
    pendingCommerce.splice(0).forEach(emit => emit());

    if (lastView.current !== fields.page_location) {
      lastView.current = fields.page_location;
      gtag('event', 'page_view', fields);
      if (pathname.startsWith('/blog/')) track('article_view');
      if (pathname.startsWith('/tools/')) track('tool_view');
      if (pathname.startsWith('/services/')) track('service_viewed');
      if (pathname.startsWith('/work/')) track('demonstration_viewed');
      if (pathname === '/pricing') track('pricing_view');
      if (pathname.startsWith('/products/')) {
        track('product_view');
        trackCommerce('view_item', pathname.slice('/products/'.length));
      }
      if (pathname === '/security') track('security_view');
    }
    function follow(event: MouseEvent) {
      if (!allowed() || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('main a[href]');
      if (!link || link.origin !== window.location.origin) return;
      const action = storeTransition(pathname, link.pathname, link.hash, publicPaths);
      if (action) gtag('event', action, { page: pathname, destination: link.pathname });
    }
    document.addEventListener('click', follow, true);
    return () => {
      document.removeEventListener('click', follow, true);
      pauseTag();
    };
  }, [consent, pathname, publicPaths]);
  function choose(value: string) {
    memoryChoice = value;
    try { localStorage.setItem(key, value); } catch { /* Choice still applies for this visit. */ }
    window.dispatchEvent(new Event('buildzn-consent-changed'));
    if (value === 'declined' && document.querySelector('script[src*="googletagmanager"]')) window.location.reload();
  }
  if(pathname.startsWith('/ops')) return null;
  return <>
    {consent === 'pending' && <aside className="consent-banner" aria-label="Analytics preference">
      <p>Allow optional analytics to help improve BuildZn? <a href="/privacy">Privacy policy</a></p>
      <div><button type="button" className="button button-small button-secondary" onClick={() => choose('declined')}>No thanks</button><button type="button" className="button button-small" onClick={() => choose('accepted')}>Allow analytics</button></div>
    </aside>}
  </>;
}
export function PrivacySettings() {
  return <button type="button" className="text-link" onClick={() => {
    memoryChoice = 'pending';
    pauseTag();
    try { localStorage.removeItem(key); } catch { /* Preferences still open for this visit. */ }
    window.dispatchEvent(new Event('buildzn-consent-changed'));
    if (document.querySelector('script[src*="googletagmanager"]')) window.location.reload();
  }}>Analytics settings</button>;
}
