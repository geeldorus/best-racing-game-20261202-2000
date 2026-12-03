// Copper Harbour GP — game loop and state machine: title, garage, track
// select, countdown, racing, pause, results and feats, over a living demo
// race that keeps the harbour road rolling behind every menu.
import { VIEW_W as W, VIEW_H as H, MAX_SPEED, clamp } from './config.js';
import { TRACKS } from './tracks.js';
import { CARS, PARTS, computeCarStats } from './cars.js';
import { RIVALS } from './rivals.js';
import { buildTrack, findSegment, wrapZ } from './world.js';
import { stepPlayerCar, stepRivals, raceOrder, playerPlace, ghostAt } from './physics.js';
import { drawRaceWorld } from './render.js';
import { drawRaceHud, drawPauseOverlay } from './hud.js';
import { drawTitleScreen, drawGarageScreen, drawTrackSelectScreen, drawResultsScreen, drawFeatsScreen } from './menus.js';
import { loadProfile, storeProfile, recordRaceResult } from './save.js';
import { installInput, driveInput, mouseState } from './input.js';
import { ensureAudio, setMuted, isMuted, updateEngineSound, playCountdown, playScrape,
  playThud, playPickup, playNitro, playCheer, playClick } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

export const G = {
  screen: 'title', profile: loadProfile(), buttons: [], menuCursor: 0,
  mouse: { x: 0, y: 0 }, pendingMode: 'single', race: null, demo: null,
  lastRace: null, lastSummary: null, skyOffset: 0, paused: false, braking: false,
  shotMode: null, time: 0,
};

export function makeRace(mode, track, opts = {}) {
  const stats = computeCarStats(G.profile);
  const world = buildTrack(track);
  const withRivals = mode === 'championship' || mode === 'single' || opts.demo;
  const rivals = withRivals ? RIVALS.map((def, i) => ({
    ...def, dist: 520 + i * 440, x: [-0.52, 0.52, -0.26, 0.26, -0.52, 0.52, 0][i],
    speed: 0, mood: 'cruising', moodTimer: 0, spinTimer: 0, finished: false, finishTime: null,
  })) : [];
  return {
    mode, track, world, stats, rivals,
    round: mode === 'championship' ? Math.min(G.profile.championshipRound, 11) : 0,
    state: opts.demo ? 'racing' : 'countdown', countdown: 3.2, lastCount: 4,
    time: 0, raceDist: mode === 'freedrive' && !opts.demo ? Infinity : track.laps * world.length,
    player: {
      dist: 0, x: 0, speed: 0, nitro: 45, nitroCap: 100 * stats.nitroTank, nitroOn: false,
      damage: 0, tyreWear: 0, drifting: false, driftTime: 0, longestDrift: 0,
      draftSeconds: 0, drafting: false, offRoad: false, steerVis: 0,
      finished: false, finishTime: null,
    },
    particles: [], shake: 0, message: '', messageTimer: 0,
    takenPickups: new Set(), braking: false, placeAtFinalLap: null,
    ghostSamples: [], ghostTimer: 0,
    ghost: mode === 'timetrial' ? null : null,
    ghostData: mode === 'timetrial' ? (G.profile.ghosts[track.id] || null) : null,
    demo: !!opts.demo,
  };
}

export function startRace(mode, track) {
  G.race = makeRace(mode, track);
  G.screen = 'race';
  G.paused = false;
  G.menuCursor = 0;
  statusEl.textContent = `${track.name}: ${track.laps} laps against ${G.race.rivals.length} rivals.`;
}

function finishRace() {
  const race = G.race;
  const order = raceOrder(race);
  const place = playerPlace(race);
  const second = order[1];
  const summaryInput = {
    mode: race.mode, track: race.track, order, playerPlace: place,
    playerTime: race.time, damage: race.player.damage,
    draftSeconds: race.player.draftSeconds, longestDrift: race.player.longestDrift,
    finalLapGain: race.placeAtFinalLap ? Math.max(0, race.placeAtFinalLap - place) : 0,
    winMargin: second ? Math.abs(second.dist - race.player.dist) / MAX_SPEED : 99,
    stats: race.stats,
  };
  G.lastSummary = recordRaceResult(G.profile, summaryInput);
  G.lastRace = summaryInput;
  if (race.mode === 'timetrial' && G.lastSummary.bestTime && race.ghostSamples.length > 4) {
    G.profile.ghosts[race.track.id] = race.ghostSamples;
    storeProfile(G.profile);
  }
  G.screen = 'results';
  G.menuCursor = 0;
  playCheer();
  updateEngineSound(0, false, false);
  statusEl.textContent = `Finished ${place} at ${race.track.name}.`;
}

function spawnParticles(race, kind, n) {
  for (let i = 0; i < n; i++) {
    const spread = (Math.random() - 0.5) * 190;
    race.particles.push({
      x: W / 2 + spread, y: H - 34 - Math.random() * 26,
      vx: spread * 1.6 + (Math.random() - 0.5) * 130, vy: -40 - Math.random() * 130,
      size: kind === 'spark' ? 2.4 : 7 + Math.random() * 13,
      life: 0, maxLife: kind === 'spark' ? 0.4 : 0.85,
      color: kind === 'spark' ? '#ffd98a' : kind === 'dust' ? 'rgba(210,190,150,0.8)'
        : kind === 'spray' ? 'rgba(190,225,245,0.85)' : 'rgba(235,238,240,0.8)',
    });
  }
  if (race.particles.length > 260) race.particles.splice(0, race.particles.length - 260);
}

export function updateRace(race, dt, input) {
  race.braking = input.brake;
  G.braking = input.brake;
  if (race.state === 'countdown') {
    race.countdown -= dt;
    const n = Math.ceil(race.countdown);
    if (n !== race.lastCount && n >= 0) { race.lastCount = n; playCountdown(n === 0); }
    if (race.countdown <= 0) {
      race.state = 'racing';
      race.message = 'GO!'; race.messageTimer = 1.1;
    }
    return;
  }
  if (race.state !== 'racing') return;
  race.time += dt;
  race.messageTimer = Math.max(0, race.messageTimer - dt);
  race.shake = Math.max(0, race.shake - dt * 2.4);
  const events = [];
  stepPlayerCar(race, input, race.stats, dt, events);
  stepRivals(race, dt);
  const seg = findSegment(race.world.segments, wrapZ(race.player.dist, race.world.length));
  G.skyOffset += seg.curve * (race.player.speed / MAX_SPEED) * dt * 0.55;
  if (race.ghostData) race.ghost = ghostAt(race.ghostData, race.time);
  if (race.mode === 'timetrial') {
    race.ghostTimer -= dt;
    if (race.ghostTimer <= 0) {
      race.ghostTimer = 0.25;
      race.ghostSamples.push([Math.round(race.time * 100) / 100,
        Math.round(race.player.dist), Math.round(race.player.x * 100) / 100]);
    }
  }
  const p = race.player;
  if (p.drifting) spawnParticles(race, 'smoke', 3);
  if (p.offRoad && p.speed > 2600) spawnParticles(race, 'dust', 3);
  if (race.track.weather === 'rain' && p.speed > 5200) spawnParticles(race, 'spray', 2);
  for (const pt of race.particles) {
    pt.life += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy -= 60 * dt; pt.size += dt * 9;
  }
  race.particles = race.particles.filter((pt) => pt.life < pt.maxLife);
  for (const ev of events) handleRaceEvent(race, ev);
  updateEngineSound(p.speed / MAX_SPEED, p.nitroOn, !race.demo);
}

function handleRaceEvent(race, ev) {
  if (ev.type === 'lap') {
    if (ev.lap === race.track.laps) {
      race.placeAtFinalLap = playerPlace(race);
      race.message = 'FINAL LAP!';
    } else race.message = `LAP ${ev.lap} / ${race.track.laps}`;
    race.messageTimer = 1.8;
    playPickup();
  } else if (ev.type === 'scrape') { playScrape(); spawnParticles(race, 'spark', 10); }
  else if (ev.type === 'thud') { playThud(); spawnParticles(race, 'spark', 18); }
  else if (ev.type === 'spin') {
    race.message = `${ev.rival.name.toUpperCase()} SPINS OUT!`; race.messageTimer = 1.8;
  } else if (ev.type === 'pickup') {
    playPickup();
    race.message = ev.kind === 'nitro' ? '+ NITRO' : 'REPAIRED!';
    race.messageTimer = 1.1;
  } else if (ev.type === 'nitro') playNitro();
  else if (ev.type === 'finish' && !race.demo) finishRace();
}

function updateDemo(dt) {
  const race = G.demo;
  race.time += dt;
  const seg = findSegment(race.world.segments, wrapZ(race.player.dist + 2600, race.world.length));
  const input = { steer: clamp(-seg.curve * 0.16 - race.player.x * 0.7, -1, 1),
    throttle: true, brake: false, nitro: false, handbrake: false };
  race.player.speed = Math.min(race.player.speed + MAX_SPEED * 0.22 * dt, MAX_SPEED * 0.78);
  const events = [];
  const savedDist = race.player.dist;
  stepPlayerCar(race, input, race.stats, dt, events);
  race.player.speed = Math.max(race.player.speed, MAX_SPEED * 0.72);
  if (race.player.dist > race.world.length * 0.92) {
    G.demo = makeRace('single', TRACKS[0], { demo: true });
    stageDemoField(G.demo);
    return;
  }
  if (race.player.dist < savedDist) race.player.dist = savedDist;
  stepRivals(race, dt);
  for (const r of race.rivals) r.speed = Math.max(r.speed, MAX_SPEED * 0.7);
  G.skyOffset += seg.curve * 0.4 * dt;
}

export function stageDemoField(race) {
  race.player.dist = race.world.length * 0.32;
  race.player.speed = MAX_SPEED * 0.78;
  race.player.x = -0.18;
  race.rivals.forEach((r, i) => {
    r.dist = race.player.dist + 900 + i * 1500;
    r.speed = MAX_SPEED * 0.76;
    r.mood = ['drafting', 'chasing', 'aggressive', 'defending', 'cruising', 'chasing', 'cruising'][i];
    r.moodTimer = 9999;
  });
}

function activate(action, data) {
  ensureAudio(); playClick();
  const profile = G.profile;
  if (action === 'championship') startRace('championship', TRACKS[Math.min(profile.championshipRound, 11)]);
  else if (action === 'single' || action === 'timetrial' || action === 'freedrive') {
    G.pendingMode = action; G.screen = 'tracks'; G.menuCursor = 0;
  } else if (action === 'garage') { G.screen = 'garage'; G.menuCursor = 0; }
  else if (action === 'feats') { G.screen = 'feats'; G.menuCursor = 0; }
  else if (action === 'back') { G.screen = 'title'; G.menuCursor = 0; G.paused = false; }
  else if (action === 'track') {
    const track = TRACKS.find((t) => t.id === data);
    if (track) startRace(G.pendingMode, track);
  } else if (action === 'car') {
    const car = CARS.find((c) => c.id === data);
    if (profile.ownedCars.includes(data)) profile.carId = data;
    else if (car && profile.credits >= car.price) {
      profile.credits -= car.price; profile.ownedCars.push(data); profile.carId = data;
    }
    storeProfile(profile);
  } else if (action === 'part') {
    const part = PARTS.find((p) => p.id === data);
    if (part && !profile.parts.includes(data)
      && (!part.needs || profile.parts.includes(part.needs))
      && profile.credits >= part.price) {
      profile.credits -= part.price; profile.parts.push(data); storeProfile(profile);
    }
  } else if (action === 'tyre') { profile.tyreId = data; storeProfile(profile); }
  else if (action === 'again') {
    if (G.lastRace.mode === 'championship' && profile.championshipRound < 12)
      startRace('championship', TRACKS[profile.championshipRound]);
    else startRace(G.lastRace.mode, G.lastRace.track);
  }
}

function onTap(key) {
  ensureAudio();
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (G.screen === 'race') {
    if (key === 'p' || key === 'escape') G.paused = !G.paused;
    if (key === 'r' && G.race) startRace(G.race.mode, G.race.track);
    if (key === 'q' && G.paused) { G.screen = 'title'; G.paused = false; updateEngineSound(0, false, false); }
    return;
  }
  if (key === 'arrowdown' || key === 's') G.menuCursor++;
  else if (key === 'arrowup' || key === 'w') G.menuCursor--;
  else if (key === 'arrowright' || key === 'd') G.menuCursor += G.screen === 'garage' || G.screen === 'tracks' ? 1 : 0;
  else if (key === 'arrowleft' || key === 'a') G.menuCursor -= G.screen === 'garage' || G.screen === 'tracks' ? 1 : 0;
  else if (key === 'enter' || key === ' ') {
    const btn = G.buttons[clamp(G.menuCursor, 0, G.buttons.length - 1)];
    if (btn) activate(btn.action, btn.data);
  } else if (key === 'escape' || key === 'backspace') activate('back');
  if (G.buttons.length) G.menuCursor = clamp(G.menuCursor, 0, G.buttons.length - 1);
}

function onClick(x, y) {
  if (G.screen === 'race') { ensureAudio(); return; }
  const btn = G.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (btn) activate(btn.action, btn.data);
}

function draw() {
  G.buttons = [];
  G.mouse = mouseState();
  ctx.save();
  const activeRace = G.screen === 'race' || G.screen === 'results' ? (G.race || G.demo) : G.demo;
  activeRace.hideTags = G.screen !== 'race';
  activeRace.hidePlayerCar = G.screen !== 'race' && G.screen !== 'title';
  if (activeRace && activeRace.shake > 0) {
    ctx.translate((Math.random() - 0.5) * activeRace.shake * 11,
      (Math.random() - 0.5) * activeRace.shake * 8);
  }
  if (G.screen === 'race') {
    drawRaceWorld(ctx, G.race, G.skyOffset);
    drawRaceHud(ctx, G.race);
    if (G.paused) drawPauseOverlay(ctx);
  } else {
    drawRaceWorld(ctx, activeRace, G.skyOffset);
    if (G.screen === 'title') drawTitleScreen(ctx, G);
    else if (G.screen === 'garage') drawGarageScreen(ctx, G);
    else if (G.screen === 'tracks') drawTrackSelectScreen(ctx, G);
    else if (G.screen === 'results') drawResultsScreen(ctx, G);
    else if (G.screen === 'feats') drawFeatsScreen(ctx, G);
  }
  ctx.restore();
  if (G.buttons.length) G.menuCursor = clamp(G.menuCursor, 0, G.buttons.length - 1);
}

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  G.time += dt;
  if (!G.shotMode) {
    if (G.screen === 'race' && !G.paused) {
      const input = driveInput();
      updateRace(G.race, dt / 2, input);
      if (G.screen === 'race') updateRace(G.race, dt / 2, input);
    } else if (G.screen !== 'race' && G.screen !== 'results') updateDemo(dt);
  }
  draw();
  if (G.shotMode) window.__shotReady = true;
  requestAnimationFrame(frame);
}

G.demo = makeRace('single', TRACKS[0], { demo: true });
stageDemoField(G.demo);
installInput(canvas, onTap, onClick);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(G, shot, { makeRace, startRace, stageDemoField });
window.__game = G;
window.__test = {
  startRace: (mode, trackId) => startRace(mode, TRACKS.find((t) => t.id === trackId) || TRACKS[0]),
  step: (seconds, input = {}) => {
    const full = { steer: 0, throttle: true, brake: false, nitro: false, handbrake: false, ...input };
    if (G.race.state === 'countdown') { G.race.countdown = 0; updateRace(G.race, 0.01, full); }
    let remaining = seconds;
    while (remaining > 0 && G.screen === 'race') {
      const dt = Math.min(1 / 60, remaining);
      // A competent test driver: steer for the racing line, brake for sharp curves.
      const seg = findSegment(G.race.world.segments, wrapZ(G.race.player.dist + 3200, G.race.world.length));
      const auto = { ...full };
      if (input.autoSteer) {
        auto.steer = clamp(-seg.curve * 0.14 - G.race.player.x * 0.8, -1, 1);
        auto.brake = Math.abs(seg.curve) > 4.4 && G.race.player.speed > MAX_SPEED * 0.62;
        auto.throttle = !auto.brake;
      }
      updateRace(G.race, dt, auto);
      remaining -= dt;
    }
    return window.__test.state();
  },
  state: () => ({
    screen: G.screen,
    place: G.race ? playerPlace(G.race) : null,
    lap: G.race ? Math.floor(G.race.player.dist / G.race.world.length) + 1 : null,
    speed: G.race ? Math.round(G.race.player.speed) : null,
    dist: G.race ? Math.round(G.race.player.dist) : null,
    raceDist: G.race ? G.race.raceDist : null,
    time: G.race ? Math.round(G.race.time * 10) / 10 : null,
    damage: G.race ? Math.round(G.race.player.damage) : null,
    rivals: G.race ? G.race.rivals.map((r) => `${r.short}:${r.mood}:${Math.round(r.dist)}`) : [],
  }),
};
requestAnimationFrame(frame);
