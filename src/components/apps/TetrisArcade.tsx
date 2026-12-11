import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../../audio/sfx';
import { giftConfig } from '../../config/giftConfig';
import { Modal } from '../ui/Modal';

interface TetrisArcadeProps {
  onClose: () => void;
}

const COLS = 10;
const ROWS = 20;
const CELL = 22;
const BEST_KEY = 'taman-kecil-tetris-best';

type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

interface PieceDef {
  color: string;
  light: string;
  dark: string;
  shapes: number[][][];
}

const PIECES: Record<PieceType, PieceDef> = {
  I: {
    color: '#4fc1e9',
    light: '#8fe0fa',
    dark: '#2c8eb3',
    shapes: [
      [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
      [[0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0]],
      [[0, 0, 0, 0], [0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0]],
      [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]],
    ],
  },
  O: {
    color: '#f4d35e',
    light: '#fae69b',
    dark: '#c29f2d',
    shapes: [[[1, 1], [1, 1]]],
  },
  T: {
    color: '#b07cf4',
    light: '#d1b0fb',
    dark: '#7d4ac2',
    shapes: [
      [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
      [[0, 1, 0], [0, 1, 1], [0, 1, 0]],
      [[0, 0, 0], [1, 1, 1], [0, 1, 0]],
      [[0, 1, 0], [1, 1, 0], [0, 1, 0]],
    ],
  },
  S: {
    color: '#8cd867',
    light: '#b9ec9e',
    dark: '#5aa139',
    shapes: [
      [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
      [[0, 1, 0], [0, 1, 1], [0, 0, 1]],
      [[0, 0, 0], [0, 1, 1], [1, 1, 0]],
      [[1, 0, 0], [1, 1, 0], [0, 1, 0]],
    ],
  },
  Z: {
    color: '#e9574f',
    light: '#f5928c',
    dark: '#b3322b',
    shapes: [
      [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
      [[0, 0, 1], [0, 1, 1], [0, 1, 0]],
      [[0, 0, 0], [1, 1, 0], [0, 1, 1]],
      [[0, 1, 0], [1, 1, 0], [1, 0, 0]],
    ],
  },
  J: {
    color: '#5b84d9',
    light: '#91b1f0',
    dark: '#395ba3',
    shapes: [
      [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
      [[0, 1, 1], [0, 1, 0], [0, 1, 0]],
      [[0, 0, 0], [1, 1, 1], [0, 0, 1]],
      [[0, 1, 0], [0, 1, 0], [1, 1, 0]],
    ],
  },
  L: {
    color: '#f29b4b',
    light: '#f8c18b',
    dark: '#bd6d25',
    shapes: [
      [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
      [[0, 1, 0], [0, 1, 0], [0, 1, 1]],
      [[0, 0, 0], [1, 1, 1], [1, 0, 0]],
      [[1, 1, 0], [0, 1, 0], [0, 1, 0]],
    ],
  },
};

const ALL_TYPES: PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

interface ActivePiece {
  type: PieceType;
  rot: number;
  x: number;
  y: number;
}

type Status = 'ready' | 'playing' | 'paused' | 'gameover';

function emptyBoard(): (PieceType | null)[][] {
  return Array.from({ length: ROWS }, () => Array<PieceType | null>(COLS).fill(null));
}

function shuffledBag(): PieceType[] {
  const b = [...ALL_TYPES];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function getMatrix(p: ActivePiece) {
  const shapes = PIECES[p.type].shapes;
  return shapes[p.rot % shapes.length];
}

function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, type: PieceType, alpha = 1) {
  const def = PIECES[type];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = def.color;
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = def.light;
  ctx.fillRect(x, y, s, 3);
  ctx.fillRect(x, y, 3, s);
  ctx.fillStyle = def.dark;
  ctx.fillRect(x, y + s - 3, s, 3);
  ctx.fillRect(x + s - 3, y, 3, s);
  ctx.strokeStyle = '#10161f';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
  ctx.restore();
}

function MiniPiece({ type, label }: { type: PieceType | null; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!type) return;
    const mat = PIECES[type].shapes[0];
    const cell = 14;
    let minX = 4, maxX = 0, minY = 4, maxY = 0;
    mat.forEach((row, ry) =>
      row.forEach((v, rx) => {
        if (v) {
          minX = Math.min(minX, rx);
          maxX = Math.max(maxX, rx);
          minY = Math.min(minY, ry);
          maxY = Math.max(maxY, ry);
        }
      }),
    );
    const pw = (maxX - minX + 1) * cell;
    const ph = (maxY - minY + 1) * cell;
    const ox = Math.floor((c.width - pw) / 2);
    const oy = Math.floor((c.height - ph) / 2);
    mat.forEach((row, ry) =>
      row.forEach((v, rx) => {
        if (v) drawBlock(ctx, ox + (rx - minX) * cell, oy + (ry - minY) * cell, cell, type);
      }),
    );
  }, [type]);

  return (
    <div className="rounded-[2px] border-2 border-[#c9b497]/50 bg-[#12161d] p-2 text-center">
      <p className="font-silk text-[10px] text-gold">{label}</p>
      <canvas ref={ref} width={68} height={46} className="pixelated mx-auto mt-1 block" />
    </div>
  );
}

export function TetrisArcade({ onClose }: TetrisArcadeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [status, setStatus] = useState<Status>('ready');
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState(() => {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  });
  const [nextType, setNextType] = useState<PieceType | null>(null);
  const [holdType, setHoldType] = useState<PieceType | null>(null);

  const gRef = useRef({
    board: emptyBoard(),
    bag: [] as PieceType[],
    active: null as ActivePiece | null,
    next: null as PieceType | null,
    hold: null as PieceType | null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    status: 'ready' as Status,
    dropAcc: 0,
  });

  // Penghitung waktu bermain (detik)
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const pullBag = useCallback((): PieceType => {
    const g = gRef.current;
    if (g.bag.length === 0) g.bag = shuffledBag();
    return g.bag.pop()!;
  }, []);

  const collides = useCallback((p: ActivePiece, dx = 0, dy = 0, rot = p.rot): boolean => {
    const mat = PIECES[p.type].shapes[rot % PIECES[p.type].shapes.length];
    const b = gRef.current.board;
    for (let ry = 0; ry < mat.length; ry++) {
      for (let rx = 0; rx < mat[ry].length; rx++) {
        if (!mat[ry][rx]) continue;
        const nx = p.x + rx + dx;
        const ny = p.y + ry + dy;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && b[ny][nx] !== null) return true;
      }
    }
    return false;
  }, []);

  const syncStats = useCallback(() => {
    const g = gRef.current;
    setScore(g.score);
    setLines(g.lines);
    setLevel(g.level);
    setNextType(g.next);
    setHoldType(g.hold);
    setBest((prev) => {
      if (g.score > prev) {
        try {
          window.localStorage.setItem(BEST_KEY, String(g.score));
        } catch {}
        return g.score;
      }
      return prev;
    });
  }, []);

  const spawnPiece = useCallback(
    (forcedType?: PieceType) => {
      const g = gRef.current;
      const type = forcedType ?? g.next ?? pullBag();
      if (!forcedType) g.next = pullBag();
      const mat = PIECES[type].shapes[0];
      const p: ActivePiece = {
        type,
        rot: 0,
        x: Math.floor((COLS - mat[0].length) / 2),
        y: type === 'I' ? -1 : 0,
      };
      if (collides(p)) {
        g.active = p;
        g.status = 'gameover';
        setStatus('gameover');
        sfx.gameOver();
        syncStats();
        return;
      }
      g.active = p;
      g.dropAcc = 0;
      syncStats();
    },
    [collides, pullBag, syncStats],
  );

  const lockPiece = useCallback(() => {
    const g = gRef.current;
    const p = g.active;
    if (!p) return;
    const mat = getMatrix(p);
    for (let ry = 0; ry < mat.length; ry++) {
      for (let rx = 0; rx < mat[ry].length; rx++) {
        if (!mat[ry][rx]) continue;
        const ny = p.y + ry;
        const nx = p.x + rx;
        if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) g.board[ny][nx] = p.type;
      }
    }
    sfx.lock();

    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (g.board[r].every((c) => c !== null)) {
        g.board.splice(r, 1);
        g.board.unshift(Array<PieceType | null>(COLS).fill(null));
        cleared += 1;
        r += 1;
      }
    }
    if (cleared > 0) {
      const pts = [0, 100, 300, 500, 800][cleared] ?? 800;
      g.score += pts * g.level;
      g.lines += cleared;
      g.level = 1 + Math.floor(g.lines / 10);
      sfx.line(cleared);
    }
    g.canHold = true;
    spawnPiece();
  }, [spawnPiece]);

  const move = useCallback(
    (dx: number, dy: number, fromUser = false): boolean => {
      const g = gRef.current;
      if (g.status !== 'playing' || !g.active) return false;
      if (!collides(g.active, dx, dy)) {
        g.active.x += dx;
        g.active.y += dy;
        if (fromUser && dx !== 0) sfx.move();
        if (fromUser && dy > 0) {
          g.score += 1;
          setScore(g.score);
        }
        return true;
      }
      if (dy > 0) lockPiece();
      return false;
    },
    [collides, lockPiece],
  );

  const rotate = useCallback(
    (dir: 1 | -1) => {
      const g = gRef.current;
      if (g.status !== 'playing' || !g.active) return;
      const len = PIECES[g.active.type].shapes.length;
      const nextRot = (g.active.rot + dir + len) % len;
      for (const kx of [0, -1, 1, -2, 2]) {
        if (!collides(g.active, kx, 0, nextRot)) {
          g.active.x += kx;
          g.active.rot = nextRot;
          sfx.rotate();
          return;
        }
      }
    },
    [collides],
  );

  const hardDrop = useCallback(() => {
    const g = gRef.current;
    if (g.status !== 'playing' || !g.active) return;
    let dist = 0;
    while (!collides(g.active, 0, dist + 1)) dist += 1;
    g.active.y += dist;
    g.score += dist * 2;
    sfx.hardDrop();
    lockPiece();
  }, [collides, lockPiece]);

  const holdPiece = useCallback(() => {
    const g = gRef.current;
    if (g.status !== 'playing' || !g.active || !g.canHold) return;
    sfx.rotate();
    const currentType = g.active.type;
    const prevHold = g.hold;
    g.hold = currentType;
    g.canHold = false;
    if (prevHold) spawnPiece(prevHold);
    else spawnPiece();
  }, [spawnPiece]);

  const startGame = useCallback(() => {
    sfx.click();
    const g = gRef.current;
    g.board = emptyBoard();
    g.bag = shuffledBag();
    g.next = pullBag();
    g.hold = null;
    g.canHold = true;
    g.score = 0;
    g.lines = 0;
    g.level = 1;
    g.status = 'playing';
    g.dropAcc = 0;
    setElapsed(0);
    setStatus('playing');
    spawnPiece();
  }, [pullBag, spawnPiece]);

  const togglePause = useCallback(() => {
    const g = gRef.current;
    if (g.status === 'playing') {
      sfx.click();
      g.status = 'paused';
      setStatus('paused');
    } else if (g.status === 'paused') {
      sfx.click();
      g.status = 'playing';
      setStatus('playing');
    }
  }, []);

  useEffect(() => {
    let repeatTimer: number | null = null;
    let repeatInterval: number | null = null;
    let heldKey: string | null = null;

    const clearRepeat = () => {
      if (repeatTimer) window.clearTimeout(repeatTimer);
      if (repeatInterval) window.clearInterval(repeatInterval);
      repeatTimer = null;
      repeatInterval = null;
      heldKey = null;
    };

    const runDir = (code: string) => {
      if (code === 'ArrowLeft' || code === 'KeyA') move(-1, 0, true);
      else if (code === 'ArrowRight' || code === 'KeyD') move(1, 0, true);
      else if (code === 'ArrowDown' || code === 'KeyS') move(0, 1, true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return;
      const code = e.code;
      if (code === 'KeyP') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (gRef.current.status !== 'playing') return;

      if (
        code === 'ArrowLeft' ||
        code === 'KeyA' ||
        code === 'ArrowRight' ||
        code === 'KeyD' ||
        code === 'ArrowDown' ||
        code === 'KeyS'
      ) {
        e.preventDefault();
        if (heldKey === code) return;
        clearRepeat();
        heldKey = code;
        runDir(code);
        repeatTimer = window.setTimeout(() => {
          repeatInterval = window.setInterval(() => runDir(code), 55);
        }, 150);
        return;
      }
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'KeyX') {
        e.preventDefault();
        rotate(1);
      } else if (code === 'KeyZ') {
        e.preventDefault();
        rotate(-1);
      } else if (code === 'Space') {
        e.preventDefault();
        hardDrop();
      } else if (code === 'KeyC' || code === 'ShiftLeft' || code === 'ShiftRight') {
        e.preventDefault();
        holdPiece();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === heldKey) clearRepeat();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      clearRepeat();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [move, rotate, hardDrop, holdPiece, togglePause]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const draw = (now: number) => {
      raf = window.requestAnimationFrame(draw);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      const g = gRef.current;
      if (g.status === 'playing') {
        const dropInterval = Math.max(0.09, 0.8 - (g.level - 1) * 0.065);
        g.dropAcc += dt;
        if (g.dropAcc >= dropInterval) {
          g.dropAcc = 0;
          move(0, 1, false);
        }
      }

      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#0f141c';
      ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

      // Sel papan gelap berbevel halus (frame_07)
      for (let r = 0; r < ROWS; r++) {
        for (let col = 0; col < COLS; col++) {
          ctx.fillStyle = '#18202c';
          ctx.fillRect(col * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
          ctx.fillStyle = '#1f2938';
          ctx.fillRect(col * CELL + 1, r * CELL + 1, CELL - 2, 2);
        }
      }

      for (let r = 0; r < ROWS; r++) {
        for (let col = 0; col < COLS; col++) {
          const cell = g.board[r][col];
          if (cell) drawBlock(ctx, col * CELL, r * CELL, CELL, cell);
        }
      }

      if (g.active) {
        const p = g.active;
        const mat = getMatrix(p);
        let gy = p.y;
        while (!collides(p, 0, gy - p.y + 1)) gy += 1;

        for (let ry = 0; ry < mat.length; ry++) {
          for (let rx = 0; rx < mat[ry].length; rx++) {
            if (!mat[ry][rx]) continue;
            if (gy + ry >= 0) drawBlock(ctx, (p.x + rx) * CELL, (gy + ry) * CELL, CELL, p.type, 0.25);
          }
        }
        for (let ry = 0; ry < mat.length; ry++) {
          for (let rx = 0; rx < mat[ry].length; rx++) {
            if (!mat[ry][rx]) continue;
            if (p.y + ry >= 0) drawBlock(ctx, (p.x + rx) * CELL, (p.y + ry) * CELL, CELL, p.type, 1);
          }
        }
      }
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [collides, move]);

  const holdActionRef = useRef<number | null>(null);
  const startHoldBtn = (fn: () => void) => {
    fn();
    if (holdActionRef.current) window.clearInterval(holdActionRef.current);
    holdActionRef.current = window.setInterval(fn, 95);
  };
  const stopHoldBtn = () => {
    if (holdActionRef.current) window.clearInterval(holdActionRef.current);
    holdActionRef.current = null;
  };
  useEffect(() => () => stopHoldBtn(), []);

  return (
    <Modal width="xl" variant="bare" backdrop="night" onClose={onClose} ariaLabel={giftConfig.arcade.title}>
      {/* Kabinet Arcade Kayu Espresso berbingkai terang (frame_07) */}
      <div className="mx-auto max-w-2xl rounded-[4px] border-[3px] border-parchment bg-[#4e382d] text-parchment shadow-[6px_6px_0_#0b090f]">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-ink bg-[#3b2920] px-3 py-2.5 sm:px-4">
          <div>
            <p className="font-silk text-[9px] text-parchment/80">FREE PLAY • TETRIS</p>
            <h2 className="font-pixel text-[11px] sm:text-xs text-[#fffaf0]">
              {giftConfig.arcade.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {(status === 'playing' || status === 'paused') && (
              <button
                type="button"
                onClick={togglePause}
                aria-label={status === 'paused' ? 'Lanjutkan permainan' : 'Jeda permainan'}
                className="pixel-btn gold !min-h-[44px] !px-3 text-[10px]"
              >
                {status === 'paused' ? 'Lanjut' : 'Jeda'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Kembali ke taman"
              className="pixel-btn !min-h-[44px] !px-3 text-[10px]"
            >
              Kembali ke taman
            </button>
          </div>
        </header>

        <div className="p-3 sm:p-5">
          <div className="flex flex-col items-center gap-4 rounded-[3px] border-[3px] border-ink bg-[#0d1118] p-3 sm:p-4 md:flex-row md:items-start md:justify-center">
            {/* Kolom Kiri: Simpan, Skor, Terbaik */}
            <div className="grid w-full max-w-[320px] grid-cols-3 gap-2 md:w-36 md:grid-cols-1">
              <MiniPiece type={holdType} label="SIMPAN (C)" />
              <div className="rounded-[2px] border-2 border-[#c9b497]/50 bg-[#12161d] p-2 text-center">
                <p className="font-silk text-[10px] text-gold">SKOR</p>
                <p className="font-vt text-2xl sm:text-3xl leading-none text-[#fffaf0]">{score}</p>
              </div>
              <div className="rounded-[2px] border-2 border-[#c9b497]/50 bg-[#12161d] p-2 text-center">
                <p className="font-silk text-[10px] text-gold">TERBAIK</p>
                <p className="font-vt text-2xl sm:text-3xl leading-none text-gold">{best}</p>
              </div>
            </div>

            {/* Papan Tetris 10x20 */}
            <div className="relative rounded-[2px] border-[3px] border-[#c9b497] bg-[#0f141c] p-1">
              <canvas
                ref={canvasRef}
                width={COLS * CELL}
                height={ROWS * CELL}
                aria-label="Papan permainan Tetris"
                className="pixelated block h-[min(52dvh,410px)] w-auto max-w-full"
              />

              {status !== 'playing' && (
                <div
                  aria-live="polite"
                  className="absolute inset-0 flex items-center justify-center bg-[#0d1118]/85 p-3"
                >
                  {status === 'ready' && (
                    <div className="pixel-panel w-full max-w-[230px] p-4 text-center text-ink">
                      <p className="font-pixel text-xs text-terracotta-dark">SIAP MAIN?</p>
                      <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                        Panah / WASD untuk gerak & putar, Spasi jatuh cepat, C simpan balok.
                      </p>
                      <button type="button" data-autofocus onClick={startGame} className="pixel-btn gold mt-4 w-full">
                        Mulai Main
                      </button>
                    </div>
                  )}
                  {status === 'paused' && (
                    <div className="pixel-panel w-full max-w-[210px] p-4 text-center text-ink">
                      <p className="font-pixel text-xs text-ink">JEDA</p>
                      <button type="button" data-autofocus onClick={togglePause} className="pixel-btn gold mt-4 w-full">
                        Lanjut
                      </button>
                    </div>
                  )}
                  {status === 'gameover' && (
                    <div className="pixel-panel w-full max-w-[250px] p-4 text-center text-ink">
                      <p className="font-pixel text-xs text-crimson">GAME OVER</p>
                      <div className="mt-3 grid grid-cols-2 gap-1.5 text-center">
                        <div className="border-2 border-ink bg-parchment-deep/70 p-1.5">
                          <p className="font-silk text-[9px] text-ink-soft">SKOR</p>
                          <p className="font-vt text-xl leading-none text-ink">{score}</p>
                        </div>
                        <div className="border-2 border-ink bg-parchment-deep/70 p-1.5">
                          <p className="font-silk text-[9px] text-ink-soft">BARIS</p>
                          <p className="font-vt text-xl leading-none text-ink">{lines}</p>
                        </div>
                        <div className="border-2 border-ink bg-parchment-deep/70 p-1.5">
                          <p className="font-silk text-[9px] text-ink-soft">LEVEL</p>
                          <p className="font-vt text-xl leading-none text-ink">{level}</p>
                        </div>
                        <div className="border-2 border-ink bg-parchment-deep/70 p-1.5">
                          <p className="font-silk text-[9px] text-ink-soft">WAKTU</p>
                          <p className="font-vt text-xl leading-none text-ink">{formatTime(elapsed)}</p>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-col gap-2">
                        <button type="button" data-autofocus onClick={startGame} className="pixel-btn gold w-full">
                          Main Lagi
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            gRef.current.status = 'ready';
                            setStatus('ready');
                          }}
                          className="pixel-btn w-full"
                        >
                          Menu Awal
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Kolom Kanan: Berikutnya, Level, Baris, Waktu */}
            <div className="grid w-full max-w-[320px] grid-cols-2 gap-2 md:w-36 md:grid-cols-1">
              <MiniPiece type={nextType} label="BERIKUTNYA" />
              <div className="rounded-[2px] border-2 border-[#c9b497]/50 bg-[#12161d] p-2 text-center">
                <p className="font-silk text-[10px] text-gold">WAKTU</p>
                <p className="font-vt text-2xl sm:text-3xl leading-none text-[#fffaf0]">
                  {formatTime(elapsed)}
                </p>
              </div>
              <div className="rounded-[2px] border-2 border-[#c9b497]/50 bg-[#12161d] p-2 text-center">
                <p className="font-silk text-[10px] text-gold">LEVEL</p>
                <p className="font-vt text-2xl sm:text-3xl leading-none text-[#fffaf0]">{level}</p>
              </div>
              <div className="rounded-[2px] border-2 border-[#c9b497]/50 bg-[#12161d] p-2 text-center">
                <p className="font-silk text-[10px] text-gold">BARIS</p>
                <p className="font-vt text-2xl sm:text-3xl leading-none text-[#fffaf0]">{lines}</p>
              </div>
            </div>
          </div>

          {/* Kontrol Sentuh di Panel Depan Kabinet Kayu */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-[2px] border-2 border-ink bg-[#694d3e] px-3 py-2.5">
            <button
              type="button"
              aria-label="Geser kiri"
              onPointerDown={() => startHoldBtn(() => move(-1, 0, true))}
              onPointerUp={stopHoldBtn}
              onPointerLeave={stopHoldBtn}
              onPointerCancel={stopHoldBtn}
              className="pixel-btn min-w-[48px]"
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Turun pelan"
              onPointerDown={() => startHoldBtn(() => move(0, 1, true))}
              onPointerUp={stopHoldBtn}
              onPointerLeave={stopHoldBtn}
              onPointerCancel={stopHoldBtn}
              className="pixel-btn min-w-[48px]"
            >
              ▼
            </button>
            <button
              type="button"
              aria-label="Geser kanan"
              onPointerDown={() => startHoldBtn(() => move(1, 0, true))}
              onPointerUp={stopHoldBtn}
              onPointerLeave={stopHoldBtn}
              onPointerCancel={stopHoldBtn}
              className="pixel-btn min-w-[48px]"
            >
              ▶
            </button>
            <button type="button" aria-label="Putar balok" onClick={() => rotate(1)} className="pixel-btn gold">
              Putar
            </button>
            <button type="button" aria-label="Jatuh cepat" onClick={hardDrop} className="pixel-btn primary">
              Jatuh
            </button>
            <button type="button" aria-label="Simpan balok" onClick={holdPiece} className="pixel-btn">
              Simpan
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
