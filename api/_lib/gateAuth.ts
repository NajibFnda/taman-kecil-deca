import { Redis } from '@upstash/redis';

declare const process: { env: Record<string, string | undefined> };

export type GateRole = 'guest' | 'admin';

export interface GateTokenPayload {
  role: GateRole;
  sid: string;
  exp: number;
}

export interface ActivityEntry {
  id: string;
  ts: number;
  type: string;
  label: string;
  detail?: string;
  step?: number;
  device: string;
  sid: string;
}

export interface ActivitySummary {
  totalVisits: number;
  visitorVisits?: number;
  firstVisitTs: number | null;
  lastVisitTs: number | null;
  lastDevice: string;
  highestStep: number;
  openedLetter: boolean;
  openedAlbum: boolean;
  openedPhotobooth: boolean;
  playedFishing: boolean;
  launchedFireworks: boolean;
  pettedMochi: number;
  pettedChicken: number;
  wishText: string;
  replyText: string;
  replyMood: string;
}

export const REDIS_KEYS = {
  logs: 'deca:activity:logs',
  summary: 'deca:activity:summary',
};

export function createRedis(): Redis | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '').trim();
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export function jsonNoStore(body: Record<string, unknown>, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const maxLen = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function hmacSign(data: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return toBase64Url(new Uint8Array(sig));
}

export function getSigningSecret(): string {
  return (process.env.GATE_SIGNING_SECRET || process.env.GATE_ADMIN_PIN || '').trim();
}

export async function signGateToken(payload: GateTokenPayload): Promise<string> {
  const secret = getSigningSecret();
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await hmacSign(body, secret);
  return `${body}.${sig}`;
}

export async function verifyGateToken(token: string | null | undefined): Promise<GateTokenPayload | null> {
  if (!token) return null;
  const secret = getSigningSecret();
  if (!secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = await hmacSign(body, secret);
  if (!safeEqual(sig, expected)) return null;
  const raw = fromBase64Url(body);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(raw)) as GateTokenPayload;
    if (
      (parsed.role !== 'guest' && parsed.role !== 'admin') ||
      typeof parsed.sid !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function extractBearer(request: Request): string | null {
  const h = request.headers.get('authorization') || '';
  if (!h.toLowerCase().startsWith('bearer ')) return null;
  return h.slice(7).trim() || null;
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  return fwd.split(',')[0].trim() || 'unknown';
}

export function parseDeviceInfo(uaRaw: string | null): string {
  const ua = (uaRaw || '').toLowerCase();
  let os = 'Perangkat';
  if (/iphone/.test(ua)) os = 'iPhone';
  else if (/ipad/.test(ua)) os = 'iPad';
  else if (/android/.test(ua)) os = 'Android';
  else if (/windows/.test(ua)) os = 'Windows';
  else if (/mac os x|macintosh/.test(ua)) os = 'Mac';
  else if (/linux/.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/edg\//.test(ua)) browser = 'Edge';
  else if (/opr\/|opera/.test(ua)) browser = 'Opera';
  else if (/crios|chrome/.test(ua)) browser = 'Chrome';
  else if (/firefox|fxios/.test(ua)) browser = 'Firefox';
  else if (/safari/.test(ua)) browser = 'Safari';

  return `${os} • ${browser}`;
}

export function defaultSummary(): ActivitySummary {
  return {
    totalVisits: 0,
    visitorVisits: 0,
    firstVisitTs: null,
    lastVisitTs: null,
    lastDevice: '',
    highestStep: 1,
    openedLetter: false,
    openedAlbum: false,
    openedPhotobooth: false,
    playedFishing: false,
    launchedFireworks: false,
    pettedMochi: 0,
    pettedChicken: 0,
    wishText: '',
    replyText: '',
    replyMood: '',
  };
}
