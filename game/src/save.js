// Profile persistence: credits, garage, championship points, best times,
// medals, feats and the time-trial ghost. Stored locally, never sent anywhere.
import { POINTS_TABLE } from './config.js';
import { RIVALS } from './rivals.js';
import { medalTargets } from './tracks.js';

const KEY = 'copper-harbour-gp-v1';

export const FEATS = [
  { id: 'first-win', name: 'First Bell', desc: 'Win any race' },
  { id: 'podium', name: 'Harbour Podium', desc: 'Finish in the top three' },
  { id: 'clean', name: 'Clean Quay', desc: 'Finish with under 10% damage' },
  { id: 'draft', name: 'Slipstream Poet', desc: 'Draft rivals for 20 seconds in a race' },
  { id: 'drift', name: 'Lantern Drift', desc: 'Hold one drift for 3 seconds' },
  { id: 'night', name: 'Night Owl', desc: 'Podium in a night race' },
  { id: 'rain', name: 'Rain Dancer', desc: 'Podium in the rain' },
  { id: 'comeback', name: 'Tide Turner', desc: 'Gain 4 places on the final lap' },
  { id: 'photo', name: 'Photo Finish', desc: 'Win by under half a second' },
  { id: 'collector', name: 'Fleet Keeper', desc: 'Own three cars' },
  { id: 'gold', name: 'Gold Harbour', desc: 'Earn a gold medal time' },
  { id: 'champion', name: 'Champion of Bells', desc: 'Win the twelve-port championship' },
];

export function freshProfile() {
  return {
    credits: 500, carId: 'sparrow', tyreId: 'medium', ownedCars: ['sparrow'], parts: [],
    points: { JUNO: 0 }, wins: 0, races: 0, feats: [], bestTimes: {}, medals: {}, ghosts: {},
    championshipRound: 0, champion: false,
  };
}
export function loadProfile() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshProfile();
    return { ...freshProfile(), ...JSON.parse(raw) };
  } catch { return freshProfile(); }
}
export function storeProfile(profile) {
  try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch { /* private mode */ }
}
export function championshipStandings(profile) {
  const rows = [{ name: 'Juno Vale', short: 'JUNO', points: profile.points.JUNO || 0, you: true }];
  for (const r of RIVALS) rows.push({ name: r.name, short: r.short, points: profile.points[r.short] || 0 });
  return rows.sort((a, b) => b.points - a.points);
}
export function totalPoints(profile) { return profile.points.JUNO || 0; }

// Apply a finished race: points, credits, medal, best time and any new feats.
// Returns a summary the results screen can celebrate.
export function recordRaceResult(profile, race) {
  const summary = { points: 0, credits: 0, medal: null, newFeats: [], bestTime: false };
  profile.races++;
  if (race.mode !== 'timetrial' && race.mode !== 'freedrive') {
    race.order.forEach((entry, i) => {
      const pts = POINTS_TABLE[i] || 0;
      profile.points[entry.short] = (profile.points[entry.short] || 0) + pts;
      if (entry.short === 'JUNO') summary.points = pts;
    });
    if (race.mode === 'championship') {
      profile.championshipRound = Math.min(12, profile.championshipRound + 1);
      if (profile.championshipRound >= 12 && championshipStandings(profile)[0].you) profile.champion = true;
    }
  }
  const placeBonus = [900, 650, 500, 380, 300, 240, 190, 150][race.playerPlace - 1] || 120;
  summary.credits = race.mode === 'freedrive' ? 60 : placeBonus + race.track.diff * 60;
  profile.credits += summary.credits;
  if (race.playerPlace === 1) profile.wins++;

  const prevBest = profile.bestTimes[race.track.id];
  if (!prevBest || race.playerTime < prevBest) {
    profile.bestTimes[race.track.id] = race.playerTime;
    summary.bestTime = true;
  }
  const [gold, silver, bronze] = medalTargets(race.track);
  const medal = race.playerTime <= gold ? 'GOLD' : race.playerTime <= silver ? 'SILVER'
    : race.playerTime <= bronze ? 'BRONZE' : null;
  const rank = { GOLD: 3, SILVER: 2, BRONZE: 1 };
  if (medal && (rank[medal] > (rank[profile.medals[race.track.id]] || 0))) profile.medals[race.track.id] = medal;
  summary.medal = medal;

  const award = (id, cond) => {
    if (cond && !profile.feats.includes(id)) { profile.feats.push(id); summary.newFeats.push(id); }
  };
  award('first-win', race.playerPlace === 1);
  award('podium', race.playerPlace <= 3);
  award('clean', race.damage < 10);
  award('draft', race.draftSeconds >= 20);
  award('drift', race.longestDrift >= 3);
  award('night', race.track.sky === 'night' && race.playerPlace <= 3);
  award('rain', race.track.weather === 'rain' && race.playerPlace <= 3);
  award('comeback', race.finalLapGain >= 4);
  award('photo', race.playerPlace === 1 && race.winMargin < 0.5);
  award('collector', profile.ownedCars.length >= 3);
  award('gold', medal === 'GOLD');
  award('champion', profile.champion);
  storeProfile(profile);
  return summary;
}
