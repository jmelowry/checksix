// Callsigns: two random words in the spirit of Leonida (coast, neon, wildlife, cars, weather).
// Generated server-side only, so there's nothing user-typed to moderate. Neutral words by design:
// no weapons, drugs or violence.
export const ADJECTIVES = [
  'Neon', 'Velvet', 'Chrome', 'Midnight', 'Sunset', 'Electric', 'Golden', 'Lucky', 'Salty', 'Tropical',
  'Rusty', 'Pastel', 'Turbo', 'Silent', 'Swamp', 'Coastal', 'Hazy', 'Glitter', 'Radio', 'Retro',
  'Static', 'Cosmic', 'Lazy', 'Wild', 'Smooth', 'Shady', 'Laser', 'Copper', 'Crystal', 'Marble',
  'Ocean', 'Palm', 'Pink', 'Scarlet', 'Silver', 'Solar', 'Stormy', 'Sugar', 'Thunder', 'Twilight',
  'Vapor', 'Velour', 'Bayou', 'Citrus', 'Coral', 'Diamond', 'Disco', 'Dusty', 'Jade', 'Lime',
  'Lunar', 'Mango', 'Minty', 'Nitro', 'Rogue', 'Slick', 'Tidal', 'Sly', 'Breezy', 'Hot Pink',
  'Moonlit', 'Sandy', 'Sunny', 'Funky', 'Groovy', 'Glossy', 'Cherry', 'Indigo', 'Saltwater', 'Highway',
];
export const NOUNS = [
  'Gator', 'Flamingo', 'Manatee', 'Pelican', 'Heron', 'Iguana', 'Panther', 'Marlin', 'Barracuda', 'Dolphin',
  'Stingray', 'Raccoon', 'Possum', 'Mongoose', 'Coyote', 'Hawk', 'Osprey', 'Egret', 'Toucan', 'Parrot',
  'Tortoise', 'Shark', 'Snapper', 'Tarpon', 'Seahorse', 'Swordfish', 'Cruiser', 'Convertible', 'Speedboat', 'Jetski',
  'Lowrider', 'Roadster', 'Hotrod', 'Comet', 'Cassette', 'Jukebox', 'Mirage', 'Drifter', 'Dreamer', 'Rascal',
  'Maverick', 'Ace', 'Jackpot', 'Highroller', 'Lounge', 'Tiki', 'Breeze', 'Riptide', 'Sundown', 'Boulevard',
  'Causeway', 'Marina', 'Motel', 'Arcade', 'Mixtape', 'Racer', 'Wildcard', 'Daydream', 'Heatwave', 'Lagoon',
  'Bandit', 'Hustler', 'Skyline', 'Boardwalk', 'Moped', 'Sunbather', 'Beachcomber', 'Nightowl', 'Roller', 'Cabana',
];

const pick = (list) => list[crypto.getRandomValues(new Uint32Array(1))[0] % list.length];
export function randomName() {
  for (;;) {
    const a = pick(ADJECTIVES), n = pick(NOUNS);
    if (!a.toLowerCase().includes(n.toLowerCase()) && !n.toLowerCase().includes(a.toLowerCase())) return `${a} ${n}`;
  }
}

// Unique (case-insensitive) among users, different from `current`. Falls back to a 2-digit suffix.
export async function uniqueName(db, current = '') {
  const taken = async (name) => !!(await db.prepare('SELECT 1 FROM users WHERE handle = ? COLLATE NOCASE').bind(name).first());
  for (let i = 0; i < 12; i++) {
    const name = randomName();
    if (name.toLowerCase() !== current.toLowerCase() && !(await taken(name))) return name;
  }
  for (;;) {
    const name = `${randomName()} ${String(crypto.getRandomValues(new Uint8Array(1))[0] % 90 + 10)}`;
    if (!(await taken(name))) return name;
  }
}

// Accounts made before callsigns had a 4-character code (e.g. 1ODB): give them a callsign.
export const isLegacyHandle = (h) => /^[A-Z0-9]{4}$/.test(h || '');
export async function ensureName(db, userId, handle) {
  if (!isLegacyHandle(handle)) return handle;
  const name = await uniqueName(db);
  await db.prepare('UPDATE users SET handle = ? WHERE id = ?').bind(name, userId).run();
  return name;
}
