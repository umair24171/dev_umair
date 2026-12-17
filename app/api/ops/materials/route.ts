import { failure, requireAuth, sameOrigin } from '@/lib/ops/auth';
import { loadMaterials, materialBody, saveMaterials } from '@/lib/ops/materials';

export const runtime = 'nodejs';
export const maxDuration = 60;
const headers = {
  'Cache-Control': 'private, no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

export async function GET(request: Request) {
  try {
    await requireAuth();
    const id = new URL(request.url).searchParams.get('id');
    return Response.json(await loadMaterials(id), { headers });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAuth();
    sameOrigin(request);
    const created = await saveMaterials(await materialBody(request));
    return Response.json({ ok: true, created }, { headers });
  } catch (error) {
    return failure(error);
  }
}
