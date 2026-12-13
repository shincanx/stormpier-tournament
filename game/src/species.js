// Stormpier Tournament — data: species, rivals, upgrades, quests.
// Every fish has its own silhouette, markings and fight, so a catch reads
// as that species and not as a generic fish with a new name.

export const SPECIES = [
  { id: 'sardine', name: 'Storm Sardine', rarity: 'common', points: 40, kg: [0.1, 0.4],
    body: '#9fd8e8', belly: '#eaf7fb', fin: '#5aa7c4', mark: 'stripe', fight: 0.25, zone: 0 },
  { id: 'mackerel', name: 'Gale Mackerel', rarity: 'common', points: 70, kg: [0.4, 1.2],
    body: '#3e9db8', belly: '#dff3f7', fin: '#1f6f8a', mark: 'bars', fight: 0.4, zone: 0 },
  { id: 'perch', name: 'Pier Perch', rarity: 'common', points: 90, kg: [0.5, 1.6],
    body: '#f2a65a', belly: '#fdeeda', fin: '#c96f2e', mark: 'bars', fight: 0.45, zone: 1 },
  { id: 'bream', name: 'Lantern Bream', rarity: 'uncommon', points: 140, kg: [0.8, 2.4],
    body: '#ffd166', belly: '#fff3d6', fin: '#e09f3e', mark: 'spot', fight: 0.55, zone: 1 },
  { id: 'squid', name: 'Ink Squid', rarity: 'uncommon', points: 170, kg: [0.6, 2.0],
    body: '#c77dbb', belly: '#f3dff0', fin: '#96508c', mark: 'dots', fight: 0.6, zone: 1, shape: 'squid' },
  { id: 'bass', name: 'Breakwater Bass', rarity: 'uncommon', points: 210, kg: [1.2, 3.8],
    body: '#5b8e7d', belly: '#e6f2ec', fin: '#38614f', mark: 'stripe', fight: 0.7, zone: 2 },
  { id: 'ray', name: 'Kite Ray', rarity: 'rare', points: 320, kg: [2.0, 6.5],
    body: '#7d6ba8', belly: '#e9e4f5', fin: '#54457a', mark: 'dots', fight: 0.8, zone: 2, shape: 'ray' },
  { id: 'tuna', name: 'Tempest Tuna', rarity: 'rare', points: 420, kg: [4.0, 11.0],
    body: '#2e6fb7', belly: '#e3f0fb', fin: '#174a80', mark: 'stripe', fight: 0.95, zone: 2 },
  { id: 'koi', name: 'Ember Koi', rarity: 'rare', points: 520, kg: [1.5, 4.5],
    body: '#ff7b54', belly: '#ffe9df', fin: '#d94f30', mark: 'patch', fight: 0.85, zone: 1 },
  { id: 'eel', name: 'Lightning Eel', rarity: 'epic', points: 700, kg: [2.5, 7.0],
    body: '#ffe45e', belly: '#fffbe0', fin: '#d9b62a', mark: 'zigzag', fight: 1.1, zone: 2, shape: 'eel' },
  { id: 'marlin', name: 'Crown Marlin', rarity: 'epic', points: 950, kg: [9.0, 24.0],
    body: '#4361ee', belly: '#e6ebff', fin: '#2b3a9e', mark: 'bars', fight: 1.25, zone: 2, shape: 'marlin' },
  { id: 'whale', name: 'Moon Whale Calf', rarity: 'legendary', points: 1600, kg: [30.0, 55.0],
    body: '#8ecae6', belly: '#f4fbff', fin: '#5b93b8', mark: 'moon', fight: 1.4, zone: 2, shape: 'whale' },
];

export const RARITY_COLOR = {
  common: '#bfe6f2', uncommon: '#8be0a4', rare: '#6ec3ff', epic: '#d69bff', legendary: '#ffd166',
};

// Landing zones across the water: near the piles, the mid channel, the far
// storm line. Farther water holds bigger fish but the gust owns your cast.
export const ZONES = [
  { name: 'PILES', x0: 470, x1: 700, color: '#2ec4b6' },
  { name: 'CHANNEL', x0: 700, x1: 950, color: '#ffb703' },
  { name: 'STORM LINE', x0: 950, x1: 1240, color: '#ff6b6b' },
];

export function zoneOf(x) {
  for (let i = 0; i < ZONES.length; i++) if (x >= ZONES[i].x0 && x < ZONES[i].x1) return i;
  return x < ZONES[0].x0 ? 0 : 2;
}

// Weighted pick: the zone favours its own species, luck and quest bait
// tilt the table toward rarer fish.
export function pickSpecies(rng, zone, luck, questId) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = { common: 30, uncommon: 17, rare: 8, epic: 3.2, legendary: 0.7 }[s.rarity];
    if (s.zone === zone) w *= 2.6;
    if (s.zone > zone) w *= 0.35;
    w *= 1 + luck * ({ common: 0, uncommon: 0.25, rare: 0.8, epic: 1.6, legendary: 2.6 }[s.rarity]);
    if (s.id === questId) w *= 2.2;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export const RIVALS = [
  { name: 'MARA', title: 'the Metronome', color: '#ff6b6b', coat: '#c73e54', skill: 0.62, pace: 0.9,
    lines: ['Steady. Steady.', 'The gust is a metronome.', 'Again.'] },
  { name: 'JUN', title: 'the Gambler', color: '#ffd166', coat: '#e09f3e', skill: 0.5, pace: 1.25,
    lines: ['Storm line or nothing!', 'Big water, big fish!', 'Ha! Watch this cast!'] },
  { name: 'OLD PETR', title: 'the Lighthouse', color: '#8be0a4', coat: '#38614f', skill: 0.74, pace: 0.72,
    lines: ['The sea tells you. Listen.', 'Forty years on this pier.', 'Patience, kid.'] },
];

export const UPGRADES = [
  { id: 'rod', icon: 'ROD', name: 'Carbon Storm Rod', text: '+30% reel speed, line holds more tension.' },
  { id: 'bait', icon: 'BAIT', name: 'Glowworm Bait', text: 'Quest species bite far more often.' },
  { id: 'luck', icon: 'LUCK', name: 'Brass Lucky Hook', text: 'Rare and epic fish swim closer.' },
  { id: 'speed', icon: 'SPEED', name: 'Quick-Cast Gloves', text: 'Bites come faster, casts charge quicker.' },
  { id: 'crowd', icon: 'CROWD', name: 'Pier Megaphone', text: 'Crowd meter fills twice as fast.' },
  { id: 'line', icon: 'LINE', name: 'Braided Gale Line', text: 'Tension drains fast; surges hurt less.' },
];

export const ROUND_NAMES = ['FIRST GUST', 'RAIN SQUALL', 'THE CHANNEL', 'LIGHTNING', 'FINAL TEMPEST'];
