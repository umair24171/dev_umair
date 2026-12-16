import { failure, requireAuth, sameOrigin } from '@/lib/ops/auth';
import { scan } from '@/lib/ops/public-prospects.mjs';
export const runtime = 'nodejs';
export const maxDuration = 60;

// Preview public titles only. The operator must explicitly choose to import any results.
export async function POST(request: Request) {
  try {
    await requireAuth();
    sameOrigin(request);
    const status: string[] = [];
    const items = await scan(status);
    return Response.json({ items, status }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return failure(error);
  }
}
