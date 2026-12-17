import { body, failure, requireAuth, sameOrigin } from '@/lib/ops/auth';
import { linkedInAction, linkedInState } from '@/lib/ops/linkedin';

export const runtime = 'nodejs';
export const maxDuration = 90;
const headers = {
  'Cache-Control': 'private, no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

export async function GET() {
  try {
    await requireAuth();
    return Response.json(await linkedInState(), { headers });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth();
    sameOrigin(request);
    return Response.json(await linkedInAction(await body(request)), { headers });
  } catch (error) {
    return failure(error);
  }
}
