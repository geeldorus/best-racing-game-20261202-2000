// Copper Harbour GP — shared constants, palette and small drawing helpers.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SEG_LEN = 200;          // world units per road segment
export const RUMBLE = 3;             // segments per rumble-strip band
export const ROAD_W = 2100;          // half-width of the road in world units
export const CAM_H = 1150;
export const CAM_DEPTH = 0.84;
export const PLAYER_Z = CAM_H * CAM_DEPTH;
export const DRAW_DIST = 190;        // segments drawn ahead
export const FOG_DENSITY = 4.2;
export const MAX_SPEED = SEG_LEN * 62;   // world units per second at full chat
export const CENTRIFUGAL = 0.31;
export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4];
export const PLAYER_NAME = 'Juno Vale';
export const PLAYER_SHORT = 'JUNO';

export const INK = '#10202e';
export const PAPER = '#fff6e3';
export const COPPER = '#e07840';
export const COPPER_DARK = '#9c4a24';
export const TEAL = '#14707a';
export const GOLD = '#f2b63c';

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function overlap(x1, w1, x2, w2, pct = 1) {
  const h1 = (w1 * pct) / 2, h2 = (w2 * pct) / 2;
  return !(x1 + h1 < x2 - h2 || x1 - h1 > x2 + h2);
}
export function formatTime(sec) {
  if (!isFinite(sec) || sec == null) return '--:--.-';
  const m = Math.floor(sec / 60), s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
export function formatGap(sec) {
  if (Math.abs(sec) < 0.05) return '—';
  return (sec > 0 ? '+' : '') + sec.toFixed(1);
}
// Deterministic pseudo-random from a seed, so scenery is stable per track.
export function seededRandom(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function panel(ctx, x, y, w, h, fill = 'rgba(10,26,38,0.82)', edge = 'rgba(255,246,227,0.35)') {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke();
}
export function label(ctx, text, x, y, size = 16, color = PAPER, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Avenir Next", "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
export function shadowLabel(ctx, text, x, y, size = 16, color = PAPER, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px "Avenir Next", "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(5,15,24,0.75)';
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
export function meterBar(ctx, x, y, w, h, frac, color, back = 'rgba(255,255,255,0.18)') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back; ctx.fill();
  const fw = clamp(frac, 0, 1) * w;
  if (fw > 2) { roundRect(ctx, x, y, fw, h, h / 2); ctx.fillStyle = color; ctx.fill(); }
}
