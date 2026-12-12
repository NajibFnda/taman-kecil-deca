import type { PrivateGiftOverrides } from '../config/giftConfig';

export type GateRole = 'guest' | 'admin' | 'visitor';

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

interface StoredGate {
  token: string;
  role: GateRole;
  sid: string;
}

const STORAGE_KEY = 'taman-kecil-gate-v1';
const VISITOR_KEY = 'taman-kecil-visitor-v1';

export function isVisitorSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(VISITOR_KEY) === '1';
  } catch {
    return false;
  }
}

export function setVisitorSession(on: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (on) window.sessionStorage.setItem(VISITOR_KEY, '1');
    else window.sessionStorage.removeItem(VISITOR_KEY);
  } catch {
    // ignore
  }
}

export function readStoredGate(): { token: string; role: 'guest' | 'admin'; sid: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredGate>;
    if (
      typeof parsed.token === 'string' &&
      (parsed.role === 'guest' || parsed.role === 'admin') &&
      typeof parsed.sid === 'string'
    ) {
      return { token: parsed.token, role: parsed.role, sid: parsed.sid };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeStoredGate(data: StoredGate) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function clearGateSession() {
  setVisitorSession(false);
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export async function enterVisitorMode(): Promise<void> {
  clearGateSession();
  setVisitorSession(true);
  try {
    void fetch('/api/gate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'visitor' }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // non-blocking
  }
}

export async function fetchPrivateMemories(): Promise<PrivateGiftOverrides | null> {
  const stored = readStoredGate();
  if (!stored) return null;
  try {
    const res = await fetch('/api/memories', {
      method: 'GET',
      headers: { Authorization: `Bearer ${stored.token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      memories?: PrivateGiftOverrides | null;
    } | null;
    return data?.ok ? data.memories ?? null : null;
  } catch {
    return null;
  }
}

export async function verifyStoredGate(): Promise<GateRole | null> {
  const stored = readStoredGate();
  if (!stored) {
    return isVisitorSession() ? 'visitor' : null;
  }
  try {
    const res = await fetch('/api/gate', {
      method: 'GET',
      headers: { Authorization: `Bearer ${stored.token}` },
      cache: 'no-store',
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) clearGateSession();
      return null;
    }
    const data = (await res.json().catch(() => null)) as { ok?: boolean; role?: GateRole } | null;
    if (data?.ok && (data.role === 'guest' || data.role === 'admin')) {
      return data.role;
    }
    return null;
  } catch {
    // Jika sedang offline sementara, tetap hormati sesi guest tersimpan
    return stored.role === 'guest' ? 'guest' : null;
  }
}

export async function submitGatePin(
  pin: string,
): Promise<{ ok: boolean; role?: GateRole; error?: string }> {
  const existing = readStoredGate();
  try {
    const res = await fetch('/api/gate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin, sid: existing?.sid }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      role?: 'guest' | 'admin';
      token?: string;
      sid?: string;
      error?: string;
    } | null;

    if (!res.ok || !data?.ok || !data.token || !data.role || !data.sid) {
      return {
        ok: false,
        error: data?.error || 'Sandi belum cocok. Coba periksa lagi ya.',
      };
    }

    setVisitorSession(false);
    writeStoredGate({ token: data.token, role: data.role, sid: data.sid });
    return { ok: true, role: data.role };
  } catch {
    return {
      ok: false,
      error: 'Gagal terhubung ke server. Periksa koneksi internetmu lalu coba lagi.',
    };
  }
}

export interface TrackPayload {
  type: string;
  label: string;
  detail?: string;
  step?: number;
  wishText?: string;
  replyText?: string;
  replyMood?: string;
}

export function trackActivity(payload: TrackPayload): void {
  const stored = readStoredGate();
  if (!stored || stored.role !== 'guest') return;
  try {
    void fetch('/api/activity', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${stored.token}`,
      },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // non-blocking telemetry
  }
}

export async function fetchAdminActivity(): Promise<{
  ok: boolean;
  summary?: ActivitySummary;
  logs?: ActivityEntry[];
  error?: string;
}> {
  const stored = readStoredGate();
  if (!stored || stored.role !== 'admin') {
    return { ok: false, error: 'Sesi admin tidak ditemukan.' };
  }
  try {
    const res = await fetch('/api/activity', {
      method: 'GET',
      headers: { Authorization: `Bearer ${stored.token}` },
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      summary?: ActivitySummary;
      logs?: ActivityEntry[];
      error?: string;
    } | null;
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || 'Gagal memuat log aktivitas.' };
    }
    return { ok: true, summary: data.summary, logs: data.logs ?? [] };
  } catch {
    return { ok: false, error: 'Gagal menghubungi server.' };
  }
}

export async function clearAdminActivity(): Promise<{ ok: boolean; error?: string }> {
  const stored = readStoredGate();
  if (!stored || stored.role !== 'admin') {
    return { ok: false, error: 'Sesi admin tidak ditemukan.' };
  }
  try {
    const res = await fetch('/api/activity', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${stored.token}` },
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || 'Gagal menghapus log.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Gagal menghubungi server.' };
  }
}
