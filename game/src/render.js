// Pseudo-3D harbour road renderer: projected segments, rumble strips, the
// chequered start line and gantry, code-drawn scenery, rival cars with mood
// tags, weather, headlights and speed you can see in the frame.
import { VIEW_W as W, VIEW_H as H, SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, PLAYER_Z,
  DRAW_DIST, FOG_DENSITY, clamp, lerp, roundRect, label } from './config.js';
import { findSegment, wrapZ } from './world.js';
import { MOODS } from './rivals.js';

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + (p.screen.scale * p.camera.x * W) / 2);
  p.screen.y = Math.round(H / 2 - (p.screen.scale * p.camera.y * H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * W) / 2);
}
function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}
function fogAmount(distanceFrac, weather) {
  const density = weather === 'fog' ? FOG_DENSITY * 2.4 : FOG_DENSITY;
  return 1 - Math.exp(-density * distanceFrac * distanceFrac * 2.2);
}

export function drawHarbourSky(ctx, race, skyOffset) {
  const pal = race.track.pal;
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  grad.addColorStop(0, pal.skyTop); grad.addColorStop(1, pal.skyBot);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  const night = race.track.sky === 'night' || race.track.sky === 'storm';
  // Sun or moon, low over the harbour.
  const sunX = W * 0.72 - (skyOffset * 18) % 240, sunY = night ? 92 : 150;
  ctx.fillStyle = night ? '#f4f1de' : '#ffd98a';
  ctx.beginPath(); ctx.arc(sunX, sunY, night ? 30 : 44, 0, Math.PI * 2); ctx.fill();
  if (!night) {
    ctx.fillStyle = 'rgba(255,190,90,0.35)';
    ctx.beginPath(); ctx.arc(sunX, sunY, 74, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(sunX + 16, sunY - 8, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173 + 41) % W, sy = (i * 67 + 13) % 240;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }
  // Clouds drifting with the corners.
  ctx.fillStyle = night ? 'rgba(30,45,65,0.8)' : 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 7; i++) {
    const cx = (((i * 331 - skyOffset * 46) % (W + 320)) + W + 320) % (W + 320) - 160;
    const cy = 52 + (i % 3) * 44;
    for (const [ox, oy, r] of [[0, 0, 42], [38, 6, 32], [-38, 8, 30], [8, -14, 30]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.5, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawFarShore(ctx, race, skyOffset);
}

function drawFarShore(ctx, race, skyOffset) {
  const pal = race.track.pal;
  const horizon = H * 0.5;
  ctx.fillStyle = pal.far;
  // Rolling headland silhouette, parallax against the road curves.
  ctx.beginPath(); ctx.moveTo(0, horizon);
  for (let x = 0; x <= W; x += 32) {
    const y = horizon - 46 - Math.sin((x + skyOffset * 90) * 0.006) * 34
      - Math.sin((x + skyOffset * 90) * 0.017) * 14;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, horizon); ctx.closePath(); ctx.fill();
  // Harbour skyline: cranes, masts and lit windows along the shore.
  const off = -((skyOffset * 150) % 180);
  for (let i = -1; i < 9; i++) {
    const x = off + i * 180, base = horizon - 8;
    ctx.fillStyle = pal.far;
    ctx.fillRect(x + 18, base - 74, 34, 74);
    ctx.fillRect(x + 96, base - 52, 46, 52);
    ctx.strokeStyle = pal.far; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 70, base); ctx.lineTo(x + 70, base - 96); ctx.lineTo(x + 128, base - 96);
    ctx.moveTo(x + 70, base - 96); ctx.lineTo(x + 34, base - 60);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 118, base - 96); ctx.lineTo(x + 118, base - 66); ctx.stroke();
    ctx.fillStyle = race.track.sky === 'day' ? 'rgba(255,255,255,0.5)' : '#ffd98a';
    for (let wy = 0; wy < 4; wy++) for (let wx = 0; wx < 3; wx++)
      if ((i * 7 + wy * 3 + wx) % 3 !== 0) ctx.fillRect(x + 24 + wx * 10, base - 64 + wy * 15, 5, 7);
  }
  // Sea glints either side of the road's vanishing point.
  ctx.fillStyle = 'rgba(120,200,230,0.20)';
  ctx.fillRect(0, horizon - 4, W, 10);
}

export function drawRaceWorld(ctx, race, skyOffset) {
  const { segments, length } = race.world;
  const pal = race.track.pal;
  const position = wrapZ(race.player.dist, length);
  const base = findSegment(segments, position);
  const basePct = (position % SEG_LEN) / SEG_LEN;
  const playerSeg = findSegment(segments, wrapZ(position + PLAYER_Z, length));
  const playerPct = ((position + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = lerp(playerSeg.p1.world.y, playerSeg.p2.world.y, playerPct);
  const drawDist = race.track.weather === 'fog' ? 120 : DRAW_DIST;
  let maxY = H, x = 0, dx = -(base.curve * basePct);

  drawHarbourSky(ctx, race, skyOffset);
  for (let n = 0; n < drawDist; n++) {
    const seg = segments[(base.index + n) % segments.length];
    seg.looped = seg.index < base.index;
    seg.fog = fogAmount(n / drawDist, race.track.weather);
    seg.clip = maxY;
    project(seg.p1, race.player.x * ROAD_W - x, CAM_H + playerY, position - (seg.looped ? length : 0));
    project(seg.p2, race.player.x * ROAD_W - x - dx, CAM_H + playerY, position - (seg.looped ? length : 0));
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    drawRoadSegment(ctx, seg, pal, race);
    maxY = seg.p1.screen.y;
  }
  // Sprites and cars back-to-front so near ones overlap far ones.
  for (let n = drawDist - 1; n >= 0; n--) {
    const seg = segments[(base.index + n) % segments.length];
    if (!seg.p1.screen.scale) continue;
    for (const sprite of seg.sprites) drawScenerySprite(ctx, seg, sprite, race);
    if (seg.pickup && !race.takenPickups.has(`${Math.floor(race.player.dist / length)}:${seg.index}`))
      drawPickup(ctx, seg, race);
    if (seg.gantry) drawGantry(ctx, seg, race);
  }
  drawRivalCars(ctx, race, base);
  drawParticles(ctx, race);
  drawPlayerCar(ctx, race);
  drawWeatherOverlay(ctx, race);
}

function drawRoadSegment(ctx, seg, pal, race) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const ground = seg.band ? pal.groundA : pal.groundB;
  ctx.fillStyle = ground;
  ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  const r1 = p1.w / 7, r2 = p2.w / 7;
  const rumble = seg.band ? pal.rumbleA : pal.rumbleB;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, rumble);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, rumble);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
    seg.startLine ? '#e8e3d5' : (seg.band ? pal.roadA : pal.roadB));
  if (seg.startLine) drawChequerBand(ctx, p1, p2);
  else if (seg.band) {
    const lw1 = Math.max(1, p1.w / 42), lw2 = Math.max(1, p2.w / 42);
    for (const laneX of [-0.34, 0.34]) {
      polygon(ctx, p1.x + p1.w * laneX - lw1, p1.y, p1.x + p1.w * laneX + lw1, p1.y,
        p2.x + p2.w * laneX + lw2, p2.y, p2.x + p2.w * laneX - lw2, p2.y, pal.lane);
    }
  }
  if (seg.fog > 0.02) {
    ctx.fillStyle = race.track.weather === 'fog'
      ? `rgba(216,226,226,${seg.fog * 0.92})`
      : `rgba(${race.track.sky === 'night' ? '13,27,46' : '190,215,235'},${seg.fog * 0.55})`;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  }
}

function drawChequerBand(ctx, p1, p2) {
  const cols = 10;
  for (let c = 0; c < cols; c++) {
    if (c % 2) continue;
    const f0 = -1 + (2 * c) / cols, f1 = -1 + (2 * (c + 1)) / cols;
    polygon(ctx, p1.x + p1.w * f0, p1.y, p1.x + p1.w * f1, p1.y,
      p2.x + p2.w * f1, p2.y, p2.x + p2.w * f0, p2.y, '#14181f');
  }
}

function spriteScreenPos(seg, offset) {
  const scale = seg.p1.screen.scale;
  return {
    x: seg.p1.screen.x + (scale * offset * ROAD_W * W) / 2,
    y: seg.p1.screen.y,
    w: seg.p1.screen.w,
  };
}

function drawScenerySprite(ctx, seg, sprite, race) {
  const pos = spriteScreenPos(seg, sprite.offset);
  const size = pos.w * sprite.scale;
  if (size < 3 || pos.x < -size * 2 || pos.x > W + size * 2) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, seg.clip); ctx.clip();
  ctx.globalAlpha = clamp(1 - seg.fog * 0.75, 0.12, 1);
  const dark = race.track.sky === 'night' || race.track.sky === 'storm';
  drawSpriteKind(ctx, sprite, pos.x, pos.y, size, dark, race.time);
  ctx.restore();
}

function drawSpriteKind(ctx, sprite, x, y, s, dark, time) {
  const trunk = dark ? '#2c2118' : '#6b4a2f';
  switch (sprite.kind) {
    case 'lantern': {
      ctx.strokeStyle = dark ? '#1c2733' : '#33424f'; ctx.lineWidth = Math.max(1, s * 0.035);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s * 1.25); ctx.stroke();
      const glow = ctx.createRadialGradient(x, y - s * 1.32, 1, x, y - s * 1.32, s * 0.42);
      glow.addColorStop(0, 'rgba(255,205,110,0.95)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y - s * 1.32, s * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2994a';
      ctx.beginPath(); ctx.ellipse(x, y - s * 1.32, s * 0.13, s * 0.18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c0392b'; ctx.fillRect(x - s * 0.13, y - s * 1.36, s * 0.26, s * 0.035);
      break;
    }
    case 'lighthouse': {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#c0392b' : '#f4f1de';
        const wTop = s * (0.34 - i * 0.028), wBot = s * (0.37 - i * 0.028);
        polygon(ctx, x - wBot, y - i * s * 0.34, x + wBot, y - i * s * 0.34,
          x + wTop, y - (i + 1) * s * 0.34, x - wTop, y - (i + 1) * s * 0.34, ctx.fillStyle);
      }
      ctx.fillStyle = '#22303c'; ctx.fillRect(x - s * 0.2, y - s * 1.92, s * 0.4, s * 0.24);
      ctx.fillStyle = '#ffd98a'; ctx.fillRect(x - s * 0.12, y - s * 1.87, s * 0.24, s * 0.15);
      ctx.fillStyle = 'rgba(255,217,138,0.28)';
      ctx.beginPath(); ctx.moveTo(x, y - s * 1.8);
      ctx.lineTo(x + s * 2.4, y - s * 2.15); ctx.lineTo(x + s * 2.4, y - s * 1.35);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'crane': {
      ctx.strokeStyle = dark ? '#31465a' : '#b7791f'; ctx.lineWidth = Math.max(1.5, s * 0.07);
      ctx.beginPath();
      ctx.moveTo(x - s * 0.3, y); ctx.lineTo(x - s * 0.18, y - s * 1.7);
      ctx.lineTo(x + s * 1.05, y - s * 1.7);
      ctx.moveTo(x + s * 0.3, y); ctx.lineTo(x - s * 0.18, y - s * 1.7);
      ctx.moveTo(x + s * 0.8, y - s * 1.7); ctx.lineTo(x + s * 0.8, y - s * 1.05);
      ctx.stroke();
      ctx.fillStyle = ['#c0392b', '#2471a3', '#16a085'][Math.floor(sprite.seed * 3) % 3];
      ctx.fillRect(x + s * 0.52, y - s * 1.05, s * 0.56, s * 0.3);
      break;
    }
    case 'container': {
      const colors = ['#c0392b', '#2471a3', '#16a085', '#d4ac0d'];
      for (let i = 0; i < 2; i++) {
        ctx.fillStyle = colors[Math.floor(sprite.seed * 4 + i) % 4];
        ctx.fillRect(x - s * 0.55, y - (i + 1) * s * 0.34, s * 1.1, s * 0.32);
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1;
        for (let r = 1; r < 6; r++) {
          ctx.beginPath();
          ctx.moveTo(x - s * 0.55 + r * s * 0.18, y - (i + 1) * s * 0.34);
          ctx.lineTo(x - s * 0.55 + r * s * 0.18, y - i * s * 0.34);
          ctx.stroke();
        }
      }
      break;
    }
    case 'palm': {
      ctx.strokeStyle = trunk; ctx.lineWidth = Math.max(1.5, s * 0.06);
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + s * 0.12, y - s * 0.8, x + s * 0.34, y - s * 1.35); ctx.stroke();
      ctx.strokeStyle = dark ? '#1e5631' : '#229954'; ctx.lineWidth = Math.max(1.5, s * 0.045);
      for (let i = 0; i < 7; i++) {
        const a = -0.25 - i * 0.42;
        ctx.beginPath(); ctx.moveTo(x + s * 0.34, y - s * 1.35);
        ctx.quadraticCurveTo(x + s * 0.34 + Math.cos(a) * s * 0.55, y - s * 1.35 + Math.sin(a) * s * 0.4 - s * 0.18,
          x + s * 0.34 + Math.cos(a) * s * 0.85, y - s * 1.35 + Math.sin(a) * s * 0.55 + s * 0.16);
        ctx.stroke();
      }
      break;
    }
    case 'pine': case 'tree': {
      ctx.fillStyle = trunk; ctx.fillRect(x - s * 0.05, y - s * 0.4, s * 0.1, s * 0.4);
      ctx.fillStyle = dark ? '#17402a' : '#1e7a46';
      if (sprite.kind === 'pine') {
        for (let i = 0; i < 3; i++) {
          const wdt = s * (0.52 - i * 0.13), base = y - s * (0.3 + i * 0.42);
          ctx.beginPath(); ctx.moveTo(x - wdt, base); ctx.lineTo(x + wdt, base);
          ctx.lineTo(x, base - s * 0.62); ctx.closePath(); ctx.fill();
        }
      } else {
        for (const [ox, oy, r] of [[0, -0.95, 0.5], [-0.34, -0.7, 0.36], [0.34, -0.7, 0.36]]) {
          ctx.beginPath(); ctx.arc(x + ox * s, y + oy * s, r * s, 0, Math.PI * 2); ctx.fill();
        }
      }
      break;
    }
    case 'windmill': {
      ctx.fillStyle = dark ? '#4a4238' : '#e8dcc0';
      polygon(ctx, x - s * 0.3, y, x + s * 0.3, y, x + s * 0.16, y - s * 1.35, x - s * 0.16, y - s * 1.35, ctx.fillStyle);
      ctx.fillStyle = '#922b21';
      ctx.beginPath(); ctx.moveTo(x - s * 0.24, y - s * 1.35); ctx.lineTo(x + s * 0.24, y - s * 1.35);
      ctx.lineTo(x, y - s * 1.68); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = dark ? '#6b5d4f' : '#7a5c3e'; ctx.lineWidth = Math.max(1.5, s * 0.05);
      const spin = time * 0.7 + sprite.seed * 6;
      for (let i = 0; i < 4; i++) {
        const a = spin + (i * Math.PI) / 2;
        ctx.beginPath(); ctx.moveTo(x, y - s * 1.42);
        ctx.lineTo(x + Math.cos(a) * s * 0.72, y - s * 1.42 + Math.sin(a) * s * 0.72); ctx.stroke();
      }
      break;
    }
    case 'building': case 'awning': case 'cabin': case 'barn': {
      const hgt = sprite.kind === 'building' ? 1.5 + sprite.seed : 0.75;
      const wdt = sprite.kind === 'building' ? 0.85 : 1.05;
      ctx.fillStyle = dark ? '#2a3547' : ['#c98a5e', '#a8b8c8', '#d9b48a', '#9db89a'][Math.floor(sprite.seed * 4) % 4];
      ctx.fillRect(x - s * wdt / 2, y - s * hgt, s * wdt, s * hgt);
      ctx.fillStyle = dark ? '#1c2733' : '#7a4a3a';
      ctx.beginPath(); ctx.moveTo(x - s * (wdt / 2 + 0.08), y - s * hgt);
      ctx.lineTo(x + s * (wdt / 2 + 0.08), y - s * hgt); ctx.lineTo(x, y - s * (hgt + 0.3));
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = dark ? '#ffd98a' : 'rgba(255,255,255,0.75)';
      const rows = sprite.kind === 'building' ? 5 : 2;
      for (let r = 0; r < rows; r++) for (let c = 0; c < 3; c++)
        if ((r * 3 + c + Math.floor(sprite.seed * 9)) % 3 !== 0)
          ctx.fillRect(x - s * wdt / 2 + s * (0.12 + c * 0.26), y - s * hgt + s * (0.16 + r * 0.27), s * 0.14, s * 0.17);
      if (sprite.kind === 'awning') {
        ctx.fillStyle = '#c0392b';
        polygon(ctx, x - s * 0.62, y - s * 0.42, x + s * 0.62, y - s * 0.42,
          x + s * 0.5, y - s * 0.62, x - s * 0.5, y - s * 0.62, ctx.fillStyle);
      }
      break;
    }
    case 'cliff': case 'rock': {
      ctx.fillStyle = dark ? '#3a3f4a' : '#8d7d68';
      ctx.beginPath();
      ctx.moveTo(x - s * 0.75, y); ctx.lineTo(x - s * 0.4, y - s * 1.15);
      ctx.lineTo(x + s * 0.15, y - s * 1.45); ctx.lineTo(x + s * 0.7, y - s * 0.6);
      ctx.lineTo(x + s * 0.8, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.moveTo(x - s * 0.4, y - s * 1.15); ctx.lineTo(x + s * 0.15, y - s * 1.45);
      ctx.lineTo(x + s * 0.2, y); ctx.lineTo(x - s * 0.25, y); ctx.closePath(); ctx.fill();
      break;
    }
    case 'mast': {
      ctx.strokeStyle = trunk; ctx.lineWidth = Math.max(1.5, s * 0.04);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s * 1.6); ctx.stroke();
      ctx.fillStyle = dark ? '#8a94a6' : '#f4f1de';
      ctx.beginPath(); ctx.moveTo(x, y - s * 1.55); ctx.lineTo(x, y - s * 0.55);
      ctx.lineTo(x + s * 0.55, y - s * 0.55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a4a3a';
      polygon(ctx, x - s * 0.5, y - s * 0.18, x + s * 0.6, y - s * 0.18,
        x + s * 0.42, y, x - s * 0.34, y, ctx.fillStyle);
      break;
    }
    case 'umbrella': {
      ctx.strokeStyle = trunk; ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s * 0.8); ctx.stroke();
      ctx.fillStyle = ['#e74c3c', '#f2b63c', '#16a085'][Math.floor(sprite.seed * 3) % 3];
      ctx.beginPath(); ctx.arc(x, y - s * 0.8, s * 0.55, Math.PI, 0); ctx.closePath(); ctx.fill();
      break;
    }
    case 'grandstand': {
      ctx.fillStyle = dark ? '#2a3547' : '#5d7a96';
      ctx.fillRect(x - s * 1.15, y - s * 0.95, s * 2.3, s * 0.95);
      ctx.fillStyle = '#c0392b';
      polygon(ctx, x - s * 1.3, y - s * 0.95, x + s * 1.3, y - s * 0.95,
        x + s * 1.05, y - s * 1.28, x - s * 1.05, y - s * 1.28, ctx.fillStyle);
      const crowd = ['#f2b63c', '#ec7063', '#82e0aa', '#f4f1de', '#85c1e9'];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 22; c++) {
        ctx.fillStyle = crowd[(r * 7 + c * 3) % crowd.length];
        ctx.fillRect(x - s * 1.05 + c * s * 0.098, y - s * 0.88 + r * s * 0.17, s * 0.06, s * 0.1);
      }
      break;
    }
    case 'brakeboard': {
      ctx.fillStyle = '#22303c'; ctx.fillRect(x - s * 0.03, y - s * 0.62, s * 0.06, s * 0.62);
      ctx.fillStyle = '#f2b63c';
      roundRect(ctx, x - s * 0.34, y - s * 1.12, s * 0.68, s * 0.52, s * 0.06); ctx.fill();
      ctx.strokeStyle = '#14181f'; ctx.lineWidth = Math.max(1, s * 0.03); ctx.stroke();
      if (s > 26) label(ctx, sprite.text || '80', x, y - s * 0.72, s * 0.34, '#14181f', 'center', 900);
      break;
    }
    default: { // sign
      ctx.fillStyle = '#33424f'; ctx.fillRect(x - s * 0.025, y - s * 0.7, s * 0.05, s * 0.7);
      ctx.fillStyle = '#14707a';
      roundRect(ctx, x - s * 0.3, y - s * 1.05, s * 0.6, s * 0.38, s * 0.05); ctx.fill();
      ctx.fillStyle = '#fff6e3';
      ctx.beginPath();
      ctx.moveTo(x - s * 0.16, y - s * 0.86); ctx.lineTo(x + s * 0.08, y - s * 0.86);
      ctx.lineTo(x + s * 0.08, y - s * 0.96); ctx.lineTo(x + s * 0.2, y - s * 0.86);
      ctx.lineTo(x + s * 0.08, y - s * 0.76); ctx.lineTo(x + s * 0.08, y - s * 0.86);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawPickup(ctx, seg, race) {
  const lane = seg.index % 3 === 0 ? -0.5 : seg.index % 3 === 1 ? 0 : 0.5;
  const pos = spriteScreenPos(seg, lane);
  const s = pos.w * 0.16;
  if (s < 4) return;
  const bob = Math.sin(race.time * 4 + seg.index) * s * 0.16;
  const y = pos.y - s * 1.15 + bob;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, seg.clip); ctx.clip();
  const glow = ctx.createRadialGradient(pos.x, y, 1, pos.x, y, s * 1.5);
  glow.addColorStop(0, seg.pickup === 'nitro' ? 'rgba(90,200,255,0.75)' : 'rgba(130,224,170,0.75)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(pos.x, y, s * 1.5, 0, Math.PI * 2); ctx.fill();
  if (seg.pickup === 'nitro') {
    ctx.fillStyle = '#2471a3';
    roundRect(ctx, pos.x - s * 0.32, y - s * 0.55, s * 0.64, s * 1.1, s * 0.18); ctx.fill();
    ctx.fillStyle = '#aed6f1'; ctx.fillRect(pos.x - s * 0.32, y - s * 0.12, s * 0.64, s * 0.24);
    label(ctx, 'N₂O', pos.x, y + s * 0.09, Math.max(8, s * 0.3), '#10202e', 'center', 900);
  } else {
    ctx.fillStyle = '#1e8449';
    ctx.beginPath(); ctx.arc(pos.x, y, s * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, s * 0.16); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pos.x - s * 0.28, y + s * 0.3); ctx.lineTo(pos.x + s * 0.22, y - s * 0.2);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(pos.x + s * 0.3, y - s * 0.3, s * 0.17, 0.6, 5.4); ctx.stroke();
  }
  ctx.restore();
}

function drawGantry(ctx, seg, race) {
  const p = seg.p1.screen;
  if (p.w < 24) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, seg.clip + p.w * 1.6); ctx.clip();
  const postW = Math.max(3, p.w * 0.045), topY = p.y - p.w * 1.02;
  ctx.fillStyle = '#22303c';
  ctx.fillRect(p.x - p.w - postW, topY, postW, p.y - topY);
  ctx.fillRect(p.x + p.w, topY, postW, p.y - topY);
  // Chequered banner with the harbour's name.
  const bannerH = p.w * 0.3;
  ctx.fillStyle = '#10202e';
  ctx.fillRect(p.x - p.w - postW, topY, (p.w + postW) * 2, bannerH);
  const sq = bannerH / 2;
  for (let i = 0; i < Math.floor(((p.w + postW) * 2) / sq); i++) {
    if (i % 2) continue;
    ctx.fillStyle = '#f4f1de';
    ctx.fillRect(p.x - p.w - postW + i * sq, topY, sq, sq);
    ctx.fillRect(p.x - p.w - postW + i * sq + sq, topY + sq, sq, sq);
  }
  ctx.fillStyle = 'rgba(16,32,46,0.88)';
  const textW = Math.min(p.w * 1.7, 620);
  ctx.fillRect(p.x - textW / 2, topY + bannerH * 0.18, textW, bannerH * 0.64);
  if (p.w > 90) label(ctx, race.track.name.toUpperCase() + '  ·  START / FINISH', p.x,
    topY + bannerH * 0.66, clamp(p.w * 0.085, 11, 30), '#ffd98a', 'center', 900);
  // Lanterns strung under the arch.
  for (let i = 0; i <= 8; i++) {
    const lx = p.x - p.w + (i / 8) * p.w * 2;
    const ly = topY + bannerH + Math.sin((i / 8) * Math.PI) * p.w * 0.07 + p.w * 0.05;
    ctx.fillStyle = i % 2 ? '#f2994a' : '#f2b63c';
    ctx.beginPath(); ctx.ellipse(lx, ly, Math.max(2, p.w * 0.022), Math.max(3, p.w * 0.032), 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawRivalCars(ctx, race, base) {
  const cars = [];
  for (const r of race.rivals) {
    const rel = r.dist - race.player.dist;
    if (rel < -700 || rel > DRAW_DIST * SEG_LEN * 0.92) continue;
    cars.push({ r, rel });
  }
  if (race.ghost) {
    const rel = race.ghost.dist - race.player.dist;
    if (rel > -700 && rel < DRAW_DIST * SEG_LEN * 0.92)
      cars.push({ r: { x: race.ghost.x, shape: 'coupe', color: '#aed6f1', accent: '#ffffff', short: 'GHOST', mood: null, spinTimer: 0 }, rel, ghost: true });
  }
  cars.sort((a, b) => b.rel - a.rel);
  for (const { r, rel, ghost } of cars) {
    const seg = findSegment(race.world.segments, wrapZ(race.player.dist + rel, race.world.length));
    const pct = (((race.player.dist + rel) % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN;
    const scale = lerp(seg.p1.screen.scale || 0, seg.p2.screen.scale || 0, pct);
    if (!scale) continue;
    const roadX = lerp(seg.p1.screen.x, seg.p2.screen.x, pct);
    const roadY = lerp(seg.p1.screen.y, seg.p2.screen.y, pct);
    const roadW = lerp(seg.p1.screen.w, seg.p2.screen.w, pct);
    const carW = roadW * 0.36;
    if (carW < 5) continue;
    const cx = roadX + r.x * roadW;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, seg.clip + carW); ctx.clip();
    ctx.globalAlpha = ghost ? 0.45 : clamp(1 - seg.fog * 0.7, 0.2, 1);
    const spin = r.spinTimer > 0 ? Math.sin(race.time * 16) * 0.5 : 0;
    drawRaceCar(ctx, cx, roadY, carW, r.shape, r.color, r.accent,
      { steer: spin, brake: r.mood === 'defending', alpha: ghost ? 0.6 : 1 });
    if (carW > 52 && !ghost && !race.hideTags) drawMoodTag(ctx, cx, roadY - carW * 0.52, r);
    if (ghost && carW > 52) label(ctx, 'GHOST', cx, roadY - carW * 0.46, 13, '#d6eaf8', 'center', 900);
    ctx.restore();
  }
}

function drawMoodTag(ctx, x, y, rival) {
  const mood = MOODS[rival.mood] || MOODS.cruising;
  const text = `${rival.short} · ${mood.label}`;
  ctx.font = '800 13px "Avenir Next", Arial, sans-serif';
  const w = ctx.measureText(text).width + 18;
  roundRect(ctx, x - w / 2, y - 15, w, 21, 10);
  ctx.fillStyle = 'rgba(10,26,38,0.82)'; ctx.fill();
  ctx.strokeStyle = mood.color; ctx.lineWidth = 1.5; ctx.stroke();
  label(ctx, text, x, y, 13, mood.color, 'center', 800);
}

function drawParticles(ctx, race) {
  for (const pt of race.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1) * 0.85;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlayerCar(ctx, race) {
  if (race.hidePlayerCar) return;
  const p = race.player;
  const bounce = Math.sin(race.time * 31) * (p.offRoad ? 4.5 : 1.1) * (p.speed / 12400);
  const carW = 372;
  const cx = W / 2 + (p.steerVis || 0) * 14;
  const cy = H - 26 + bounce;
  if (race.track.sky === 'night' || race.track.sky === 'storm') {
    // Headlight pool thrown up the road.
    const grad = ctx.createRadialGradient(cx, cy - 120, 30, cx, cy - 190, 430);
    grad.addColorStop(0, 'rgba(255,236,180,0.34)'); grad.addColorStop(1, 'rgba(255,236,180,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - 120, cy - 60); ctx.lineTo(cx - 330, cy - 430);
    ctx.lineTo(cx + 330, cy - 430); ctx.lineTo(cx + 120, cy - 60);
    ctx.closePath(); ctx.fill();
  }
  drawRaceCar(ctx, cx, cy, carW, race.stats.car.shape, race.stats.car.color, race.stats.car.accent,
    { steer: (p.steerVis || 0) * 0.14 + (p.drifting ? (p.steerVis || 0) * 0.22 : 0),
      brake: race.braking, nitro: p.nitroOn, damage: p.damage, time: race.time });
  if (p.nitroOn) drawSpeedLines(ctx, race.time);
}

function drawSpeedLines(ctx, time) {
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const y = ((i * 173 + time * 1500) % H);
    const x = side < 0 ? 18 + (i % 4) * 26 : W - 18 - (i % 4) * 26;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * 8, y + 64); ctx.stroke();
  }
}

function drawWeatherOverlay(ctx, race) {
  if (race.track.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,225,245,0.55)';
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 110; i++) {
      const x = (i * 137 + race.time * 620) % (W + 120) - 60;
      const y = (i * 211 + race.time * 980) % H;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 26);
    }
    ctx.stroke();
  }
  if (race.track.weather === 'fog') {
    const grad = ctx.createLinearGradient(0, H * 0.28, 0, H * 0.72);
    grad.addColorStop(0, 'rgba(216,226,226,0.55)');
    grad.addColorStop(1, 'rgba(216,226,226,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, H * 0.28, W, H * 0.44);
  }
  // Vignette keeps the eye on the road.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, H * 0.98);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(4,12,20,0.38)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

// A car from behind, told apart by silhouette: hatch, coupe, roadster,
// muscle, prototype and GT each get their own roofline, wing and stance.
export function drawRaceCar(ctx, cx, baseY, w, shape, color, accent, opts = {}) {
  const h = w * (shape === 'hatch' ? 0.46 : shape === 'muscle' ? 0.42 : 0.38);
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(opts.steer || 0);
  if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.02, w * 0.54, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  // Wheels
  ctx.fillStyle = '#14181f';
  const wheelW = w * 0.13, wheelH = h * 0.42;
  roundRect(ctx, -w / 2, -wheelH, wheelW, wheelH, wheelW * 0.3); ctx.fill();
  roundRect(ctx, w / 2 - wheelW, -wheelH, wheelW, wheelH, wheelW * 0.3); ctx.fill();
  ctx.fillStyle = '#3a424c';
  ctx.fillRect(-w / 2 + wheelW * 0.3, -wheelH * 0.72, wheelW * 0.4, wheelH * 0.5);
  ctx.fillRect(w / 2 - wheelW * 0.7, -wheelH * 0.72, wheelW * 0.4, wheelH * 0.5);
  // Body
  const bodyTop = -h * (shape === 'proto' ? 0.62 : 0.78);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, -h * 0.08);
  ctx.lineTo(-w * 0.5, -h * 0.42);
  ctx.quadraticCurveTo(-w * 0.5, bodyTop, -w * 0.34, bodyTop - h * 0.06);
  ctx.lineTo(w * 0.34, bodyTop - h * 0.06);
  ctx.quadraticCurveTo(w * 0.5, bodyTop, w * 0.5, -h * 0.42);
  ctx.lineTo(w * 0.5, -h * 0.08);
  ctx.quadraticCurveTo(w * 0.5, 0, w * 0.4, 0);
  ctx.lineTo(-w * 0.4, 0);
  ctx.quadraticCurveTo(-w * 0.5, 0, -w * 0.5, -h * 0.08);
  ctx.closePath(); ctx.fill();
  // Shading and centre stripe
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(-w * 0.5, -h * 0.46, w, h * 0.07);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(-w * 0.5, -h * 0.16, w, h * 0.16);
  ctx.fillStyle = accent;
  ctx.fillRect(-w * 0.055, bodyTop - h * 0.05, w * 0.11, h * 0.72);
  // Cabin by silhouette
  ctx.fillStyle = '#16232f';
  if (shape === 'roadster') {
    roundRect(ctx, -w * 0.3, bodyTop - h * 0.1, w * 0.6, h * 0.16, h * 0.07); ctx.fill();
    ctx.fillStyle = '#f2b63c';
    ctx.beginPath(); ctx.arc(0, bodyTop - h * 0.14, w * 0.085, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#10202e'; ctx.fillRect(-w * 0.085, bodyTop - h * 0.17, w * 0.17, h * 0.05);
  } else if (shape === 'proto') {
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, bodyTop); ctx.lineTo(-w * 0.11, bodyTop - h * 0.34);
    ctx.lineTo(w * 0.11, bodyTop - h * 0.34); ctx.lineTo(w * 0.2, bodyTop);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = color;
    ctx.fillRect(-w * 0.018, bodyTop - h * 0.52, w * 0.036, h * 0.42); // shark fin
  } else {
    const roofW = shape === 'hatch' ? 0.36 : shape === 'muscle' ? 0.34 : 0.3;
    const roofH = shape === 'hatch' ? 0.34 : 0.27;
    ctx.beginPath();
    ctx.moveTo(-w * (roofW + 0.07), bodyTop + h * 0.02);
    ctx.lineTo(-w * roofW, bodyTop - h * roofH);
    ctx.quadraticCurveTo(0, bodyTop - h * (roofH + 0.07), w * roofW, bodyTop - h * roofH);
    ctx.lineTo(w * (roofW + 0.07), bodyTop + h * 0.02);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(160,210,235,0.55)';
    ctx.fillRect(-w * roofW * 0.82, bodyTop - h * roofH * 0.92, w * roofW * 1.64, h * roofH * 0.5);
  }
  // Wing / spoiler
  ctx.fillStyle = '#1c2733';
  if (shape === 'proto' || shape === 'gt') {
    ctx.fillRect(-w * 0.52, bodyTop - h * 0.34, w * 1.04, h * 0.09);
    ctx.fillRect(-w * 0.3, bodyTop - h * 0.26, w * 0.05, h * 0.26);
    ctx.fillRect(w * 0.25, bodyTop - h * 0.26, w * 0.05, h * 0.26);
    ctx.fillStyle = accent;
    ctx.fillRect(-w * 0.52, bodyTop - h * 0.34, w * 1.04, h * 0.03);
  } else if (shape !== 'roadster') {
    ctx.fillRect(-w * 0.44, bodyTop - h * 0.1, w * 0.88, h * 0.06);
  }
  // Taillights
  const brakeGlow = opts.brake ? 1 : 0.55;
  ctx.fillStyle = `rgba(255,60,50,${brakeGlow})`;
  roundRect(ctx, -w * 0.46, -h * 0.4, w * 0.24, h * 0.1, h * 0.04); ctx.fill();
  roundRect(ctx, w * 0.22, -h * 0.4, w * 0.24, h * 0.1, h * 0.04); ctx.fill();
  if (opts.brake) {
    ctx.fillStyle = 'rgba(255,60,50,0.3)';
    ctx.beginPath(); ctx.ellipse(-w * 0.34, -h * 0.35, w * 0.2, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.34, -h * 0.35, w * 0.2, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Exhausts and nitro flames
  ctx.fillStyle = '#0d1117';
  ctx.beginPath(); ctx.arc(-w * 0.16, -h * 0.07, w * 0.035, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w * 0.16, -h * 0.07, w * 0.035, 0, Math.PI * 2); ctx.fill();
  if (opts.nitro) {
    for (const ex of [-0.16, 0.16]) {
      const flick = 0.8 + Math.sin((opts.time || 0) * 47 + ex * 20) * 0.25;
      const flame = ctx.createLinearGradient(0, -h * 0.07, 0, h * 0.34 * flick);
      flame.addColorStop(0, 'rgba(160,230,255,0.95)');
      flame.addColorStop(0.5, 'rgba(60,150,255,0.8)');
      flame.addColorStop(1, 'rgba(60,80,255,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(w * ex - w * 0.04, -h * 0.05);
      ctx.lineTo(w * ex + w * 0.04, -h * 0.05);
      ctx.lineTo(w * ex, h * 0.36 * flick);
      ctx.closePath(); ctx.fill();
    }
  }
  // Damage: scuffs and a bent panel as the number climbs.
  if (opts.damage > 25) {
    ctx.strokeStyle = 'rgba(20,24,31,0.65)'; ctx.lineWidth = Math.max(1, w * 0.006);
    for (let i = 0; i < Math.floor(opts.damage / 18); i++) {
      const sx = -w * 0.4 + (i * 37 % 80) / 100 * w;
      ctx.beginPath(); ctx.moveTo(sx, -h * 0.5); ctx.lineTo(sx + w * 0.09, -h * 0.24); ctx.stroke();
    }
  }
  ctx.restore();
}
