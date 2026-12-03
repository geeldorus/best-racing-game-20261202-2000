// The twelve harbours of the championship. Each track is a recipe of road
// pieces [segments, curve, hill] plus a palette, weather, scenery kind and a
// minimap outline with a shape you can recognise at a glance.
export const TRACKS = [
  { id: 'lantern-quay', name: 'Lantern Quay', port: 'Port Sable', laps: 3, weather: 'clear', sky: 'dusk',
    scenery: 'lanterns', unlock: 0, diff: 1, blurb: 'Paper lanterns, a lighthouse hairpin and the friendliest first corner in the series.',
    pal: { skyTop: '#2b4a7a', skyBot: '#f2a65a', far: '#274b63', groundA: '#2e6b5e', groundB: '#2a6256', roadA: '#4a4f57', roadB: '#454a52', rumbleA: '#e8e3d5', rumbleB: '#c0392b', lane: '#f5eeda' },
    pieces: [[90,0,0],[70,2,6],[60,0,-4],[80,-3,0],[50,0,8],[70,4,-6],[60,0,0],[90,-2,4],[55,5,0],[70,0,-8],[80,3,6],[60,-4,0],[90,0,0],[65,2,-5],[75,-3,5],[90,0,0]],
    map: [[.18,.78],[.30,.30],[.52,.16],[.78,.24],[.86,.52],[.68,.66],[.74,.84],[.44,.90],[.20,.88]] },
  { id: 'cranes-row', name: 'Cranes Row', port: 'Kettleholm', laps: 3, weather: 'clear', sky: 'day',
    scenery: 'cranes', unlock: 0, diff: 1, blurb: 'Container cranes lean over three flat-out kinks. Drafting pays here.',
    pal: { skyTop: '#3a7bd5', skyBot: '#bfe3f2', far: '#5b84a8', groundA: '#7a8b6f', groundB: '#71825f', roadA: '#50545c', roadB: '#4b4f57', rumbleA: '#f0ead8', rumbleB: '#2471a3', lane: '#ffffff' },
    pieces: [[110,0,0],[60,3,0],[90,0,4],[60,-3,-4],[100,0,0],[70,4,6],[60,0,-6],[80,-4,0],[110,0,0],[65,2,5],[75,-2,-5],[95,0,0],[70,5,0],[60,0,0],[90,-3,3],[100,0,-3]],
    map: [[.12,.62],[.34,.62],[.40,.28],[.66,.28],[.72,.62],[.88,.62],[.88,.84],[.12,.84]] },
  { id: 'palm-breakwater', name: 'Palm Breakwater', port: 'Isla Verdant', laps: 3, weather: 'clear', sky: 'day',
    scenery: 'palms', unlock: 10, diff: 2, blurb: 'A causeway of palms and sea spray; the long right-hander eats tyres.',
    pal: { skyTop: '#1f8ac0', skyBot: '#cdeffd', far: '#2e7d8c', groundA: '#e3cf9e', groundB: '#dbc391', roadA: '#555a60', roadB: '#50545a', rumbleA: '#ffffff', rumbleB: '#16a085', lane: '#fffbe8' },
    pieces: [[80,0,0],[90,3,4],[70,0,-4],[60,-5,0],[80,0,6],[90,2,-6],[55,-4,0],[85,0,0],[70,5,5],[60,0,-5],[95,-2,0],[65,3,7],[75,0,-7],[80,-3,0],[90,0,0]],
    map: [[.14,.80],[.22,.34],[.48,.14],[.80,.20],[.88,.48],[.62,.60],[.70,.84],[.36,.90]] },
  { id: 'foghorn-steps', name: 'Foghorn Steps', port: 'Greywater', laps: 3, weather: 'fog', sky: 'dawn',
    scenery: 'pines', unlock: 25, diff: 2, blurb: 'Fog swallows the braking boards. Learn the steps or kiss the pines.',
    pal: { skyTop: '#7d94a6', skyBot: '#d8e2e2', far: '#5d7684', groundA: '#46685a', groundB: '#406154', roadA: '#4c5157', roadB: '#474c52', rumbleA: '#e8e3d5', rumbleB: '#7d3c98', lane: '#f2f2e8' },
    pieces: [[70,0,10],[60,3,-8],[55,-4,12],[70,0,-10],[60,5,0],[75,-3,9],[50,0,-12],[80,2,6],[60,-5,-6],[70,0,11],[65,4,-9],[80,-2,0],[70,0,0],[60,3,7],[85,0,-7]],
    map: [[.20,.86],[.16,.44],[.38,.18],[.62,.34],[.84,.16],[.88,.58],[.64,.78],[.40,.66]] },
  { id: 'copper-market', name: 'Copper Market', port: 'Vessalune', laps: 3, weather: 'clear', sky: 'dusk',
    scenery: 'city', unlock: 45, diff: 3, blurb: 'Street circuit through the old market; walls, awnings and no run-off.',
    pal: { skyTop: '#4a3a6b', skyBot: '#e88ca0', far: '#3d3460', groundA: '#8a6f5c', groundB: '#806552', roadA: '#45424e', roadB: '#403d48', rumbleA: '#f5eeda', rumbleB: '#e07840', lane: '#ffe9b8' },
    pieces: [[60,0,0],[45,6,0],[70,0,3],[45,-6,-3],[65,3,0],[50,-3,4],[75,0,-4],[45,7,0],[60,0,0],[50,-7,2],[70,2,-2],[55,-4,0],[65,0,5],[50,5,-5],[80,0,0],[60,-3,0]],
    map: [[.16,.82],[.16,.30],[.42,.30],[.42,.58],[.66,.58],[.66,.18],[.86,.18],[.86,.82]] },
  { id: 'rain-spindle', name: 'Rain Spindle', port: 'Port Sable', laps: 3, weather: 'rain', sky: 'storm',
    scenery: 'lanterns', unlock: 70, diff: 3, blurb: 'The quay at night in the rain. Soft tyres or a long walk home.',
    pal: { skyTop: '#16283e', skyBot: '#3d5a73', far: '#1d3448', groundA: '#24484c', groundB: '#204145', roadA: '#3c434c', roadB: '#383f47', rumbleA: '#dfe6ea', rumbleB: '#c0392b', lane: '#cfe8f2' },
    pieces: [[85,0,0],[65,-3,5],[60,4,-5],[80,0,0],[55,6,6],[70,-2,-6],[65,0,8],[60,-5,-8],[90,2,0],[55,0,4],[75,-4,-4],[65,3,0],[85,0,0],[60,-3,6],[80,0,-6]],
    map: [[.24,.88],[.14,.50],[.34,.16],[.64,.22],[.88,.44],[.76,.80],[.48,.70]] },
  { id: 'windmill-ridge', name: 'Windmill Ridge', port: 'Ostervale', laps: 3, weather: 'clear', sky: 'day',
    scenery: 'windmills', unlock: 100, diff: 3, blurb: 'Crest after crest past the windmills; the car goes light at the top.',
    pal: { skyTop: '#4a90d9', skyBot: '#dff2e0', far: '#6b9a7d', groundA: '#6fae5a', groundB: '#65a352', roadA: '#52565e', roadB: '#4d5159', rumbleA: '#ffffff', rumbleB: '#d35400', lane: '#ffffff' },
    pieces: [[70,0,14],[60,2,-12],[70,-3,15],[55,0,-14],[75,4,10],[60,-4,-10],[70,0,16],[65,3,-15],[60,-2,8],[80,0,-8],[65,5,12],[70,-5,-12],[75,0,0],[60,2,9],[85,0,-9]],
    map: [[.12,.70],[.30,.24],[.55,.38],[.72,.14],[.90,.42],[.78,.78],[.44,.88],[.18,.86]] },
  { id: 'ember-docks', name: 'Ember Docks', port: 'Kettleholm', laps: 3, weather: 'clear', sky: 'night',
    scenery: 'cranes', unlock: 135, diff: 4, blurb: 'Floodlit dockyards, glowing gantries and rivals who brake very late.',
    pal: { skyTop: '#0d1b2e', skyBot: '#274b63', far: '#14283c', groundA: '#2c3e46', groundB: '#27383f', roadA: '#3f454e', roadB: '#3a4048', rumbleA: '#f2b63c', rumbleB: '#1a1a22', lane: '#ffe9b8' },
    pieces: [[95,0,0],[55,5,4],[75,0,-4],[55,-5,0],[85,3,7],[60,0,-7],[70,-4,0],[90,0,0],[55,6,-5],[75,-2,5],[65,0,0],[60,4,8],[80,-4,-8],[90,0,0]],
    map: [[.14,.84],[.14,.36],[.38,.20],[.60,.44],[.84,.24],[.88,.70],[.58,.86],[.32,.68]] },
  { id: 'cliff-choir', name: 'Cliff Choir', port: 'Greywater', laps: 3, weather: 'clear', sky: 'dawn',
    scenery: 'cliffs', unlock: 175, diff: 4, blurb: 'Switchbacks carved into singing cliffs. Brake early, believe late.',
    pal: { skyTop: '#5a7fb8', skyBot: '#f6c177', far: '#6b7f9e', groundA: '#9a8a72', groundB: '#908066', roadA: '#4e4a4e', roadB: '#49454a', rumbleA: '#ffffff', rumbleB: '#922b21', lane: '#fff3d6' },
    pieces: [[60,0,8],[50,7,-6],[55,-7,10],[50,7,-10],[65,0,6],[50,-6,-6],[60,6,9],[55,0,-9],[50,-7,4],[70,3,-4],[55,-3,11],[65,0,-11],[60,5,0],[75,0,0],[65,-4,5],[80,0,-5]],
    map: [[.18,.88],[.30,.58],[.16,.34],[.44,.16],[.66,.40],[.86,.22],[.84,.66],[.56,.84]] },
  { id: 'saffron-causeway', name: 'Saffron Causeway', port: 'Isla Verdant', laps: 3, weather: 'rain', sky: 'dusk',
    scenery: 'palms', unlock: 220, diff: 4, blurb: 'A flooded causeway at sunset; aquaplaning is a steering input here.',
    pal: { skyTop: '#6b4a7a', skyBot: '#f2994a', far: '#54486e', groundA: '#c9a86a', groundB: '#be9c5e', roadA: '#4a4550', roadB: '#45404b', rumbleA: '#fff3d6', rumbleB: '#117a65', lane: '#ffe9b8' },
    pieces: [[100,0,0],[70,3,5],[65,-4,-5],[85,0,0],[60,5,7],[75,-3,-7],[70,0,0],[55,-6,4],[90,2,-4],[65,0,6],[70,4,-6],[85,-2,0],[95,0,0]],
    map: [[.10,.66],[.36,.30],[.62,.44],[.88,.26],[.90,.62],[.60,.84],[.30,.78]] },
  { id: 'iron-orchard', name: 'Iron Orchard', port: 'Ostervale', laps: 3, weather: 'fog', sky: 'day',
    scenery: 'pines', unlock: 270, diff: 5, blurb: 'Orchard rows and iron gates in the mist; every apex looks the same.',
    pal: { skyTop: '#8aa8b8', skyBot: '#e6ecd8', far: '#6d8a7a', groundA: '#5d8a4e', groundB: '#548046', roadA: '#4c5157', roadB: '#474c52', rumbleA: '#f0ead8', rumbleB: '#6c3483', lane: '#ffffff' },
    pieces: [[65,0,6],[55,-6,-6],[70,3,9],[50,6,-9],[75,0,0],[55,-5,7],[65,5,-7],[60,0,12],[55,-4,-12],[80,2,0],[50,7,5],[70,-3,-5],[65,0,0],[60,4,8],[85,0,-8]],
    map: [[.22,.86],[.14,.40],[.40,.14],[.58,.42],[.82,.18],[.88,.60],[.62,.86],[.40,.64]] },
  { id: 'champions-bell', name: "Champion's Bell", port: 'Vessalune', laps: 4, weather: 'clear', sky: 'night',
    scenery: 'city', unlock: 330, diff: 5, blurb: 'The finale: four laps under the bell tower. Win here and the harbour rings.',
    pal: { skyTop: '#101c33', skyBot: '#7a4a6b', far: '#1c2c47', groundA: '#4a4258', groundB: '#443c50', roadA: '#403d4a', roadB: '#3b3845', rumbleA: '#f2b63c', rumbleB: '#7d1f2d', lane: '#ffe9b8' },
    pieces: [[90,0,0],[60,4,8],[70,-5,-8],[80,0,0],[55,7,5],[70,-3,-5],[65,0,12],[60,-6,-12],[85,3,0],[55,0,6],[75,-4,-6],[65,5,9],[80,0,-9],[90,0,0],[60,-3,0],[85,2,0]],
    map: [[.16,.80],[.28,.26],[.52,.12],[.80,.30],[.86,.62],[.60,.74],[.66,.90],[.34,.90]] },
];

export function trackSegmentCount(track) {
  return track.pieces.reduce((n, p) => n + p[0], 0);
}
export function trackParLapSeconds(track) {
  // A clean lap at roughly 84% of top speed, adjusted for corners and weather.
  const base = (trackSegmentCount(track) * 200) / (12400 * 0.84);
  const weather = track.weather === 'rain' ? 1.12 : track.weather === 'fog' ? 1.06 : 1;
  return base * weather * (1 + track.diff * 0.012);
}
export function medalTargets(track) {
  const total = trackParLapSeconds(track) * track.laps;
  return [total * 0.98, total * 1.10, total * 1.26];
}
