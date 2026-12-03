// Builds a track recipe into road segments: eased curves and hills, scenery
// placed by a seeded hand, nitro and wrench pickups, braking boards before
// sharp corners, and the start/finish gantry segment.
import { SEG_LEN, RUMBLE, seededRandom, clamp } from './config.js';

const SCENERY_BY_KIND = {
  lanterns: ['lantern', 'lantern', 'mast', 'lighthouse', 'sign'],
  cranes: ['crane', 'container', 'crane', 'mast', 'sign'],
  palms: ['palm', 'palm', 'umbrella', 'mast', 'sign'],
  pines: ['pine', 'pine', 'rock', 'cabin', 'sign'],
  city: ['building', 'building', 'lantern', 'awning', 'sign'],
  windmills: ['windmill', 'tree', 'tree', 'barn', 'sign'],
  cliffs: ['cliff', 'rock', 'pine', 'lighthouse', 'sign'],
};

export function buildTrack(track) {
  const segments = [];
  let y = 0;
  const push = (curve, dy) => {
    const n = segments.length;
    segments.push({
      index: n, curve,
      p1: { world: { x: 0, y, z: n * SEG_LEN }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: y + dy, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
      sprites: [], cars: [], pickup: null, band: Math.floor(n / RUMBLE) % 2,
    });
    y += dy;
  };
  for (const [len, curve, hill] of track.pieces) {
    const enter = Math.floor(len / 3), leave = Math.floor(len / 3), hold = len - enter - leave;
    const totalDy = hill * SEG_LEN * 0.55;
    let done = 0;
    const step = (i, count, c) => {
      // Ease the hill so crests roll instead of kink.
      const t = (done + 1) / len;
      const eased = totalDy * (t * t * (3 - 2 * t));
      const prev = totalDy * (((done) / len) ** 2 * (3 - 2 * (done / len)));
      push(c, eased - prev);
      done++;
    };
    for (let i = 0; i < enter; i++) step(i, enter, curve * (i / enter));
    for (let i = 0; i < hold; i++) step(i, hold, curve);
    for (let i = 0; i < leave; i++) step(i, leave, curve * (1 - i / leave));
  }
  // Close the loop: bleed the net elevation back to zero over the lap.
  const drift = y;
  segments.forEach((seg, i) => {
    seg.p1.world.y -= drift * (i / segments.length);
    seg.p2.world.y -= drift * ((i + 1) / segments.length);
  });
  dressTrack(track, segments);
  return { segments, length: segments.length * SEG_LEN, track };
}

function dressTrack(track, segments) {
  const rand = seededRandom(track.id.length * 977 + track.pieces.length * 131);
  const kinds = SCENERY_BY_KIND[track.scenery] || SCENERY_BY_KIND.lanterns;
  let nextSprite = 6;
  for (let i = 4; i < segments.length; i++) {
    const seg = segments[i];
    if (i >= nextSprite) {
      const side = rand() < 0.5 ? -1 : 1;
      seg.sprites.push({ kind: kinds[Math.floor(rand() * kinds.length)],
        offset: side * (2.55 + rand() * 2.4), scale: 0.78 + rand() * 0.55, seed: rand() });
      if (rand() < 0.45) seg.sprites.push({ kind: kinds[Math.floor(rand() * kinds.length)],
        offset: -side * (2.7 + rand() * 2.1), scale: 0.74 + rand() * 0.5, seed: rand() });
      nextSprite = i + 3 + Math.floor(rand() * 6);
    }
    // Braking board before a sharp corner arrives.
    const ahead = segments[(i + 14) % segments.length];
    if (Math.abs(ahead.curve) > 4.2 && Math.abs(seg.curve) < 1.5 && i % 7 === 0) {
      seg.sprites.push({ kind: 'brakeboard', offset: ahead.curve > 0 ? -1.7 : 1.7, scale: 1, seed: rand(),
        text: String(Math.round(160 - Math.abs(ahead.curve) * 14)) });
    }
    if (i > 60 && i % 170 === 0) seg.pickup = (i / 170) % 2 === 0 ? 'nitro' : 'wrench';
    if (i > 60 && i % 170 === 85) seg.pickup = 'nitro';
  }
  // The start/finish: chequered segments and the gantry arch.
  for (let i = 0; i < 3; i++) segments[i].startLine = true;
  segments[2].gantry = true;
  segments[segments.length - 2].sprites.push({ kind: 'grandstand', offset: -4.1, scale: 0.95, seed: 0.4 });
  segments[4].sprites.push({ kind: 'grandstand', offset: 4.1, scale: 0.95, seed: 0.7 });
}

export function findSegment(segments, z) {
  const n = segments.length;
  return segments[Math.floor(z / SEG_LEN) % n < 0 ? 0 : Math.floor(z / SEG_LEN) % n];
}
export function wrapZ(z, length) { return ((z % length) + length) % length; }
export function curveAt(segments, z) { return findSegment(segments, wrapZ(z, segments.length * SEG_LEN)).curve; }
export function clampOffset(x) { return clamp(x, -2.6, 2.6); }
