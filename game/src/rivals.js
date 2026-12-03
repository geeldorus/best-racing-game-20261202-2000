// Seven named rivals. Each has a personality, a car silhouette and a readable
// mood: CRUISING, CHASING, DRAFTING, AGGRESSIVE, DEFENDING or SPUN OUT. The
// mood is shown over the car and in the standings tower, and it drives pace.
import { clamp } from './config.js';

export const RIVALS = [
  { id: 'mara', name: 'Mara Quill', short: 'MARA', shape: 'proto', color: '#c0392b', accent: '#ffffff',
    skill: 0.985, aggression: 0.55, quote: '“I brake where the lanterns blur.”' },
  { id: 'theo', name: 'Theo Brine', short: 'THEO', shape: 'coupe', color: '#2471a3', accent: '#f2b63c',
    skill: 0.965, aggression: 0.35, quote: '“Smooth is fast. Salt is slow.”' },
  { id: 'ines', name: 'Ines Solace', short: 'INES', shape: 'roadster', color: '#e67e22', accent: '#10202e',
    skill: 0.975, aggression: 0.7, quote: '“Give me rain and a reason.”' },
  { id: 'kaspar', name: 'Kaspar Flint', short: 'KASPAR', shape: 'muscle', color: '#2e4053', accent: '#e74c3c',
    skill: 0.955, aggression: 0.9, quote: '“The corner is mine. So is yours.”' },
  { id: 'odette', name: 'Odette Marrow', short: 'ODETTE', shape: 'gt', color: '#7d3c98', accent: '#f9e79f',
    skill: 0.98, aggression: 0.45, quote: '“I count gears like rosary beads.”' },
  { id: 'rurik', name: 'Rurik Vane', short: 'RURIK', shape: 'hatch', color: '#117a65', accent: '#ffffff',
    skill: 0.945, aggression: 0.6, quote: '“Small car. Large opinions.”' },
  { id: 'sana', name: 'Sana Tidewell', short: 'SANA', shape: 'coupe', color: '#d4ac0d', accent: '#7d1f2d',
    skill: 0.97, aggression: 0.5, quote: '“The tide always comes back. So do I.”' },
];

export const MOODS = {
  cruising: { label: 'CRUISING', color: '#bfe3f2', pace: 0.965 },
  chasing: { label: 'CHASING', color: '#f2b63c', pace: 1.0 },
  drafting: { label: 'DRAFTING', color: '#82e0aa', pace: 1.02 },
  aggressive: { label: 'AGGRESSIVE', color: '#ec7063', pace: 1.02 },
  defending: { label: 'DEFENDING', color: '#f5b7e8', pace: 0.985 },
  spun: { label: 'SPUN OUT', color: '#f9e79f', pace: 0.25 },
};

// Decide a rival's mood from the race around them. `gapAhead`/`gapBehind` are
// seconds to the nearest car; `playerNear` means Juno is right there.
export function updateRivalMood(rival, gapAhead, gapBehind, playerNear, raceTime) {
  if (rival.spinTimer > 0) { rival.mood = 'spun'; return; }
  if (rival.moodTimer > raceTime) return; // moods stick for a few seconds
  let mood = 'cruising';
  if (gapAhead < 0.55) mood = 'drafting';
  else if (gapAhead < 1.6) mood = rival.aggression > 0.65 ? 'aggressive' : 'chasing';
  else if (playerNear && gapBehind < 0.8) mood = 'defending';
  else if (gapBehind < 1.2 && rival.aggression > 0.6) mood = 'aggressive';
  rival.mood = mood;
  rival.moodTimer = raceTime + 2.5;
}

// Target speed for a rival on this curve, with rubber-banding that keeps the
// field close for a whole race without ever feeling scripted.
export function rivalTargetSpeed(rival, curve, maxSpeed, gapToPlayer, trackDiff) {
  const mood = MOODS[rival.mood] || MOODS.cruising;
  const cornerLimit = maxSpeed * clamp(1 - Math.abs(curve) * 0.055, 0.52, 1);
  let target = Math.min(maxSpeed * rival.skill * mood.pace, cornerLimit * (0.92 + rival.skill * 0.14));
  target *= 0.972;
  target *= 1 + clamp(gapToPlayer, -14, 14) * 0.006;      // gentle catch-up
  target *= 1 + (trackDiff - 1) * 0.006;                    // later ports are quicker
  if (rival.spinTimer > 0) target = maxSpeed * 0.22;
  return target;
}
