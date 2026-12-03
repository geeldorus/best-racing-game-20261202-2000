// Race physics: Juno's car (throttle, braking, drift, nitro, drafting,
// damage, tyre wear, pickups) and the seven rivals with their moods. Systems
// interlock: drafting fills nitro, damage caps top speed, worn tyres lose
// grip, rain punishes slicks, and a hard hit can spin a rival out.
import { MAX_SPEED, SEG_LEN, clamp, overlap } from './config.js';
import { findSegment, wrapZ } from './world.js';
import { updateRivalMood, rivalTargetSpeed } from './rivals.js';

export function raceOrder(race) {
  const entries = [
    { short: 'JUNO', name: 'Juno Vale', dist: race.player.dist, finished: race.player.finished,
      finishTime: race.player.finishTime, you: true, mood: null },
    ...race.rivals.map((r) => ({ short: r.short, name: r.name, dist: r.dist, finished: r.finished,
      finishTime: r.finishTime, mood: r.mood, color: r.color })),
  ];
  return entries.sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
}
export function playerPlace(race) {
  return raceOrder(race).findIndex((e) => e.you) + 1;
}

export function stepPlayerCar(race, input, stats, dt, events) {
  const p = race.player;
  const seg = findSegment(race.world.segments, wrapZ(p.dist, race.world.length));
  const speedFrac = p.speed / MAX_SPEED;
  const wet = race.track.weather === 'rain';
  const grip = stats.grip * (wet ? stats.wetGrip : 1) * (1 - p.tyreWear * 0.38);
  const damageCap = 1 - (p.damage / 100) * 0.2;
  p.nitroOn = !!(input.nitro && p.nitro > 1 && p.speed > MAX_SPEED * 0.25);
  const topSpeed = MAX_SPEED * stats.speed * damageCap * (p.nitroOn ? 1.22 : 1);

  if (input.throttle) p.speed += (MAX_SPEED / 4.6) * stats.accel * dt * (p.nitroOn ? 1.7 : 1);
  else p.speed -= (MAX_SPEED / 9) * dt;
  if (input.brake) p.speed -= (MAX_SPEED / 1.7) * stats.brake * dt;
  if (p.nitroOn) { p.nitro = Math.max(0, p.nitro - 30 * dt); if (!p.wasNitro) events.push({ type: 'nitro' }); }
  p.wasNitro = p.nitroOn;

  const steerPower = 2.15 * clamp(speedFrac * 1.6, 0, 1) * grip;
  p.drifting = !!(input.handbrake && input.steer !== 0 && speedFrac > 0.38);
  if (input.steer !== 0) p.x += input.steer * steerPower * dt * (p.drifting ? 1.45 : 1);
  p.steerVis = input.steer;
  // Centrifugal push: fast corners throw the car wide unless you brake early.
  p.x -= seg.curve * speedFrac * speedFrac * dt * 0.115 / Math.max(0.55, grip);
  if (p.drifting) {
    p.driftTime += dt;
    p.longestDrift = Math.max(p.longestDrift, p.driftTime);
    p.speed -= MAX_SPEED * 0.055 * dt;
    p.tyreWear += dt * 0.016 * stats.wearRate;
    p.nitro = Math.min(p.nitroCap, p.nitro + 5 * dt);
  } else p.driftTime = 0;

  const offRoad = Math.abs(p.x) > 1.02;
  p.offRoad = offRoad;
  if (offRoad && p.speed > MAX_SPEED * 0.34) {
    p.speed -= (MAX_SPEED / 1.15) * dt;
    p.tyreWear += dt * 0.01 * stats.wearRate;
    race.shake = Math.max(race.shake, 0.35);
  }
  p.tyreWear = clamp(p.tyreWear + dt * 0.0045 * stats.wearRate * speedFrac * (Math.abs(seg.curve) > 3 ? 1.8 : 1), 0, 1);
  p.x = clamp(p.x, -2.7, 2.7);
  p.speed = clamp(p.speed, 0, topSpeed * 1.02);
  if (p.speed > topSpeed) p.speed = Math.max(topSpeed, p.speed - MAX_SPEED * 0.25 * dt);

  const prevLap = Math.floor(p.dist / race.world.length);
  p.dist += p.speed * dt;
  const newLap = Math.floor(p.dist / race.world.length);
  if (newLap > prevLap && p.dist < race.raceDist) events.push({ type: 'lap', lap: newLap + 1 });

  stepDraftingAndCollisions(race, stats, dt, events);
  stepPickups(race, seg, events);
  if (!p.finished && p.dist >= race.raceDist) {
    p.finished = true; p.finishTime = race.time;
    events.push({ type: 'finish' });
  }
}

function stepDraftingAndCollisions(race, stats, dt, events) {
  const p = race.player;
  p.drafting = false;
  for (const r of race.rivals) {
    const gap = r.dist - p.dist;
    if (gap > 350 && gap < 2300 && Math.abs(r.x - p.x) < 0.48 && p.speed > MAX_SPEED * 0.4) {
      p.drafting = true;
      p.draftSeconds += dt;
      p.nitro = Math.min(p.nitroCap, p.nitro + 11 * dt);
    }
    r.hitCooldown = Math.max(0, (r.hitCooldown || 0) - dt);
    if (Math.abs(gap) < 420 && overlap(p.x, 0.62, r.x, 0.62, 0.85) && r.hitCooldown <= 0) {
      const closing = p.speed - r.speed;
      r.hitCooldown = 0.9;
      if (closing > MAX_SPEED * 0.16) {
        // A proper shunt: Juno loses speed and paint, the rival may spin.
        p.damage = clamp(p.damage + (14 / stats.armour), 0, 100);
        p.speed = r.speed * 0.8;
        race.shake = 1;
        events.push({ type: 'thud', rival: r });
        if (closing > MAX_SPEED * 0.3 && Math.random() < 0.65) {
          r.spinTimer = 2.6; r.mood = 'spun';
          events.push({ type: 'spin', rival: r });
        }
      } else if (Math.abs(closing) > MAX_SPEED * 0.03) {
        p.damage = clamp(p.damage + (5 / stats.armour), 0, 100);
        p.speed = Math.min(p.speed, r.speed * 0.94);
        p.x += (p.x < r.x ? -1 : 1) * 0.12;
        events.push({ type: 'scrape', rival: r });
      }
    }
  }
}

function stepPickups(race, seg, events) {
  const p = race.player;
  if (!seg.pickup) return;
  const lap = Math.floor(p.dist / race.world.length);
  const key = `${lap}:${seg.index}`;
  if (race.takenPickups.has(key)) return;
  const lane = seg.index % 3 === 0 ? -0.5 : seg.index % 3 === 1 ? 0 : 0.5;
  if (Math.abs(p.x - lane) < 0.55 && p.speed > 1000) {
    race.takenPickups.add(key);
    if (seg.pickup === 'nitro') { p.nitro = Math.min(p.nitroCap, p.nitro + 42); events.push({ type: 'pickup', kind: 'nitro' }); }
    else { p.damage = Math.max(0, p.damage - 38); events.push({ type: 'pickup', kind: 'wrench' }); }
  }
}

export function stepRivals(race, dt) {
  const order = raceOrder(race);
  for (const r of race.rivals) {
    if (r.finished) { r.speed = Math.max(0, r.speed - MAX_SPEED * 0.1 * dt); r.dist += r.speed * dt; continue; }
    r.spinTimer = Math.max(0, (r.spinTimer || 0) - dt);
    const idx = order.findIndex((e) => e.short === r.short);
    const ahead = order[idx - 1], behind = order[idx + 1];
    const gapAhead = ahead ? (ahead.dist - r.dist) / MAX_SPEED : 99;
    const gapBehind = behind ? (r.dist - behind.dist) / MAX_SPEED : 99;
    const playerNear = Math.abs(race.player.dist - r.dist) < 2600;
    updateRivalMood(r, gapAhead, gapBehind, playerNear, race.time);

    const segAhead = findSegment(race.world.segments,
      wrapZ(r.dist + SEG_LEN * 9, race.world.length));
    const gapToPlayerSec = (race.player.dist - r.dist) / MAX_SPEED;
    const target = rivalTargetSpeed(r, segAhead.curve, MAX_SPEED, gapToPlayerSec, race.track.diff);
    const rate = target > r.speed ? MAX_SPEED / 5.2 : MAX_SPEED / 2.4;
    r.speed += clamp(target - r.speed, -rate * dt, rate * dt);

    // Racing line, overtaking lane, or a defensive weave when Juno attacks.
    let desiredX = clamp(-segAhead.curve * 0.13, -0.62, 0.62);
    if (ahead && gapAhead < 0.35) desiredX = clamp(r.x + (r.x <= 0 ? 0.75 : -0.75), -0.8, 0.8);
    if (r.mood === 'defending' && playerNear) desiredX = clamp(race.player.x * 0.85, -0.8, 0.8);
    if (r.spinTimer > 0) { r.x += Math.sin(race.time * 14 + r.dist) * dt * 1.6; }
    else r.x += clamp(desiredX - r.x, -dt * 0.85, dt * 0.85);
    r.x = clamp(r.x, -1.05, 1.05);
    r.dist += r.speed * dt;
    if (r.dist >= race.raceDist) { r.finished = true; r.finishTime = race.time; }
  }
}

export function ghostAt(samples, t) {
  if (!samples || samples.length < 2) return null;
  if (t <= samples[0][0]) return { dist: samples[0][1], x: samples[0][2] };
  for (let i = 1; i < samples.length; i++) {
    if (samples[i][0] >= t) {
      const [t0, d0, x0] = samples[i - 1], [t1, d1, x1] = samples[i];
      const f = t1 === t0 ? 0 : (t - t0) / (t1 - t0);
      return { dist: d0 + (d1 - d0) * f, x: x0 + (x1 - x0) * f };
    }
  }
  const last = samples[samples.length - 1];
  return { dist: last[1], x: last[2] };
}
