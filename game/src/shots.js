// Deterministic screenshot staging: real game screens with a populated
// profile and a race frozen at its most readable moment, so the cover shows
// position, lap, speed, the gantry, rivals and their moods at a glance.
import { MAX_SPEED } from './config.js';
import { TRACKS } from './tracks.js';

function richProfile(G) {
  G.profile.credits = 3840;
  G.profile.ownedCars = ['sparrow', 'kestrel', 'marlin', 'bison'];
  G.profile.carId = 'marlin';
  G.profile.tyreId = 'soft';
  G.profile.parts = ['eng1', 'eng2', 'gear1', 'aero1', 'brake1', 'nitro1', 'arm1'];
  G.profile.points = { JUNO: 214, MARA: 228, ODETTE: 201, INES: 188, THEO: 172, SANA: 165, KASPAR: 149, RURIK: 131 };
  G.profile.wins = 4; G.profile.races = 17;
  G.profile.championshipRound = 8;
  G.profile.feats = ['first-win', 'podium', 'clean', 'draft', 'drift', 'night', 'rain', 'collector'];
  G.profile.medals = { 'lantern-quay': 'GOLD', 'cranes-row': 'GOLD', 'palm-breakwater': 'SILVER',
    'foghorn-steps': 'SILVER', 'copper-market': 'BRONZE', 'rain-spindle': 'SILVER' };
  G.profile.bestTimes = { 'lantern-quay': 61.2, 'cranes-row': 64.8, 'palm-breakwater': 69.3,
    'foghorn-steps': 71.6, 'copper-market': 62.4, 'rain-spindle': 74.1 };
}

export function stageShot(G, shot, helpers) {
  G.shotMode = shot;
  G.mouse = { x: -100, y: -100 };
  richProfile(G);
  if (shot === 'cover') stageCoverRace(G, helpers);
  else if (shot === 'garage') { G.screen = 'garage'; G.menuCursor = 99; }
  else if (shot === 'ports') { G.screen = 'tracks'; G.pendingMode = 'single'; G.menuCursor = 99; }
  else if (shot === 'results') stageResults(G, helpers);
  else if (shot === 'title') { G.screen = 'title'; G.menuCursor = 0; }
  else if (shot === 'feats') { G.screen = 'feats'; G.menuCursor = 99; }
}

function stageCoverRace(G, { startRace }) {
  startRace('championship', TRACKS[0]);
  const race = G.race;
  race.round = 0;
  race.state = 'racing';
  race.time = 74.3;
  const len = race.world.length;
  race.player.dist = len + len - 5400;      // lap 2, gantry ahead
  race.player.x = -0.28;
  race.player.speed = MAX_SPEED * 0.865;
  race.player.nitro = 72;
  race.player.nitroOn = true;
  race.player.drafting = true;
  race.player.damage = 18;
  race.player.tyreWear = 0.34;
  race.player.steerVis = 0.35;
  const gaps = [1500, 3600, -1900, -3400, -5200, -7100, -9200];
  const moods = ['defending', 'cruising', 'aggressive', 'drafting', 'chasing', 'cruising', 'chasing'];
  const lanes = [0.18, -0.42, 0.55, -0.1, 0.4, -0.55, 0.05];
  race.rivals.forEach((r, i) => {
    r.dist = race.player.dist + gaps[i];
    r.x = lanes[i];
    r.speed = MAX_SPEED * (0.84 - i * 0.012);
    r.mood = moods[i];
    r.moodTimer = 9999;
  });
  G.skyOffset = 2.4;
}

function stageResults(G, { startRace }) {
  startRace('championship', TRACKS[7]);
  const race = G.race;
  race.state = 'racing';
  race.time = 58.6;
  race.player.dist = race.world.length * 2.72;
  race.player.speed = MAX_SPEED * 0.7;
  race.player.x = 0.1;
  race.rivals.forEach((r, i) => {
    r.dist = race.player.dist + 1200 + i * 1700;
    r.speed = MAX_SPEED * 0.68;
    r.mood = ['chasing', 'aggressive', 'drafting', 'defending', 'cruising', 'chasing', 'cruising'][i];
    r.moodTimer = 9999;
  });
  const order = [
    { short: 'JUNO', name: 'Juno Vale', you: true, mood: null },
    { short: 'MARA', name: 'Mara Quill', mood: 'chasing' },
    { short: 'ODETTE', name: 'Odette Marrow', mood: 'defending' },
    { short: 'INES', name: 'Ines Solace', mood: 'aggressive' },
    { short: 'THEO', name: 'Theo Brine', mood: 'drafting' },
    { short: 'SANA', name: 'Sana Tidewell', mood: 'chasing' },
    { short: 'KASPAR', name: 'Kaspar Flint', mood: 'aggressive' },
    { short: 'RURIK', name: 'Rurik Vane', mood: 'cruising' },
  ];
  G.lastRace = {
    mode: 'championship', track: TRACKS[7], order, playerPlace: 1,
    playerTime: 58.6, damage: 22, stats: race.stats,
  };
  G.lastSummary = { points: 25, credits: 1140, medal: 'GOLD', newFeats: ['night', 'photo'], bestTime: true };
  G.screen = 'results';
  G.menuCursor = 99;
  G.skyOffset = 5.1;
}
