// Callsigns: two random words in the spirit of Leonida (coast, neon, wildlife, boats and cars, weather,
// space, music). About 210 x 210 = 44k combinations: room for 20k+ accounts with rare collisions.
// Generated server-side only, so there's nothing user-typed to moderate. Neutral words by design:
// no weapons, drugs or violence.
export const ADJECTIVES = [
  'Neon', 'Velvet', 'Chrome', 'Midnight', 'Sunset', 'Electric', 'Golden', 'Lucky', 'Salty', 'Tropical',
  'Rusty', 'Pastel', 'Turbo', 'Silent', 'Swamp', 'Coastal', 'Hazy', 'Glitter', 'Radio', 'Retro',
  'Static', 'Cosmic', 'Lazy', 'Wild', 'Smooth', 'Shady', 'Laser', 'Copper', 'Crystal', 'Marble',
  'Ocean', 'Palm', 'Pink', 'Scarlet', 'Silver', 'Solar', 'Stormy', 'Sugar', 'Thunder', 'Twilight',
  'Vapor', 'Velour', 'Bayou', 'Citrus', 'Coral', 'Diamond', 'Disco', 'Dusty', 'Jade', 'Lime',
  'Lunar', 'Mango', 'Minty', 'Nitro', 'Rogue', 'Slick', 'Tidal', 'Sly', 'Breezy', 'Moonlit',
  'Sandy', 'Sunny', 'Funky', 'Groovy', 'Glossy', 'Cherry', 'Indigo', 'Saltwater', 'Highway', 'Amber',
  'Aqua', 'Azure', 'Balmy', 'Blazing', 'Bold', 'Bright', 'Bronze', 'Brassy', 'Bubbly', 'Candy',
  'Canary', 'Cerulean', 'Chill', 'Cloudy', 'Cobalt', 'Crimson', 'Crisp', 'Cyan', 'Dapper', 'Dazzling',
  'Dreamy', 'Easy', 'Ember', 'Emerald', 'Fancy', 'Fiery', 'Fizzy', 'Flashy', 'Floral', 'Foggy',
  'Frosty', 'Fresh', 'Fuzzy', 'Gilded', 'Glowing', 'Gritty', 'Gusty', 'Humid', 'Icy', 'Ivory',
  'Jazzy', 'Jolly', 'Juicy', 'Lavender', 'Lemon', 'Lilac', 'Liquid', 'Lofty', 'Loud', 'Lush',
  'Magenta', 'Mellow', 'Misty', 'Muddy', 'Murky', 'Nautical', 'Noble', 'Northern', 'Peachy', 'Pearl',
  'Pepper', 'Plum', 'Polar', 'Prism', 'Purple', 'Quick', 'Quiet', 'Rainy', 'Rapid', 'Restless',
  'Rosy', 'Royal', 'Ruby', 'Saffron', 'Sapphire', 'Satin', 'Shiny', 'Sleek', 'Sleepy', 'Snappy',
  'Sonic', 'Southern', 'Sparkly', 'Spicy', 'Stellar', 'Sticky', 'Sunburnt', 'Sunlit', 'Swift', 'Tangy',
  'Tawny', 'Teal', 'Tinsel', 'Toasted', 'Topaz', 'Tricky', 'Tuxedo', 'Ultra', 'Urban', 'Vivid',
  'Warm', 'Windy', 'Zesty', 'Zippy', 'Atomic', 'Analog', 'Digital', 'Pixel', 'Cyber', 'Hyper',
  'Mega', 'Platinum', 'Supersonic', 'Weekend', 'Holiday', 'Sunday', 'Saturday', 'Friday', 'Downtown', 'Uptown',
  'Offshore', 'Inland', 'Island', 'Backroad', 'Interstate', 'Overnight', 'Afterhours', 'Lowkey', 'Mossy', 'Marshy',
  'Briny', 'Glassy', 'Hazel', 'Olive', 'Sage', 'Seafoam', 'Tangerine', 'Papaya', 'Coconut', 'Guava',
  'Hibiscus', 'Orchid', 'Magnolia', 'Cypress', 'Mangrove', 'Gulf', 'Lagoon', 'Starry', 'Breakwater', 'Boardwalk',
  'Rooftop', 'Poolside', 'Velveteen', 'Champagne', 'Caramel', 'Cinnamon', 'Honey', 'Vanilla',
];
export const NOUNS = [
  'Gator', 'Flamingo', 'Manatee', 'Pelican', 'Heron', 'Iguana', 'Panther', 'Marlin', 'Barracuda', 'Dolphin',
  'Stingray', 'Raccoon', 'Possum', 'Mongoose', 'Coyote', 'Hawk', 'Osprey', 'Egret', 'Toucan', 'Parrot',
  'Tortoise', 'Shark', 'Snapper', 'Tarpon', 'Seahorse', 'Swordfish', 'Cruiser', 'Convertible', 'Speedboat', 'Jetski',
  'Lowrider', 'Roadster', 'Hotrod', 'Comet', 'Cassette', 'Jukebox', 'Mirage', 'Drifter', 'Dreamer', 'Rascal',
  'Maverick', 'Ace', 'Jackpot', 'Highroller', 'Lounge', 'Tiki', 'Breeze', 'Riptide', 'Sundown', 'Boulevard',
  'Causeway', 'Marina', 'Motel', 'Arcade', 'Mixtape', 'Racer', 'Wildcard', 'Daydream', 'Heatwave', 'Cove',
  'Bandit', 'Hustler', 'Skyline', 'Pier', 'Moped', 'Sunbather', 'Beachcomber', 'Nightowl', 'Roller', 'Cabana',
  'Armadillo', 'Bobcat', 'Bullfrog', 'Catfish', 'Cormorant', 'Crab', 'Crane', 'Cricket', 'Dragonfly', 'Firefly',
  'Gecko', 'Grouper', 'Hammerhead', 'Hornet', 'Ibis', 'Jaguar', 'Jellyfish', 'Kingfisher', 'Lizard', 'Lobster',
  'Lynx', 'Macaw', 'Mackerel', 'Mantis', 'Minnow', 'Mockingbird', 'Moth', 'Mullet', 'Octopus', 'Otter',
  'Owl', 'Python', 'Rattler', 'Roadrunner', 'Salamander', 'Sandpiper', 'Seagull', 'Seal', 'Skunk', 'Snail',
  'Spoonbill', 'Squirrel', 'Starfish', 'Sturgeon', 'Swan', 'Terrapin', 'Toad', 'Trout', 'Turtle', 'Vulture',
  'Wahoo', 'Warbler', 'Whale', 'Wolf', 'Woodpecker', 'Kestrel', 'Falcon', 'Condor', 'Lionfish', 'Grackle',
  'Anole', 'Airboat', 'Buggy', 'Camper', 'Coupe', 'Dragster', 'Glider', 'Hovercraft', 'Limo', 'Minivan',
  'Pickup', 'Sedan', 'Scooter', 'Sidecar', 'Skiff', 'Sloop', 'Trawler', 'Trolley', 'Yacht', 'Zeppelin',
  'Blimp', 'Biplane', 'Seaplane', 'Monorail', 'Catamaran', 'Kayak', 'Canoe', 'Paddleboat', 'Dinghy', 'Schooner',
  'Avenue', 'Beacon', 'Billboard', 'Boombox', 'Bungalow', 'Carousel', 'Diner', 'Fountain', 'Gazebo', 'Hammock',
  'Harbor', 'Lighthouse', 'Marquee', 'Milkshake', 'Pinball', 'Postcard', 'Sandbar', 'Sandcastle', 'Satellite', 'Saxophone',
  'Seashell', 'Snowcone', 'Spotlight', 'Sprinkler', 'Stereo', 'Surfboard', 'Synth', 'Taxi', 'Telescope', 'Tollbooth',
  'Turntable', 'Ukulele', 'Vinyl', 'Volcano', 'Waterski', 'Kite', 'Lantern', 'Hurricane', 'Monsoon', 'Tornado',
  'Typhoon', 'Whirlpool', 'Sunrise', 'Moonbeam', 'Starlight', 'Thunderbolt', 'Lightning', 'Rainbow', 'Horizon', 'Eclipse',
  'Galaxy', 'Meteor', 'Nebula', 'Rocket', 'Orbit', 'Quasar', 'Pulsar', 'Crooner', 'Daredevil', 'Hitchhiker',
  'Lifeguard', 'Legend', 'Lookout', 'Navigator', 'Nomad', 'Pilot', 'Prankster', 'Rookie', 'Sailor', 'Scout',
  'Showboat', 'Skater', 'Surfer', 'Tourist', 'Trucker', 'Voyager', 'Wanderer', 'Baron', 'Duke', 'Captain',
  'Commodore', 'Admiral', 'Mogul', 'Tycoon', 'Hotshot', 'Flamenco', 'Mambo', 'Rumba', 'Calypso', 'Bossanova',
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
