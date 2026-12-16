'use client';
import { GoogleAnalytics, sendGAEvent } from '@next/third-parties/google';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { analyticsParameters, commerceParameters, isCommerceEvent, sendPurchaseOnce, type CommerceEvent } from '@/lib/analytics';
const key = 'buildzn-analytics-consent';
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
export function track(event: string, parameters: Record<string, string> = {}) {
  if (typeof window !== 'undefined' && !isCommerceEvent(event) && !window.location.pathname.startsWith('/ops') && getConsent() === 'accepted')
    sendGAEvent('event', event, analyticsParameters(window.location.pathname, parameters));
}

const pendingCommerce: Array<() => void> = [];
export function trackCommerce(event: CommerceEvent, slug: string, transactionId?: string) {
  if (typeof window === 'undefined' || getConsent() !== 'accepted') return;
  const pathname = window.location.pathname;
  const payload = commerceParameters(pathname, event, slug, transactionId);
  if (!payload) return;
  const emit = () => {
    if (getConsent() !== 'accepted' || window.location.pathname !== pathname) return;
    const send = () => sendGAEvent('event', event, payload);
    if ('transaction_id' in payload) sendPurchaseOnce(payload.transaction_id, send);
    else send();
  };
  // A returning customer can receive payment confirmation before GA initializes.
  if (window.dataLayer) emit();
  else pendingCommerce.push(emit);
}

export default function Analytics() {
  const consent = useSyncExternalStore(subscribe, getConsent, () => 'server');
  const pathname = usePathname();
  const lastView = useRef('');
  useEffect(() => {
    if (consent !== 'accepted' || pathname.startsWith('/ops')) {
      if (consent !== 'server') pendingCommerce.length = 0;
      return;
    }
    if (window.dataLayer) pendingCommerce.splice(0).forEach(emit => emit());
    if (lastView.current === pathname) return;
    lastView.current = pathname;
    if (pathname.startsWith('/services/')) track('service_viewed');
    if (pathname.startsWith('/work/')) track('demonstration_viewed');
    if (pathname === '/pricing') track('pricing_view');
    if (pathname.startsWith('/products/')) {
      track('product_view');
      trackCommerce('view_item', pathname.slice('/products/'.length));
    }
    if (pathname === '/security') track('security_view');
  }, [consent, pathname]);
  function choose(value: string) {
    memoryChoice = value;
    try { localStorage.setItem(key, value); } catch { /* Choice still applies for this visit. */ }
    window.dispatchEvent(new Event('buildzn-consent-changed'));
    if (value === 'declined' && document.querySelector('script[src*="googletagmanager"]')) window.location.reload();
  }
  if(pathname.startsWith('/ops')) return null;
  return <>
    {consent === 'accepted' && <GoogleAnalytics gaId="G-FB9PXBHDW9" />}
    {consent === 'pending' && <aside className="consent-banner" aria-label="Analytics preference">
      <p>Allow optional analytics to help improve BuildZn? <a href="/privacy">Privacy policy</a></p>
      <div><button type="button" className="button button-small button-secondary" onClick={() => choose('declined')}>No thanks</button><button type="button" className="button button-small" onClick={() => choose('accepted')}>Allow analytics</button></div>
    </aside>}
  </>;
}
export function PrivacySettings() {
  return <button type="button" className="text-link" onClick={() => {
    memoryChoice = 'pending';
    try { localStorage.removeItem(key); } catch { /* Preferences still open for this visit. */ }
    window.dispatchEvent(new Event('buildzn-consent-changed'));
    if (document.querySelector('script[src*="googletagmanager"]')) window.location.reload();
  }}>Analytics settings</button>;
}
