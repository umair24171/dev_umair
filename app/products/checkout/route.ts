import { NextRequest, NextResponse } from 'next/server';
import { site } from '@/lib/site';
import { products } from '@/lib/products';
import { checkoutConfig, offerFor, readOrder } from '@/lib/store/checkout';

// Return only to the product owned by this browser. Strip Paddle parameters
// before any page scripts or analytics run. Never grant access from a URL.
export function GET(request: NextRequest) {
  const config = checkoutConfig();
  const id = request.nextUrl.searchParams.get('_ptxn');
  const host = request.headers.get('host') ?? '';
  const origin = process.env.VERCEL_ENV === 'production' ? site.url
    : /^127\.0\.0\.1:\d+$/.test(host) ? 'http://' + host : request.nextUrl.origin;
  let path = '/products';
  if (config && id) {
    for (const { slug } of products) {
      const offer = offerFor(config, slug);
      if (offer && readOrder(config, offer, request.cookies.get('bz-order-' + slug)?.value) === id) {
        path += '/' + slug + '#order';
        break;
      }
    }
  }
  const response = NextResponse.redirect(new URL(path, origin), 303);
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}
