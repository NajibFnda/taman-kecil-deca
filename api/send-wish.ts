import { metric } from '@vercel/functions';

declare const process: { env: Record<string, string | undefined> };

const DEFAULT_BOT_URL = 'https://bot.fnanda.my.id/api/send';
const MAX_MESSAGE_LEN = 3000;
const MAX_IMAGE_BYTES = 3.5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();
  let outcome = 'error';
  let hasImage = false;

  try {
    const botUrl = (process.env.WA_BOT_URL || DEFAULT_BOT_URL).trim();
    const apiKey = (process.env.WA_BOT_API_KEY || '').trim();
    const targetNumber = (process.env.WA_TARGET_NUMBER || '').replace(/\D/g, '');

    if (!apiKey || !targetNumber) {
      outcome = 'unconfigured';
      console.error('[send-wish] Missing WA_BOT_API_KEY or WA_TARGET_NUMBER env');
      return jsonResponse(
        {
          ok: false,
          error: 'Pengiriman otomatis belum dikonfigurasi di server.',
          code: 'NOT_CONFIGURED',
        },
        503,
      );
    }

    const contentType = (request.headers.get('content-type') || '').toLowerCase();
    let caption = '';
    let imageBlob: Blob | null = null;
    let imageName = 'kartu-harapan-deca.png';

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      const rawText = form.get('caption') ?? form.get('message') ?? '';
      caption = typeof rawText === 'string' ? rawText.trim() : '';

      const media = form.get('media');
      if (media instanceof Blob && media.size > 0) {
        if (media.size > MAX_IMAGE_BYTES) {
          outcome = 'invalid';
          return jsonResponse({ ok: false, error: 'Ukuran gambar terlalu besar (maksimal 3,5 MB).' }, 400);
        }
        const mime = (media.type || 'image/png').toLowerCase();
        if (!ALLOWED_IMAGE_TYPES.has(mime)) {
          outcome = 'invalid';
          return jsonResponse({ ok: false, error: 'Format gambar harus PNG, JPG, atau WEBP.' }, 400);
        }
        imageBlob = media;
        if ('name' in media && typeof media.name === 'string' && media.name.trim()) {
          imageName = media.name.trim();
        }
        hasImage = true;
      }
    } else {
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      const rawText = body?.caption ?? body?.message ?? '';
      caption = typeof rawText === 'string' ? rawText.trim() : '';
    }

    if (!caption && !imageBlob) {
      outcome = 'invalid';
      return jsonResponse({ ok: false, error: 'Pesan atau gambar tidak boleh kosong.' }, 400);
    }
    if (caption.length > MAX_MESSAGE_LEN) {
      outcome = 'invalid';
      return jsonResponse({ ok: false, error: 'Pesan terlalu panjang.' }, 400);
    }

    let upstreamRes: Response;
    if (imageBlob) {
      const outbound = new FormData();
      outbound.set('to', targetNumber);
      if (caption) outbound.set('caption', caption);
      outbound.set('media', imageBlob, imageName);

      upstreamRes = await fetch(botUrl, {
        method: 'POST',
        headers: { 'x-api-key': apiKey },
        body: outbound,
        signal: AbortSignal.timeout(15000),
      });
    } else {
      upstreamRes = await fetch(botUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({ to: targetNumber, message: caption }),
        signal: AbortSignal.timeout(15000),
      });
    }

    if (!upstreamRes.ok) {
      outcome = 'upstream_error';
      const upstreamStatus = upstreamRes.status;
      console.error(`[send-wish] Bot upstream failed with HTTP ${upstreamStatus}`);
      return jsonResponse(
        {
          ok: false,
          error: 'Bot WhatsApp sedang sibuk atau belum terhubung. Kamu tetap bisa kirim lewat tombol WhatsApp di bawah.',
          code: 'BOT_UNAVAILABLE',
        },
        upstreamStatus === 429 ? 429 : 502,
      );
    }

    outcome = 'success';
    return jsonResponse({ ok: true, hasImage }, 200);
  } catch (err) {
    outcome = 'error';
    console.error('[send-wish] Unexpected error forwarding wish to WA bot:', err);
    return jsonResponse(
      {
        ok: false,
        error: 'Gagal menghubungi bot WhatsApp. Kamu tetap bisa kirim lewat tombol WhatsApp di bawah.',
        code: 'NETWORK_ERROR',
      },
      502,
    );
  } finally {
    metric('wish.send', 1, { outcome, has_image: String(hasImage) });
    metric('wish.duration_ms', performance.now() - startedAt, { outcome });
  }
}
