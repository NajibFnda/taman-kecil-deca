import { metric } from '@vercel/functions';
import {
  createRedis,
  defaultSummary,
  extractBearer,
  jsonNoStore,
  parseDeviceInfo,
  REDIS_KEYS,
  verifyGateToken,
  type ActivityEntry,
  type ActivitySummary,
} from './_lib/gateAuth.js';

const ALLOWED_TYPES = new Set([
  'login',
  'start',
  'step',
  'letter',
  'candle',
  'album',
  'media',
  'music',
  'photobooth',
  'fishing',
  'fireworks',
  'mochi',
  'chicken',
  'naca',
  'nanda',
  'wish',
  'arcade',
  'scene',
]);

function clampStr(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  return v.trim().slice(0, max);
}

export async function GET(request: Request): Promise<Response> {
  const startedAt = performance.now();
  let outcome = 'error';

  try {
    const payload = await verifyGateToken(extractBearer(request));
    if (!payload || payload.role !== 'admin') {
      outcome = 'unauthorized';
      return jsonNoStore({ ok: false, error: 'Khusus admin.' }, 401);
    }

    const redis = createRedis();
    if (!redis) {
      outcome = 'unconfigured';
      return jsonNoStore({ ok: false, error: 'Database Redis belum terhubung.' }, 503);
    }

    const [rawLogs, rawSummary] = await Promise.all([
      redis.lrange<string | ActivityEntry>(REDIS_KEYS.logs, 0, 299),
      redis.get<ActivitySummary>(REDIS_KEYS.summary),
    ]);

    const logs: ActivityEntry[] = [];
    for (const item of rawLogs ?? []) {
      if (typeof item === 'string') {
        try {
          logs.push(JSON.parse(item) as ActivityEntry);
        } catch {
          // skip corrupted item
        }
      } else if (item && typeof item === 'object') {
        logs.push(item as ActivityEntry);
      }
    }

    outcome = 'success';
    return jsonNoStore(
      {
        ok: true,
        summary: { ...defaultSummary(), ...(rawSummary ?? {}) },
        logs,
      },
      200,
    );
  } catch (err) {
    outcome = 'error';
    console.error('[activity] GET error:', err);
    return jsonNoStore({ ok: false, error: 'Gagal memuat log aktivitas.' }, 500);
  } finally {
    metric('activity.log', 1, { action: 'read', outcome });
    metric('activity.duration_ms', performance.now() - startedAt, { action: 'read', outcome });
  }
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();
  let outcome = 'error';

  try {
    const payload = await verifyGateToken(extractBearer(request));
    if (!payload) {
      outcome = 'unauthorized';
      return jsonNoStore({ ok: false, error: 'Unauthorized' }, 401);
    }

    // Aktivitas dari sesi admin tidak mengotori log kunjungan Deca
    if (payload.role === 'admin') {
      outcome = 'ignored_admin';
      return jsonNoStore({ ok: true, skipped: true }, 200);
    }

    const redis = createRedis();
    if (!redis) {
      outcome = 'unconfigured';
      return jsonNoStore({ ok: true, stored: false }, 200);
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) {
      outcome = 'invalid';
      return jsonNoStore({ ok: false, error: 'Body JSON tidak valid.' }, 400);
    }

    const rawType = clampStr(body.type, 24);
    const type = ALLOWED_TYPES.has(rawType) ? rawType : 'scene';
    const label = clampStr(body.label, 160);
    const detail = clampStr(body.detail, 500);
    const step = typeof body.step === 'number' && Number.isFinite(body.step) ? Math.max(1, Math.min(7, Math.floor(body.step))) : undefined;
    const wishText = clampStr(body.wishText, 400);
    const replyText = clampStr(body.replyText, 400);
    const replyMood = clampStr(body.replyMood, 60);

    if (!label) {
      outcome = 'invalid';
      return jsonNoStore({ ok: false, error: 'Label aktivitas kosong.' }, 400);
    }

    const now = Date.now();
    const device = parseDeviceInfo(request.headers.get('user-agent'));
    const entry: ActivityEntry = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      ts: now,
      type,
      label,
      ...(detail ? { detail } : {}),
      ...(step !== undefined ? { step } : {}),
      device,
      sid: payload.sid,
    };

    const cur = (await redis.get<ActivitySummary>(REDIS_KEYS.summary)) ?? defaultSummary();
    const next: ActivitySummary = {
      ...defaultSummary(),
      ...cur,
      firstVisitTs: cur.firstVisitTs ?? now,
      lastVisitTs: now,
      lastDevice: device,
      highestStep: Math.max(cur.highestStep || 1, step ?? 1),
      openedLetter: cur.openedLetter || type === 'letter',
      openedAlbum: cur.openedAlbum || type === 'album' || type === 'media',
      openedPhotobooth: cur.openedPhotobooth || type === 'photobooth',
      playedFishing: cur.playedFishing || type === 'fishing',
      launchedFireworks: cur.launchedFireworks || type === 'fireworks',
      pettedMochi: (cur.pettedMochi || 0) + (type === 'mochi' ? 1 : 0),
      pettedChicken: (cur.pettedChicken || 0) + (type === 'chicken' ? 1 : 0),
      wishText: wishText || cur.wishText || '',
      replyText: replyText || cur.replyText || '',
      replyMood: replyMood || cur.replyMood || '',
    };

    await Promise.all([
      redis.lpush(REDIS_KEYS.logs, JSON.stringify(entry)),
      redis.ltrim(REDIS_KEYS.logs, 0, 399),
      redis.set(REDIS_KEYS.summary, next),
    ]);

    outcome = 'success';
    return jsonNoStore({ ok: true, id: entry.id }, 200);
  } catch (err) {
    outcome = 'error';
    console.error('[activity] POST error:', err);
    return jsonNoStore({ ok: false, error: 'Gagal menyimpan aktivitas.' }, 500);
  } finally {
    metric('activity.log', 1, { action: 'write', outcome });
    metric('activity.duration_ms', performance.now() - startedAt, { action: 'write', outcome });
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const startedAt = performance.now();
  let outcome = 'error';

  try {
    const payload = await verifyGateToken(extractBearer(request));
    if (!payload || payload.role !== 'admin') {
      outcome = 'unauthorized';
      return jsonNoStore({ ok: false, error: 'Khusus admin.' }, 401);
    }

    const redis = createRedis();
    if (!redis) {
      outcome = 'unconfigured';
      return jsonNoStore({ ok: false, error: 'Database Redis belum terhubung.' }, 503);
    }

    await redis.del(REDIS_KEYS.logs, REDIS_KEYS.summary);
    outcome = 'success';
    return jsonNoStore({ ok: true }, 200);
  } catch (err) {
    outcome = 'error';
    console.error('[activity] DELETE error:', err);
    return jsonNoStore({ ok: false, error: 'Gagal menghapus log.' }, 500);
  } finally {
    metric('activity.log', 1, { action: 'clear', outcome });
    metric('activity.duration_ms', performance.now() - startedAt, { action: 'clear', outcome });
  }
}
