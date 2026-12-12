import { metric } from '@vercel/functions';
import {
  createRedis,
  defaultSummary,
  extractBearer,
  getClientIp,
  jsonNoStore,
  parseDeviceInfo,
  REDIS_KEYS,
  safeEqual,
  signGateToken,
  verifyGateToken,
  type ActivityEntry,
  type ActivitySummary,
} from './_lib/gateAuth.js';

declare const process: { env: Record<string, string | undefined> };

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari

export async function GET(request: Request): Promise<Response> {
  const token = extractBearer(request);
  const payload = await verifyGateToken(token);
  if (!payload) {
    return jsonNoStore({ ok: false }, 401);
  }
  return jsonNoStore({ ok: true, role: payload.role, sid: payload.sid }, 200);
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();
  let outcome = 'invalid';
  let role = 'none';

  try {
    const guestPin = (process.env.GATE_GUEST_PIN || '').trim();
    const adminPin = (process.env.GATE_ADMIN_PIN || '').trim();
    if (!guestPin || !adminPin) {
      outcome = 'unconfigured';
      console.error('[gate] Missing GATE_GUEST_PIN or GATE_ADMIN_PIN env');
      return jsonNoStore({ ok: false, error: 'Gerbang sandi belum dikonfigurasi di server.' }, 503);
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (body?.mode === 'visitor') {
      role = 'visitor';
      outcome = 'success';
      const redis = createRedis();
      if (redis) {
        const now = Date.now();
        const device = parseDeviceInfo(request.headers.get('user-agent'));
        const entry: ActivityEntry = {
          id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
          ts: now,
          type: 'visitor',
          label: 'Tamu masuk tanpa sandi (Mode Tamu)',
          device,
          sid: 'visitor',
        };
        try {
          const cur = (await redis.get<ActivitySummary>(REDIS_KEYS.summary)) ?? defaultSummary();
          const next: ActivitySummary = {
            ...defaultSummary(),
            ...cur,
            visitorVisits: (cur.visitorVisits || 0) + 1,
          };
          await Promise.all([
            redis.lpush(REDIS_KEYS.logs, JSON.stringify(entry)),
            redis.ltrim(REDIS_KEYS.logs, 0, 399),
            redis.set(REDIS_KEYS.summary, next),
          ]);
        } catch (err) {
          console.error('[gate] Failed to log visitor entry:', err);
        }
      }
      return jsonNoStore({ ok: true, role: 'visitor' }, 200);
    }

    const pin = typeof body?.pin === 'string' ? body.pin.trim() : '';
    if (!pin || pin.length > 32) {
      outcome = 'invalid';
      return jsonNoStore({ ok: false, error: 'Masukkan sandinya dulu ya.' }, 400);
    }

    const redis = createRedis();
    const ip = getClientIp(request);
    const rateKey = `deca:gate:fail:${ip}`;

    if (redis) {
      try {
        const fails = (await redis.get<number>(rateKey)) ?? 0;
        if (fails >= 20) {
          outcome = 'rate_limited';
          return jsonNoStore({ ok: false, error: 'Terlalu banyak percobaan salah. Tunggu beberapa menit ya.' }, 429);
        }
      } catch (err) {
        console.error('[gate] Redis rate limit check failed:', err);
      }
    }

    const isAdmin = safeEqual(pin, adminPin);
    const isGuest = !isAdmin && safeEqual(pin, guestPin);

    if (!isAdmin && !isGuest) {
      outcome = 'wrong_pin';
      if (redis) {
        try {
          const count = await redis.incr(rateKey);
          if (count === 1) await redis.expire(rateKey, 900);
        } catch (err) {
          console.error('[gate] Redis rate limit increment failed:', err);
        }
      }
      return jsonNoStore(
        { ok: false, error: 'Sandi belum cocok. Coba ingat lagi tanggal spesial kita!' },
        401,
      );
    }

    const matchedRole = isAdmin ? 'admin' : 'guest';
    role = matchedRole;
    outcome = 'success';

    const existingSid = typeof body?.sid === 'string' && body.sid.trim().length <= 40 ? body.sid.trim() : '';
    const sid = existingSid || crypto.randomUUID().slice(0, 12);
    const token = await signGateToken({
      role: matchedRole,
      sid,
      exp: Date.now() + TOKEN_TTL_MS,
    });

    // Catat kunjungan otomatis saat masuk menggunakan sandi Deca (guest)
    if (matchedRole === 'guest' && redis) {
      const now = Date.now();
      const device = parseDeviceInfo(request.headers.get('user-agent'));
      const entry: ActivityEntry = {
        id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
        ts: now,
        type: 'login',
        label: 'Membuka gerbang sandi & masuk ke Taman Kecil',
        device,
        sid,
      };
      try {
        const cur = (await redis.get<ActivitySummary>(REDIS_KEYS.summary)) ?? defaultSummary();
        const next: ActivitySummary = {
          ...defaultSummary(),
          ...cur,
          totalVisits: (cur.totalVisits || 0) + 1,
          firstVisitTs: cur.firstVisitTs ?? now,
          lastVisitTs: now,
          lastDevice: device,
        };
        await Promise.all([
          redis.lpush(REDIS_KEYS.logs, JSON.stringify(entry)),
          redis.ltrim(REDIS_KEYS.logs, 0, 399),
          redis.set(REDIS_KEYS.summary, next),
        ]);
      } catch (err) {
        console.error('[gate] Failed to log guest login:', err);
      }
    }

    return jsonNoStore({ ok: true, role: matchedRole, token, sid }, 200);
  } catch (err) {
    outcome = 'error';
    console.error('[gate] Unexpected error:', err);
    return jsonNoStore({ ok: false, error: 'Terjadi kendala saat memeriksa sandi.' }, 500);
  } finally {
    metric('gate.verify', 1, { role, outcome });
    metric('gate.duration_ms', performance.now() - startedAt, { outcome });
  }
}
