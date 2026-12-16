import crypto from 'node:crypto';
import { capture, type State } from './core';
import { transaction } from './store';
import { site } from '../site';
import { queueReceipt } from './inquiry-receipt';
export type InquiryNotification = { status: 'pending' | 'sending' | 'accepted' | 'failed' | 'uncertain' | 'disabled'; attempts: number; createdAt: string; claim?: string; claimedAt?: string; finishedAt?: string; error?: string };

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const mailbox = /^[a-z0-9_+%-]+(?:\.[a-z0-9_+%-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

// Read only server configuration. Neither the visitor nor a request header can select a recipient.
function notificationConfig() {
  if (process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production'
    || process.env.OPS_INQUIRY_NOTIFICATIONS?.trim().toLowerCase() === 'disabled') return null;
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.BUILDZN_INQUIRY_FROM?.trim();
  const to = process.env.BUILDZN_INQUIRY_TO?.trim();
  if (!apiKey || !/^re_[a-z0-9_-]+$/i.test(apiKey) || !from || !to || !mailbox.test(to)) return null;
  const sender = /^[a-z0-9 ._-]+ <([^<>]+)>$/i.exec(from)?.[1] ?? from;
  if (!mailbox.test(sender)) return null;
  return { apiKey, from, to };
}

export function notificationsEnabled() { return notificationConfig() !== null; }
export function captureWithNotification(s: State, data: Record<string, unknown>, enabled = notificationsEnabled()) {
  const result = capture(s, data, 'website');
  if (!result.duplicate) queueReceipt(s, result.leadId);
  s.inquiryNotifications ||= {};
  if (!result.duplicate) s.inquiryNotifications[result.leadId] = { status: enabled ? 'pending' : 'disabled', attempts: 0, createdAt: new Date().toISOString() };
  return result;
}
export function claimNotification(s: State, leadId: string, now = Date.now(), allowRetry = true) {
  const notification = s.inquiryNotifications?.[leadId];
  if (!notification) return { status: 'disabled' as const };
  // Retain uncertain claims even after the provider's idempotency window has passed.
  if (notification.status === 'failed' && !allowRetry) return { status: notification.status };
  if (notification.status === 'sending' && now - Date.parse(notification.claimedAt || '') > 120000) {
    notification.status = 'uncertain'; notification.error = 'An interrupted attempt needs inbox reconciliation. Automatic resend is blocked.';
  }
  if (!['pending', 'failed'].includes(notification.status) || notification.attempts >= 3) return { status: notification.status };
  if (!s.leads.some(l => l.id === leadId)) return { status: 'disabled' as const };
  notification.status = 'sending'; notification.attempts++; notification.claim = crypto.randomUUID(); notification.claimedAt = new Date(now).toISOString(); delete notification.error;
  return { status: 'sending' as const, claim: notification.claim };
}
export function finishNotification(s: State, leadId: string, claim: string, status: 'accepted' | 'failed' | 'uncertain', error = '') {
  const n = s.inquiryNotifications?.[leadId];
  if (!n || n.claim !== claim || n.status !== 'sending') return;
  n.status = status; n.finishedAt = new Date().toISOString(); n.error = error;
  s.audit.push({ id: crypto.randomUUID(), at: n.finishedAt, actor: 'inquiry-notification', action: `inquiry.email.${status}`, target: leadId, detail: error || 'Email service accepted an owner notification; inbox delivery is not asserted.' });
}
// Alerts contain only the stored record reference and the private workspace link.
export function notificationPayload(leadId: string) {
  return {
    subject: `New BuildZn inquiry · ${leadId}`,
    text: `A website brief was saved in BuildZn’s private operations workspace.\nReference: ${leadId}\nReview: ${site.url}/ops`,
  };
}

type DeliveryOptions = {
  transact?: typeof transaction;
  send?: typeof fetch;
  enabled?: boolean;
  allowRetry?: boolean;
};

export async function deliverNotification(leadId: string, options: DeliveryOptions = {}) {
  const config = notificationConfig();
  if (!config || options.enabled === false || !uuid.test(leadId)) return 'disabled' as const;
  const transact = options.transact ?? transaction;
  const send = options.send ?? fetch;
  const attempt = await transact(s => claimNotification(s, leadId, Date.now(), options.allowRetry));
  if (!attempt.claim) return attempt.status;

  let status: 'accepted' | 'failed' | 'uncertain' = 'uncertain';
  let error = 'Delivery is uncertain. Inspect the owner inbox before any manual recovery. Automatic resend is blocked.';
  try {
    const response = await send('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `buildzn-inquiry/${leadId}`,
      },
      body: JSON.stringify({ from: config.from, to: [config.to], ...notificationPayload(leadId) }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });
    if (response.ok) {
      const result = await response.json();
      if (typeof result?.id === 'string' && uuid.test(result.id) && !result.error) {
        status = 'accepted';
        error = '';
      }
    } else if ([400, 401, 403, 404, 405, 413, 422, 429].includes(response.status)) {
      status = 'failed';
      error = `Email service rejected the attempt (HTTP ${response.status}). The saved inquiry is intact. At most three inspected attempts are allowed.`;
    }
  } catch { /* Keep unknown outcomes closed to retries. Never persist provider errors, headers or response text. */ }
  await transact(s => finishNotification(s, leadId, attempt.claim!, status, error));
  return status;
}
