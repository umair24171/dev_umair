'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { trackCommerce } from '@/app/components/Analytics';
import { site } from '@/lib/site';
import styles from './OrderRequest.module.css';

type Props = { slug: string; name: string; price: number; mode: 'live' | 'sandbox' };
type State = 'checking' | 'ready' | 'opening' | 'open' | 'pending' | 'delayed' | 'paid' | 'blocked' | 'unavailable' | 'error';
type Result = {
  state: 'open' | 'none' | 'pending' | 'paid' | 'blocked' | 'canceled';
  receipt?: string;
  transactionId?: string;
  token?: string;
  mode?: Props['mode'];
};

function request(slug: string, action: string) {
  return fetch('/api/store/' + slug, {
    method: 'POST', headers: { 'X-BuildZn-Store': action }, cache: 'no-store', signal: AbortSignal.timeout(18000),
  });
}

async function check(slug: string, action = 'status'): Promise<Result> {
  const response = await request(slug, action);
  if (!response.ok) throw new Error('Check unavailable');
  return response.json();
}

export default function Checkout({ slug, name, price, mode }: Props) {
  const [state, setState] = useState<State>('checking');
  const [saving, setSaving] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const generation = useRef(0);
  const confirm = useCallback(async (afterPayment: boolean) => {
    const run = ++generation.current;
    setState(afterPayment ? 'pending' : 'checking');
    for (let attempt = 0; attempt < 8; attempt++) {
      if (attempt) await new Promise(resolve => setTimeout(resolve, Math.min(4000, 750 * attempt)));
      if (run !== generation.current) return;
      try {
        const result = await check(slug);
        if (run !== generation.current) return;
        if (result.state === 'paid') {
          setState('paid');
          if (mode === 'live') trackCommerce('purchase', slug, result.receipt);
          return;
        }
        if (result.state === 'blocked') return setState('blocked');
        if (result.state !== 'pending' && !afterPayment) return setState('ready');
        afterPayment = true;
        setState('pending');
      } catch {
        if (run !== generation.current) return;
        if (!afterPayment) return setState('unavailable');
        if (attempt >= 2) break;
      }
    }
    if (run === generation.current) setState('delayed');
  }, [mode, slug]);

  useEffect(() => {
    const cancelPending = () => { generation.current++; };
    const handleReturn = () => { void confirm(false); };
    handleReturn();
    window.addEventListener('pageshow', handleReturn);
    return () => {
      cancelPending();
      window.removeEventListener('pageshow', handleReturn);
    };
  }, [confirm]);

  async function start() {
    const run = ++generation.current;
    setState('opening');
    try {
      const order = await check(slug, 'start');
      if (run !== generation.current) return;
      if (order.state !== 'open') return void confirm(true);
      if (!order.transactionId || !order.token || order.mode !== mode) throw new Error('Invalid order');
      // Do not accept money if this browser cannot retain its order cookie.
      const saved = await check(slug);
      if (run !== generation.current) return;
      if (saved.state !== 'open' || saved.transactionId !== order.transactionId) return setState('unavailable');
      const { initializePaddle } = await import('@paddle/paddle-js');
      let completed = false;
      const paddle = await initializePaddle({
        environment: mode === 'sandbox' ? 'sandbox' : 'production', token: order.token,
        eventCallback(event) {
          if (run !== generation.current || completed) return;
          if (event.name === 'checkout.completed') {
            completed = true;
            void confirm(true);
            paddle?.Checkout.close();
            panel.current?.focus();
          } else if (event.name === 'checkout.closed') {
            void confirm(false);
          } else if (event.name === 'checkout.error' || event.name === 'checkout.failed') {
            setState('unavailable');
          }
        },
      });
      if (run !== generation.current) return;
      if (!paddle?.Initialized) throw new Error('Checkout unavailable');
      setState('open');
      paddle.Checkout.open({ transactionId: order.transactionId,
        settings: { displayMode: 'overlay', theme: 'light', showAddDiscounts: false } });
      if (mode === 'live') trackCommerce('begin_checkout', slug);
    } catch {
      if (run === generation.current) setState('unavailable');
    }
  }

  async function download() {
    setSaving(true);
    try {
      const response = await request(slug, 'download');
      if (!response.ok) return setState(response.status === 403 ? 'blocked' : 'error');
      const filename = response.headers.get('content-disposition')?.match(/filename="([A-Za-z0-9.-]+)"/)?.[1];
      if (!filename || !filename.endsWith(mode === 'live' ? '.zip' : '.txt')) throw new Error('Missing file');
      const blob = await response.blob();
      if (!blob.size) throw new Error('Empty download');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    } catch {
      setState('error');
    } finally {
      setSaving(false);
    }
  }

  const paid = state === 'paid' || state === 'error';
  const recheck = ['unavailable', 'delayed', 'blocked'].includes(state);
  const messages: Record<State, string> = {
    checking: 'Checking for an existing order…',
    ready: 'Pay through Paddle. Your download will appear here once payment is confirmed. Any applicable tax is shown at checkout.',
    opening: 'Preparing secure checkout…',
    open: 'Complete payment in the Paddle window. If it doesn’t open, refresh this page.',
    pending: 'Confirming payment with Paddle. Please keep this tab open.',
    delayed: 'Payment is still unconfirmed. Check again or contact us with your receipt. Please don’t pay again.',
    paid: 'Payment confirmed. Download your file below and keep a backup. You can return here in this browser for seven days from starting checkout.',
    blocked: 'Download access could not be confirmed. If you paid, contact us with your receipt before trying another purchase.',
    unavailable: 'We couldn’t reach checkout or verify this browser. Allow required cookies and refresh the page. If you paid, check your order before trying again.',
    error: 'We couldn’t save the file. Retry the download or contact us with your receipt. You don’t need to pay again.',
  };
  return <section className={styles.panel} id="order" aria-labelledby="order-heading">
    <div className={styles.intro}>
      <p className="kicker">{name}</p>
      <h2 id="order-heading">{paid ? <>Your <em>download.</em></> : <>Get the <em>tool.</em></>}</h2>
      <p className={styles.price}><strong>${price} USD</strong> · One-time payment</p>
      <p className={styles.details}>One license for internal use at one business. Includes the offline tool, a guide and sample CSV files.</p>
      <a href={'mailto:' + site.email + '?subject=' + encodeURIComponent(name + ' order help')}>Get order help</a>
    </div>
    <noscript><p>JavaScript is required for online checkout. Email BuildZn for help.</p></noscript>
    <div className={styles.form} ref={panel} tabIndex={-1}>
      {mode === 'sandbox' && <strong>Test checkout · No real charges or paid files</strong>}
      <p className={styles.details} role="status">{messages[state]}</p>
      {state === 'ready' && <button className="btn" onClick={start}>Buy {mode === 'sandbox' ? 'test copy' : 'now'} · ${price}</button>}
      {paid && <button className="btn" disabled={saving} onClick={download}>{saving ? 'Preparing download…' : mode === 'sandbox' ? 'Download test file' : 'Download ZIP'}</button>}
      {recheck && <button className="btn" onClick={() => confirm(state === 'delayed')}>Check order again</button>}
      <p className={styles.privacy}><Link href="/product-terms">Terms</Link> · <Link href="/refunds">Refunds</Link> · <Link href="/privacy">Privacy</Link></p>
    </div>
  </section>;
}
