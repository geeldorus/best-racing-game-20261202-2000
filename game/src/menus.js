// Menu screens over the living harbour road: title with championship table,
// the garage of cars and parts, twelve-port track select, results podium and
// the feats-and-records wall. Every button registers itself for mouse clicks.
import { VIEW_W as W, VIEW_H as H, PAPER, GOLD, INK, clamp, panel, label, shadowLabel,
  meterBar, roundRect, formatTime } from './config.js';
import { TRACKS, medalTargets } from './tracks.js';
import { CARS, PARTS, TYRES, computeCarStats } from './cars.js';
import { RIVALS } from './rivals.js';
import { FEATS, championshipStandings, totalPoints } from './save.js';
import { drawRaceCar } from './render.js';
import { drawTrackOutline } from './hud.js';

function button(ctx, G, x, y, w, h, text, action, data = null, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  const selected = G.buttons.length === G.menuCursor;
  G.buttons.push({ x, y, w, h, action, data });
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = opts.primary ? (hover || selected ? '#f2994a' : '#e07840')
    : hover || selected ? 'rgba(255,246,227,0.92)' : 'rgba(10,26,38,0.82)';
  ctx.fill();
  ctx.strokeStyle = selected ? GOLD : 'rgba(255,246,227,0.4)';
  ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + (opts.size || 19) * 0.36, opts.size || 19,
    opts.primary ? '#fff6e3' : hover || selected ? INK : PAPER, 'center', 900);
  return hover;
}

function screenShade(ctx, alpha = 0.45) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, `rgba(6,18,30,${alpha})`);
  grad.addColorStop(0.55, `rgba(6,18,30,${alpha * 0.55})`);
  grad.addColorStop(1, `rgba(6,18,30,${alpha + 0.18})`);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
}

export function drawTitleScreen(ctx, G) {
  screenShade(ctx, 0.42);
  shadowLabel(ctx, 'COPPER HARBOUR GP', 56, 104, 64, PAPER, 'left', 900);
  label(ctx, 'TWELVE PORTS · SEVEN RIVALS · ONE BELL', 58, 138, 19, GOLD, 'left', 900);
  label(ctx, 'Juno Vale races Mara Quill, Theo Brine, Ines Solace, Kaspar Flint,',
    58, 168, 16.5, '#e8f2f8', 'left', 600);
  label(ctx, 'Odette Marrow, Rurik Vane and Sana Tidewell around the harbours.',
    58, 190, 16.5, '#e8f2f8', 'left', 600);
  const round = Math.min(G.profile.championshipRound, 11);
  const next = TRACKS[round];
  const items = [
    [`CHAMPIONSHIP — ROUND ${round + 1}: ${next.name}`, 'championship', true],
    ['SINGLE RACE — pick a port', 'single', false],
    ['TIME TRIAL — race your ghost', 'timetrial', false],
    ['FREE DRIVE — no rivals, just the coast', 'freedrive', false],
    [`GARAGE — ${G.profile.credits} credits`, 'garage', false],
    ['FEATS & RECORDS', 'feats', false],
  ];
  items.forEach(([text, action, primary], i) => {
    button(ctx, G, 56, 222 + i * 58, 470, 48, text, action, null, { primary, size: 18 });
  });
  // Championship table and next-port card on the right.
  panel(ctx, 806, 56, 418, 300);
  label(ctx, 'CHAMPIONSHIP STANDINGS', 830, 90, 16, GOLD, 'left', 900);
  championshipStandings(G.profile).forEach((row, i) => {
    const y = 122 + i * 28;
    if (row.you) { ctx.fillStyle = 'rgba(242,182,60,0.2)'; ctx.fillRect(822, y - 19, 386, 26); }
    label(ctx, `${i + 1}. ${row.name}`, 832, y, 16.5, row.you ? GOLD : PAPER, 'left', row.you ? 900 : 700);
    label(ctx, `${row.points} pts`, 1200, y, 16.5, PAPER, 'right', 800);
  });
  panel(ctx, 806, 372, 418, 196);
  label(ctx, `NEXT PORT — ${next.name.toUpperCase()}`, 830, 402, 15, GOLD, 'left', 900);
  drawTrackOutline(ctx, next, 838, 416, 170, 128, 6);
  label(ctx, next.port, 1032, 446, 18, PAPER, 'left', 800);
  label(ctx, `${next.laps} laps · ${next.weather} · ${next.sky}`, 1032, 472, 15, '#cfe8f2', 'left', 700);
  label(ctx, `Gold ${formatTime(medalTargets(next)[0])}`, 1032, 498, 15, GOLD, 'left', 800);
  const rival = RIVALS[round % RIVALS.length];
  label(ctx, rival.quote, 1032, 530, 13, '#f5cba7', 'left', 600);
  label(ctx, `— ${rival.name}`, 1032, 552, 14, '#9fc6d8', 'left', 700);
  label(ctx, 'Drive: WASD / arrows · SHIFT nitro · SPACE drift · P pause · M mute · mouse clicks menus',
    W / 2, H - 24, 16, PAPER, 'center', 700);
}

export function drawGarageScreen(ctx, G) {
  screenShade(ctx, 0.76);
  shadowLabel(ctx, 'THE GARAGE', 48, 62, 44, PAPER, 'left', 900);
  label(ctx, `${G.profile.credits} credits · championship points unlock ports · parts stack across six lines`,
    50, 92, 16.5, GOLD, 'left', 800);
  // Six cars.
  CARS.forEach((car, i) => {
    const x = 48 + i * 198, y = 112, w = 186, h = 196;
    const owned = G.profile.ownedCars.includes(car.id);
    const chosen = G.profile.carId === car.id;
    panel(ctx, x, y, w, h, chosen ? 'rgba(224,120,64,0.34)' : 'rgba(10,26,38,0.86)',
      chosen ? GOLD : 'rgba(255,246,227,0.3)');
    drawRaceCar(ctx, x + w / 2, y + 82, 128, car.shape, car.color, car.accent, {});
    label(ctx, car.name, x + w / 2, y + 110, 16, PAPER, 'center', 900);
    const stats = [['SPD', car.speed], ['ACC', car.accel], ['GRP', car.grip]];
    stats.forEach(([name, v], s) => {
      label(ctx, name, x + 14, y + 130 + s * 15, 11, '#9fc6d8', 'left', 800);
      meterBar(ctx, x + 48, y + 122 + s * 15, 92, 8, clamp((v - 0.78) / 0.42, 0, 1), GOLD);
    });
    button(ctx, G, x + 14, y + h - 34, w - 28, 28,
      chosen ? 'YOUR CAR' : owned ? 'DRIVE IT' : `BUY · ${car.price}`, 'car', car.id, { size: 14, primary: chosen });
  });
  // Twelve parts, six upgrade lines.
  label(ctx, 'PARTS — engine · gearing · aero · brakes · nitro · armour', 48, 344, 17, GOLD, 'left', 900);
  PARTS.forEach((part, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 48 + col * 198, y = 358 + row * 108, w = 186, h = 98;
    const owned = G.profile.parts.includes(part.id);
    const locked = part.needs && !G.profile.parts.includes(part.needs);
    panel(ctx, x, y, w, h, owned ? 'rgba(20,112,122,0.5)' : 'rgba(10,26,38,0.86)');
    label(ctx, part.line.toUpperCase(), x + 12, y + 22, 11, '#85c1e9', 'left', 900);
    label(ctx, part.name, x + 12, y + 44, 15.5, PAPER, 'left', 900);
    label(ctx, part.blurb, x + 12, y + 63, 12.5, '#cfe8f2', 'left', 600);
    button(ctx, G, x + 12, y + h - 30, w - 24, 24,
      owned ? 'FITTED' : locked ? 'NEEDS TIER 1' : `FIT · ${part.price}`, 'part', part.id, { size: 12.5 });
  });
  // Tyre compounds.
  TYRES.forEach((tyre, i) => {
    const x = 48 + i * 292, y = 584, w = 280, h = 74;
    const chosen = G.profile.tyreId === tyre.id;
    panel(ctx, x, y, w, h, chosen ? 'rgba(224,120,64,0.34)' : 'rgba(10,26,38,0.86)', chosen ? GOLD : undefined);
    label(ctx, tyre.name, x + 14, y + 26, 16, PAPER, 'left', 900);
    label(ctx, tyre.blurb, x + 14, y + 48, 12.5, '#cfe8f2', 'left', 600);
    button(ctx, G, x + w - 104, y + 16, 90, 42, chosen ? 'ON CAR' : 'FIT', 'tyre', tyre.id, { size: 14, primary: chosen });
  });
  const stats = computeCarStats(G.profile);
  label(ctx, `Top speed ×${stats.speed.toFixed(2)} · grip ×${stats.grip.toFixed(2)} · nitro tank ×${stats.nitroTank.toFixed(2)}`,
    940, 616, 15, GOLD, 'left', 800);
  button(ctx, G, 940, 632, 292, 44, 'BACK TO HARBOUR', 'back', null, { primary: true, size: 17 });
}

export function drawTrackSelectScreen(ctx, G) {
  screenShade(ctx, 0.76);
  const modeName = { single: 'SINGLE RACE', timetrial: 'TIME TRIAL', freedrive: 'FREE DRIVE' }[G.pendingMode] || 'RACE';
  shadowLabel(ctx, `${modeName} — CHOOSE A PORT`, 48, 60, 40, PAPER, 'left', 900);
  label(ctx, `You hold ${totalPoints(G.profile)} championship points · later ports open as your points grow`,
    50, 88, 16, GOLD, 'left', 800);
  TRACKS.forEach((track, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 48 + col * 298, y = 108 + row * 176, w = 284, h = 162;
    const locked = totalPoints(G.profile) < track.unlock;
    panel(ctx, x, y, w, h, locked ? 'rgba(10,20,30,0.78)' : 'rgba(10,26,38,0.88)');
    drawTrackOutline(ctx, track, x + 14, y + 34, 104, 84, 5, locked ? '#5d7684' : '#e8e3d5');
    label(ctx, `${i + 1}. ${track.name}`, x + 14, y + 26, 16.5, locked ? '#8aa0b0' : PAPER, 'left', 900);
    label(ctx, track.port, x + 132, y + 58, 14.5, '#cfe8f2', 'left', 700);
    label(ctx, `${track.laps} laps · ${track.weather}`, x + 132, y + 80, 14, '#cfe8f2', 'left', 700);
    label(ctx, '★'.repeat(track.diff) + '☆'.repeat(5 - track.diff), x + 132, y + 102, 15, GOLD, 'left', 800);
    const medal = G.profile.medals[track.id];
    const best = G.profile.bestTimes[track.id];
    label(ctx, medal ? `${medal} · best ${formatTime(best)}` : `Gold ${formatTime(medalTargets(track)[0])}`,
      x + 14, y + 138, 13.5, medal === 'GOLD' ? GOLD : '#9fc6d8', 'left', 800);
    if (locked) label(ctx, `LOCKED · ${track.unlock} pts`, x + w - 14, y + 138, 13.5, '#ec7063', 'right', 900);
    else button(ctx, G, x + w - 104, y + h - 40, 90, 30, 'RACE', 'track', track.id, { size: 15, primary: true });
  });
  button(ctx, G, 48, H - 58, 240, 44, 'BACK', 'back', null, { size: 17 });
}

export function drawResultsScreen(ctx, G) {
  screenShade(ctx, 0.55);
  const race = G.lastRace, summary = G.lastSummary;
  shadowLabel(ctx, race.playerPlace === 1 ? 'YOU WIN THE BELL!' : `FINISHED ${ordinal(race.playerPlace)}`,
    56, 76, 48, race.playerPlace === 1 ? GOLD : PAPER, 'left', 900);
  label(ctx, `${race.track.name} · ${formatTime(race.playerTime)} · damage ${Math.round(race.damage)}%` +
    (summary.bestTime ? ' · NEW BEST TIME' : ''), 58, 108, 18, '#e8f2f8', 'left', 700);
  drawPodium(ctx, race);
  // Full order with points.
  panel(ctx, 700, 128, 524, 330);
  label(ctx, 'RACE ORDER', 724, 160, 16, GOLD, 'left', 900);
  race.order.forEach((entry, i) => {
    const y = 192 + i * 33;
    if (entry.you) { ctx.fillStyle = 'rgba(242,182,60,0.2)'; ctx.fillRect(714, y - 22, 496, 30); }
    label(ctx, `${i + 1}. ${entry.name}`, 726, y, 17.5, entry.you ? GOLD : PAPER, 'left', entry.you ? 900 : 700);
    label(ctx, entry.mood ? entry.mood.toUpperCase() : '', 980, y, 12, '#9fc6d8', 'left', 800);
    label(ctx, `+${[25, 18, 15, 12, 10, 8, 6, 4][i]} pts`, 1200, y, 16, PAPER, 'right', 800);
  });
  panel(ctx, 700, 474, 524, 128);
  label(ctx, `+${summary.points} championship points · +${summary.credits} credits`, 724, 508, 18, PAPER, 'left', 800);
  label(ctx, summary.medal ? `Medal time: ${summary.medal}` : 'No medal this time — the gold target stands.',
    724, 538, 16.5, summary.medal === 'GOLD' ? GOLD : '#cfe8f2', 'left', 700);
  const featNames = summary.newFeats.map((id) => FEATS.find((f) => f.id === id)?.name).filter(Boolean);
  label(ctx, featNames.length ? `New feats: ${featNames.join(' · ')}` : 'Feats wall updated in Records.',
    724, 568, 16.5, '#82e0aa', 'left', 800);
  button(ctx, G, 56, 612, 300, 52, race.mode === 'championship' && G.profile.championshipRound < 12 ? 'NEXT PORT' : 'RACE AGAIN',
    'again', null, { primary: true, size: 19 });
  button(ctx, G, 372, 612, 240, 52, 'GARAGE', 'garage', null, { size: 19 });
  button(ctx, G, 700, 612, 300, 52, 'BACK TO HARBOUR', 'back', null, { size: 19 });
}

function drawPodium(ctx, race) {
  const top = race.order.slice(0, 3);
  const spots = [{ x: 350, stepH: 150, carW: 250 }, { x: 150, stepH: 104, carW: 205 }, { x: 548, stepH: 74, carW: 190 }];
  const orderIdx = [0, 1, 2];
  orderIdx.forEach((placeIdx) => {
    const entry = top[placeIdx];
    if (!entry) return;
    const spot = spots[placeIdx];
    const baseY = 596;
    ctx.fillStyle = ['#f2b63c', '#bdc3c7', '#cd7f32'][placeIdx];
    ctx.fillRect(spot.x - 92, baseY - spot.stepH, 184, spot.stepH);
    label(ctx, `${placeIdx + 1}`, spot.x, baseY - spot.stepH + 52, 44, INK, 'center', 900);
    const rival = RIVALS.find((r) => r.short === entry.short);
    const carDef = entry.you
      ? { shape: race.stats.car.shape, color: race.stats.car.color, accent: race.stats.car.accent }
      : rival;
    drawRaceCar(ctx, spot.x, baseY - spot.stepH - 6, spot.carW, carDef.shape, carDef.color, carDef.accent, {});
    label(ctx, entry.name, spot.x, baseY - spot.stepH - spot.carW * 0.52 - 14, 17,
      entry.you ? GOLD : PAPER, 'center', 900);
  });
}

export function drawFeatsScreen(ctx, G) {
  screenShade(ctx, 0.78);
  shadowLabel(ctx, 'FEATS & RECORDS', 48, 60, 42, PAPER, 'left', 900);
  label(ctx, `${G.profile.wins} wins · ${G.profile.races} races · ${G.profile.feats.length}/${FEATS.length} feats · ` +
    `${Object.values(G.profile.medals).filter((m) => m === 'GOLD').length} gold medals`,
    50, 90, 17, GOLD, 'left', 800);
  FEATS.forEach((feat, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 48 + col * 298, y = 112 + row * 92, w = 284, h = 80;
    const earned = G.profile.feats.includes(feat.id);
    panel(ctx, x, y, w, h, earned ? 'rgba(20,112,122,0.55)' : 'rgba(10,26,38,0.85)');
    label(ctx, earned ? '★' : '☆', x + 16, y + 38, 26, earned ? GOLD : '#5d7684', 'left', 900);
    label(ctx, feat.name, x + 52, y + 32, 16.5, earned ? PAPER : '#8aa0b0', 'left', 900);
    label(ctx, feat.desc, x + 52, y + 56, 13, '#cfe8f2', 'left', 600);
  });
  panel(ctx, 960, 112, 272, 356);
  label(ctx, 'BEST TIMES', 982, 142, 15, GOLD, 'left', 900);
  TRACKS.forEach((track, i) => {
    const y = 170 + i * 25;
    label(ctx, track.name, 982, y, 13.5, PAPER, 'left', 700);
    label(ctx, G.profile.bestTimes[track.id] ? formatTime(G.profile.bestTimes[track.id]) : '—',
      1210, y, 13.5, G.profile.medals[track.id] === 'GOLD' ? GOLD : '#cfe8f2', 'right', 800);
  });
  label(ctx, 'Controls — WASD/arrows drive · SHIFT nitro (draft rivals to charge it) · SPACE drift',
    48, 512, 15.5, PAPER, 'left', 700);
  label(ctx, 'Brake before sharp corners · wrench pickups repair damage · P pause · M mute',
    48, 538, 15.5, PAPER, 'left', 700);
  label(ctx, 'Rival moods you can read: CRUISING, CHASING, DRAFTING, AGGRESSIVE, DEFENDING, SPUN OUT.',
    48, 564, 15.5, '#f5cba7', 'left', 700);
  button(ctx, G, 48, 576, 260, 50, 'BACK TO HARBOUR', 'back', null, { primary: true, size: 18 });
}

function ordinal(n) { return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`; }
