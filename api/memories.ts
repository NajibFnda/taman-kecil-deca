import { metric } from '@vercel/functions';
import { extractBearer, jsonNoStore, verifyGateToken } from './_lib/gateAuth.js';

declare const process: { env: Record<string, string | undefined> };

export async function GET(request: Request): Promise<Response> {
  const startedAt = performance.now();
  let outcome = 'unauthorized';

  try {
    const payload = await verifyGateToken(extractBearer(request));
    if (!payload || (payload.role !== 'guest' && payload.role !== 'admin')) {
      return jsonNoStore({ ok: false, error: 'Sandi diperlukan untuk membuka kenangan.' }, 401);
    }

    const raw = (process.env.PRIVATE_MEMORIES_JSON || '').trim();
    if (!raw) {
      outcome = 'empty';
      return jsonNoStore({ ok: true, memories: null }, 200);
    }

    const memories = JSON.parse(raw) as Record<string, unknown>;
    outcome = 'success';
    return jsonNoStore({ ok: true, memories }, 200);
  } catch (err) {
    outcome = 'error';
    console.error('[memories] Failed to load private memories:', err);
    return jsonNoStore({ ok: false, error: 'Gagal memuat kenangan.' }, 500);
  } finally {
    metric('memories.fetch', 1, { outcome });
    metric('memories.duration_ms', performance.now() - startedAt, { outcome });
  }
}
