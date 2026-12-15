import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { readArchive } from '@/lib/store/archives';
import { analyticsReceipt, checkoutConfig, createOrder, offerFor, orderLifetime, readOrder, sealOrder, verifyOrder } from '@/lib/store/checkout';
import { site } from '@/lib/site';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' };
const reply = (state: string, status = 200, data = {}) => NextResponse.json({ state, ...data }, { status, headers });

// Bound draft creation per warm instance. Existing orders and delivery stay available.
const starts = new Map<string, { until: number; count: number }>();
function allowedStart(req: NextRequest) {
  const ip = req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || 'local';
  const now = Date.now();
  const window = starts.get(ip);
  if (window && now < window.until) return ++window.count <= 6;
  if (starts.size >= 2048) {
    for (const [key, value] of starts) if (value.until <= now) starts.delete(key);
    if (starts.size >= 2048) return false;
  }
  starts.set(ip, { until: now + 60000, count: 1 });
  return true;
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const config = checkoutConfig();
  if (!config) return reply('disabled', 503);
  const offer = offerFor(config, slug);
  if (!offer) return reply('unknown', 404);
  const action = req.headers.get('x-buildzn-store');
  const origin = process.env.VERCEL_ENV === 'production' ? site.url
    : req.nextUrl.protocol + '//' + req.headers.get('host');
  if (req.headers.get('origin') !== origin || !['start', 'status', 'download'].includes(action ?? '')) {
    return reply('invalid', 403);
  }
  const cookie = 'bz-order-' + slug;
  const id = readOrder(config, offer, req.cookies.get(cookie)?.value);
  try {
    const state = id ? await verifyOrder(config, offer, id) : 'none';
    if (action === 'download') {
      if (state !== 'paid') return reply(state, 403);
      const { filename, bytes } = config.mode === 'live'
        ? readArchive(slug, config.downloadKey!)
        : { filename: slug + '-sandbox.txt', bytes: Buffer.from('BuildZn checkout test for ' + slug + '. No payment was taken.') };
      return new NextResponse(new Uint8Array(bytes), { headers: {
        ...headers, 'Content-Type': config.mode === 'live' ? 'application/zip' : 'text/plain',
        'Content-Disposition': 'attachment; filename="' + filename + '"', 'X-Content-Type-Options': 'nosniff',
      } });
    }
    if (id && state === 'paid') return reply(state, 200, config.mode === 'live' ? { receipt: analyticsReceipt(config, id) } : {});
    if (state === 'blocked' || state === 'pending') return reply(state);
    if (action === 'status') return reply(state, 200, state === 'open' ? { transactionId: id } : {});
    // Verify the right release is readable *before* offering a real payment.
    if (config.mode === 'live') readArchive(slug, config.downloadKey!);
    const resume = id && state === 'open';
    if (!resume && !allowedStart(req)) return reply('limited', 429);
    const transactionId = resume ? id : await createOrder(config, offer);
    const response = reply('open', 200, { transactionId, token: config.token, mode: config.mode });
    if (!resume) response.cookies.set(cookie, sealOrder(config, offer, transactionId), {
      path: '/', httpOnly: true, secure: !!process.env.VERCEL || req.nextUrl.protocol === 'https:',
      sameSite: 'lax', maxAge: orderLifetime,
    });
    return response;
  } catch {
    return reply('unavailable', 503);
  }
}
