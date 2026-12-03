// Race HUD: position and lap, the standings tower with rival moods, a minimap
// with the track's true shape, speed, and the nitro / damage / tyre meters.
import { VIEW_W as W, VIEW_H as H, MAX_SPEED, PAPER, GOLD, clamp, panel, label,
  shadowLabel, meterBar, formatTime, formatGap } from './config.js';
import { raceOrder, playerPlace } from './physics.js';
import { MOODS } from './rivals.js';

export function drawRaceHud(ctx, race) {
  drawPositionPanel(ctx, race);
  drawStandingsTower(ctx, race);
  drawMinimap(ctx, race, 26, 168, 196, 138);
  drawMeters(ctx, race);
  drawSpeedometer(ctx, race);
  drawRaceBanner(ctx, race);
}

function drawPositionPanel(ctx, race) {
  const place = playerPlace(race);
  const lap = clamp(Math.floor(race.player.dist / race.world.length) + 1, 1, race.track.laps);
  panel(ctx, 22, 20, 218, 136);
  label(ctx, 'POSITION', 40, 48, 13, '#9fc6d8', 'left', 800);
  shadowLabel(ctx, `${place}`, 40, 108, 62, GOLD, 'left', 900);
  label(ctx, `/ ${race.rivals.length + 1}`, 92, 108, 24, PAPER, 'left', 800);
  label(ctx, `LAP ${lap}/${race.track.laps}`, 150, 66, 21, PAPER, 'left', 900);
  label(ctx, formatTime(race.time), 150, 94, 17, '#cfe8f2', 'left', 700);
  label(ctx, race.track.name, 40, 138, 15, '#ffd98a', 'left', 800);
  const weather = race.track.weather === 'rain' ? 'RAIN' : race.track.weather === 'fog' ? 'FOG' : race.track.sky.toUpperCase();
  label(ctx, weather, 222, 138, 13, '#9fc6d8', 'right', 800);
}

function drawStandingsTower(ctx, race) {
  const order = raceOrder(race);
  const leader = order[0];
  const x = W - 252, y = 20, w = 230, rowH = 27;
  panel(ctx, x, y, w, 34 + order.length * rowH);
  label(ctx, race.mode === 'championship' ? `CHAMPIONSHIP · ROUND ${race.round + 1}/12` : 'STANDINGS',
    x + 14, y + 23, 12.5, '#9fc6d8', 'left', 800);
  order.forEach((entry, i) => {
    const ry = y + 34 + i * rowH;
    if (entry.you) {
      ctx.fillStyle = 'rgba(242,182,60,0.22)';
      ctx.fillRect(x + 4, ry + 2, w - 8, rowH - 3);
    }
    label(ctx, `${i + 1}`, x + 16, ry + 19, 15, entry.you ? GOLD : PAPER, 'left', 900);
    label(ctx, entry.short, x + 42, ry + 19, 15, entry.you ? GOLD : PAPER, 'left', 800);
    label(ctx, i === 0 ? 'LEADER' : (entry.finished ? 'FIN' : formatGap(-(leader.dist - entry.dist) / MAX_SPEED)),
      x + w - 14, ry + 19, 13, '#cfe8f2', 'right', 700);
    if (entry.mood && i > 0) {
      const mood = MOODS[entry.mood];
      label(ctx, mood.label, x + 118, ry + 19, 10.5, mood.color, 'left', 800);
    }
  });
}

function mapPointAt(map, frac, x, y, w, h) {
  const pts = map.map(([px, py]) => [x + px * w, y + py * h]);
  let total = 0;
  const lens = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    total += len; return len;
  });
  let target = ((frac % 1) + 1) % 1 * total;
  for (let i = 0; i < pts.length; i++) {
    if (target <= lens[i]) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const f = lens[i] === 0 ? 0 : target / lens[i];
      return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    }
    target -= lens[i];
  }
  return pts[0];
}

export function drawTrackOutline(ctx, track, x, y, w, h, lineWidth = 7, color = '#e8e3d5') {
  ctx.strokeStyle = 'rgba(10,26,38,0.85)';
  ctx.lineWidth = lineWidth + 5; ctx.lineJoin = 'round';
  ctx.beginPath();
  track.map.forEach(([px, py], i) => {
    const sx = x + px * w, sy = y + py * h;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = lineWidth;
  ctx.stroke();
  const [sx, sy] = mapPointAt(track.map, 0, x, y, w, h);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(sx, sy, lineWidth * 0.85, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#10202e'; ctx.lineWidth = 2; ctx.stroke();
}

function drawMinimap(ctx, race, x, y, w, h) {
  panel(ctx, x - 6, y - 6, w + 12, h + 12, 'rgba(10,26,38,0.62)');
  drawTrackOutline(ctx, race.track, x, y, w, h, 6);
  for (const r of race.rivals) {
    const frac = (r.dist % race.world.length) / race.world.length;
    const [dx, dy] = mapPointAt(race.track.map, frac, x, y, w, h);
    ctx.fillStyle = r.color;
    ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  const pFrac = (race.player.dist % race.world.length) / race.world.length;
  const [px, py] = mapPointAt(race.track.map, pFrac, x, y, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px, py, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e07840'; ctx.lineWidth = 3; ctx.stroke();
}

function drawMeters(ctx, race) {
  const p = race.player;
  const x = 26, y = H - 126, w = 238;
  panel(ctx, x - 8, y - 26, w + 16, 128);
  label(ctx, 'NITRO', x, y, 12, '#85c1e9', 'left', 800);
  if (p.drafting) label(ctx, 'DRAFTING +', x + w, y, 12, '#82e0aa', 'right', 900);
  meterBar(ctx, x, y + 7, w, 13, p.nitro / p.nitroCap, p.nitroOn ? '#aed6f1' : '#3498db');
  label(ctx, 'DAMAGE', x, y + 44, 12, '#ec7063', 'left', 800);
  label(ctx, `${Math.round(p.damage)}%`, x + w, y + 44, 12, PAPER, 'right', 800);
  meterBar(ctx, x, y + 51, w, 11, p.damage / 100, p.damage > 65 ? '#e74c3c' : '#e67e22');
  label(ctx, `TYRES · ${race.stats.tyre.name.toUpperCase()}`, x, y + 84, 12, '#f5cba7', 'left', 800);
  label(ctx, p.tyreWear > 0.8 ? 'WORN!' : `${Math.round((1 - p.tyreWear) * 100)}%`, x + w, y + 84, 12,
    p.tyreWear > 0.8 ? '#e74c3c' : PAPER, 'right', 800);
  meterBar(ctx, x, y + 91, w, 11, 1 - p.tyreWear, p.tyreWear > 0.8 ? '#e74c3c' : '#f2b63c');
}

function drawSpeedometer(ctx, race) {
  const kmh = Math.round((race.player.speed / MAX_SPEED) * 252);
  const gear = clamp(1 + Math.floor((race.player.speed / MAX_SPEED) * 6), 1, 6);
  panel(ctx, W - 252, H - 146, 230, 126);
  label(ctx, `GEAR ${gear}`, W - 238, H - 116, 15, GOLD, 'left', 900);
  label(ctx, race.player.drifting ? 'DRIFT!' : race.player.nitroOn ? 'NITRO!' : '',
    W - 36, H - 116, 16, race.player.drifting ? '#f5b7e8' : '#85c1e9', 'right', 900);
  shadowLabel(ctx, `${kmh}`, W - 118, H - 52, 60, PAPER, 'right', 900);
  label(ctx, 'km/h', W - 104, H - 52, 18, '#9fc6d8', 'left', 800);
  meterBar(ctx, W - 238, H - 40, 202, 9, race.player.speed / (MAX_SPEED * 1.25), '#e07840');
}

function drawRaceBanner(ctx, race) {
  if (race.state === 'countdown') {
    const n = Math.ceil(race.countdown);
    const text = race.countdown > 0.15 ? String(Math.min(3, n)) : 'GO!';
    ctx.fillStyle = 'rgba(10,26,38,0.35)';
    ctx.fillRect(0, H * 0.3, W, 150);
    shadowLabel(ctx, text, W / 2, H * 0.3 + 108, 104, text === 'GO!' ? '#82e0aa' : GOLD, 'center', 900);
    label(ctx, `${race.track.name} · ${race.track.laps} laps · ${race.track.blurb}`,
      W / 2, H * 0.3 + 140, 17, PAPER, 'center', 700);
    return;
  }
  if (race.messageTimer > 0 && race.message) {
    const alpha = clamp(race.messageTimer, 0, 1);
    ctx.globalAlpha = alpha;
    shadowLabel(ctx, race.message, W / 2, 128, 40, GOLD, 'center', 900);
    ctx.globalAlpha = 1;
  }
  if (race.player.drafting && race.state === 'racing') {
    label(ctx, 'SLIPSTREAM — nitro charging', W / 2, H - 196, 16, '#82e0aa', 'center', 900);
  }
}

export function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(6,16,26,0.72)';
  ctx.fillRect(0, 0, W, H);
  shadowLabel(ctx, 'PAUSED', W / 2, H / 2 - 30, 58, PAPER, 'center', 900);
  label(ctx, 'P resume · R restart race · Q quit to harbour', W / 2, H / 2 + 22, 19, '#cfe8f2', 'center', 700);
}
