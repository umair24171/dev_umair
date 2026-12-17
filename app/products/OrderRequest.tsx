'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { track } from '@/app/components/Analytics';
import { site } from '@/lib/site';
import styles from './OrderRequest.module.css';

type OrderProps = { slug: string; name: string; price: number };

export default function OrderRequest({ slug, name, price }: OrderProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<'saved' | 'unconfirmed' | null>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const amount = price.toLocaleString('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
  });
  const request = `I'd like to order ${name} for ${amount} USD, paid once for internal use by one business. Please email me the payment instructions.`;
  const emailLink = `mailto:${site.email}?subject=${encodeURIComponent('Order request for ' + name)}&body=${encodeURIComponent(request)}`;

  useEffect(() => {
    if (receipt) confirmation.current?.focus();
  }, [receipt]);

  function onStart() {
    if (started.current) return;
    started.current = true;
    track('product_request_start');
  }

  function emailIntent() {
    track('product_email_click');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const note = String(data.get('note') || '').trim();
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'), email: data.get('email'), _gotcha: data.get('_gotcha'),
          message: note ? `${request}\n\n${note}` : request,
          projectType: 'Something else', source: 'direct', sourceDetail: `Product order: ${slug}`,
        }),
      });
      const result = await response.json();
      if (!response.ok || result.accepted !== true) {
        setError(response.status === 429
          ? 'Too many requests. Please try again later or order by email.'
          : response.status === 400
            ? 'Check your name and email, and remove any credentials from the note.'
            : 'We couldn’t confirm your request. Please try again or order by email.');
        return;
      }
      setReceipt(result.ownerNotification === 'accepted' ? 'saved' : 'unconfirmed');
    } catch {
      setError('We couldn’t confirm your request. Please check your connection or order by email.');
      return;
    } finally {
      setPending(false);
    }
    track('product_request_submit');
  }

  return <section className={styles.panel} id="order" aria-labelledby="order-heading">
    <div className={styles.intro}>
      <p className="kicker">{name}</p>
      <h2 id="order-heading">Request a <em>license.</em></h2>
      <p className={styles.price}><strong>{amount} USD</strong> · One-time payment</p>
      <p className={styles.details}>One license covers internal use at one business. I’ll email payment instructions, then send the ZIP by email after payment. This form won’t charge you.</p>
      <a href={emailLink} onClick={emailIntent}>Order by email</a>
      <p className={styles.privacy}>If your email app doesn’t open, send the product name to <span style={{ overflowWrap: 'anywhere' }}>{site.email}</span>.</p>
    </div>
    {receipt ? <div ref={confirmation} className={styles.receipt} tabIndex={-1} role="status">
      <h3>Request saved.</h3>
      <p>I’ll review your request for {name} and reply by email. No payment has been taken.</p>
      {receipt === 'unconfirmed' && <p>The email alert to BuildZn wasn’t confirmed. You can also reach me at <a href={emailLink} onClick={emailIntent}>{site.email}</a>.</p>}
    </div> : <form className={styles.form} method="post" onSubmit={submit} onFocus={onStart} aria-busy={pending}>
      <div className={styles.pair}>
        <label>Name<input name="name" autoComplete="name" required maxLength={120} pattern=".*\S.*" readOnly={pending}/></label>
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} readOnly={pending}/></label>
      </div>
      <label>Note <span>(optional)</span>
        <textarea name="note" rows={3} maxLength={2000} readOnly={pending} placeholder="Any questions before you order?"/>
      </label>
      <div aria-hidden="true" className={styles.trap}>
        <label>Leave this field empty<input name="_gotcha" tabIndex={-1} autoComplete="off"/></label>
      </div>
      {error && <p className={styles.error} role="alert">{error} <a href={emailLink} onClick={emailIntent}>{site.email}</a></p>}
      <button className="btn" type="submit" disabled={pending}>{pending ? 'Sending request…' : 'Send order request'}</button>
      <p className={styles.privacy}>Leave out payment details and private records. <Link href="/privacy">Privacy policy</Link></p>
    </form>}
  </section>;
}
