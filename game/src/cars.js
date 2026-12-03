// The garage: six cars told apart by silhouette, twelve parts in six upgrade
// lines, and three tyre compounds that trade grip against wear and weather.
export const CARS = [
  { id: 'sparrow', name: 'Sparrow Hatch', shape: 'hatch', color: '#e07840', accent: '#fff6e3', price: 0,
    speed: 0.95, accel: 1.0, grip: 1.0, armour: 0.9, blurb: 'Juno’s faithful hatch. Honest, light, forgiving.' },
  { id: 'kestrel', name: 'Kestrel Coupe', shape: 'coupe', color: '#2471a3', accent: '#bfe3f2', price: 600,
    speed: 0.97, accel: 0.98, grip: 0.98, armour: 0.95, blurb: 'A slippery coupe that loves the draft.' },
  { id: 'marlin', name: 'Marlin Roadster', shape: 'roadster', color: '#16a085', accent: '#e8fff6', price: 1400,
    speed: 1.0, accel: 1.05, grip: 1.04, armour: 0.8, blurb: 'Open top, sharp nose, nervous in the rain.' },
  { id: 'bison', name: 'Bison Muscle', shape: 'muscle', color: '#922b21', accent: '#f2b63c', price: 2200,
    speed: 1.03, accel: 0.92, grip: 0.92, armour: 1.25, blurb: 'All torque and elbows. Rivals move over.' },
  { id: 'viperfish', name: 'Viperfish Proto', shape: 'proto', color: '#6c3483', accent: '#f5b7e8', price: 3600,
    speed: 1.06, accel: 1.08, grip: 1.08, armour: 0.85, blurb: 'A prototype with a wing like a harbour crane.' },
  { id: 'lantern-gt', name: 'Lantern GT', shape: 'gt', color: '#f2b63c', accent: '#10202e', price: 5500,
    speed: 1.09, accel: 1.1, grip: 1.1, armour: 1.05, blurb: 'The harbour’s own GT. It glows because it wins.' },
];

export const PARTS = [
  { id: 'eng1', line: 'Engine', name: 'Harbour Tune', price: 300, speed: 0.02, blurb: '+2% top speed' },
  { id: 'eng2', line: 'Engine', name: 'Bellows Turbo', price: 900, speed: 0.04, needs: 'eng1', blurb: '+4% top speed' },
  { id: 'gear1', line: 'Gearing', name: 'Short Quay Gears', price: 300, accel: 0.05, blurb: '+5% acceleration' },
  { id: 'gear2', line: 'Gearing', name: 'Bell-Ringer Box', price: 850, accel: 0.09, needs: 'gear1', blurb: '+9% acceleration' },
  { id: 'aero1', line: 'Aero', name: 'Gullwing Splitter', price: 350, grip: 0.04, blurb: '+4% corner grip' },
  { id: 'aero2', line: 'Aero', name: 'Crane Wing', price: 950, grip: 0.08, needs: 'aero1', blurb: '+8% corner grip' },
  { id: 'brake1', line: 'Brakes', name: 'Anchor Pads', price: 250, brake: 0.18, blurb: 'Brake 18% harder' },
  { id: 'brake2', line: 'Brakes', name: 'Foghorn Discs', price: 700, brake: 0.34, needs: 'brake1', blurb: 'Brake 34% harder' },
  { id: 'nitro1', line: 'Nitro', name: 'Copper Bottle', price: 400, nitro: 0.35, blurb: 'Nitro tank +35%' },
  { id: 'nitro2', line: 'Nitro', name: 'Twin Lanterns', price: 1000, nitro: 0.7, needs: 'nitro1', blurb: 'Nitro tank +70%' },
  { id: 'arm1', line: 'Armour', name: 'Quay Plating', price: 300, armour: 0.3, blurb: 'Take 30% less damage' },
  { id: 'arm2', line: 'Armour', name: 'Breakwater Frame', price: 800, armour: 0.55, needs: 'arm1', blurb: 'Take 55% less damage' },
];

export const TYRES = [
  { id: 'soft', name: 'Soft Slicks', grip: 1.09, wear: 1.7, wet: 0.82, blurb: 'Fastest dry grip.' },
  { id: 'medium', name: 'Harbour Mediums', grip: 1.0, wear: 1.0, wet: 0.94, blurb: 'All-weather compromise.' },
  { id: 'wet', name: 'Rain Grooves', grip: 0.94, wear: 0.65, wet: 1.12, blurb: 'Slow dry, magic in storms.' },
];

export function computeCarStats(profile) {
  const car = CARS.find((c) => c.id === profile.carId) || CARS[0];
  const tyre = TYRES.find((t) => t.id === profile.tyreId) || TYRES[1];
  const stats = { car, tyre, speed: car.speed, accel: car.accel, grip: car.grip * tyre.grip,
    armour: car.armour, brake: 1, nitroTank: 1, wearRate: tyre.wear, wetGrip: tyre.wet };
  for (const part of PARTS) {
    if (!profile.parts.includes(part.id)) continue;
    if (part.speed) stats.speed += part.speed;
    if (part.accel) stats.accel += part.accel;
    if (part.grip) stats.grip += part.grip;
    if (part.brake) stats.brake += part.brake;
    if (part.nitro) stats.nitroTank += part.nitro;
    if (part.armour) stats.armour += part.armour;
  }
  return stats;
}
