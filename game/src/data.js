// REMPAH — card, enemy, relic and event tables.
// Every name here is original to this game: a spice-route voyage across a
// fictional archipelago, where cards are cargo, weather and seamanship.

export const CARDS = {
  // id: [name, cost, type, rarity, icon, text, effect]
  cutlass:   ['Deck Cutlass', 1, 'attack', 'starter', '🔪', 'Deal 6 damage.', { dmg: 6 }],
  brace:     ['Brace the Hull', 1, 'skill', 'starter', '🧱', 'Gain 5 Block.', { block: 5 }],
  pepper:    ['Pepper Volley', 1, 'attack', 'common', '🎯', 'Deal 4 damage. Apply 2 Heat.', { dmg: 4, heat: 2 }],
  sailwind:  ['Fair Wind', 0, 'skill', 'common', '⛵', 'Draw 2 cards.', { draw: 2 }],
  cloves:    ['Clove Smoke', 1, 'skill', 'common', '💨', 'Gain 7 Block. Enemy loses 2 Strength.', { block: 7, weaken: 2 }],
  nutmeg:    ['Nutmeg Bomb', 2, 'attack', 'common', '💣', 'Deal 11 damage to ALL enemies.', { dmg: 11, all: true }],
  ginger:    ['Ginger Tonic', 1, 'skill', 'common', '🍵', 'Heal 4 HP. Draw 1 card.', { heal: 4, draw: 1 }],
  harpoon:   ['Harpoon Line', 1, 'attack', 'common', '🎣', 'Deal 7 damage. Draw 1 if it kills.', { dmg: 7, drawOnKill: 1 }],
  broadside: ['Broadside!', 2, 'attack', 'uncommon', '💥', 'Deal 8 damage twice.', { dmg: 8, hits: 2 }],
  monsoon:   ['Monsoon Wall', 2, 'skill', 'uncommon', '🌊', 'Gain 14 Block.', { block: 14 }],
  cinnamon:  ['Cinnamon Fire', 1, 'attack', 'uncommon', '🔥', 'Apply 5 Heat to ALL enemies.', { heat: 5, all: true }],
  compass:   ['Brass Compass', 0, 'skill', 'uncommon', '🧭', 'Gain 1 Energy. Draw 1 card.', { energy: 1, draw: 1 }],
  boarding:  ['Boarding Party', 2, 'attack', 'uncommon', '⚓', 'Deal 10 damage. Gain 6 Block.', { dmg: 10, block: 6 }],
  starfruit: ['Starfruit Feast', 1, 'skill', 'uncommon', '⭐', 'Heal 7 HP.', { heal: 7 }],
  reef:      ['Reef Charts', 1, 'power', 'uncommon', '🪸', 'Start each turn with +4 Block.', { powerBlock: 4 }],
  tradewind: ['Trade Winds', 1, 'power', 'rare', '🍃', 'Draw +1 card each turn.', { powerDraw: 1 }],
  volcano:   ['Volcano Heart', 3, 'attack', 'rare', '🌋', 'Deal 24 damage. Apply 4 Heat.', { dmg: 24, heat: 4 }],
  kraken:    ['Kraken\'s Grip', 2, 'attack', 'rare', '🐙', 'Deal 9 damage to ALL. They lose 3 Strength.', { dmg: 9, all: true, weaken: 3 }],
  golden:    ['Golden Cargo', 0, 'skill', 'rare', '👑', 'Gain 2 Energy. Exhaust.', { energy: 2, exhaust: true }],
  typhoon:   ['Typhoon Spin', 2, 'attack', 'rare', '🌀', 'Deal 5 damage 3 times to random enemies.', { dmg: 5, hits: 3, random: true }],
  anchor:    ['Drop Anchor', 1, 'skill', 'common', '⚓', 'Gain 9 Block. Exhaust.', { block: 9, exhaust: true }],
  rum:       ['Captain\'s Rum', 0, 'skill', 'common', '🍶', 'Heal 3 HP. Exhaust.', { heal: 3, exhaust: true }],
  lookout:   ['Crow\'s Nest', 1, 'skill', 'common', '🔭', 'Draw 3 cards. Exhaust.', { draw: 3, exhaust: true }],
  double:    ['Double Rations', 1, 'skill', 'uncommon', '🍚', 'Your next Attack deals double damage.', { doubleNext: true }],
};

export const STARTER_DECK = [
  'cutlass', 'cutlass', 'cutlass', 'cutlass',
  'brace', 'brace', 'brace', 'brace',
  'pepper', 'sailwind',
];

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => !['cutlass', 'brace'].includes(id),
);

export const ENEMIES = {
  crab:    { name: 'Cannon Crab', hp: 28, icon: '🦀', hue: 8,   moves: [['attack', 7], ['attack', 9], ['block', 8], ['attack', 12]] },
  imp:     { name: 'Ember Imp', hp: 24, icon: '👺', hue: 24,  moves: [['attack', 6], ['buff', 2], ['attack', 10], ['attack', 8]] },
  shark:   { name: 'Reef Shark', hp: 34, icon: '🦈', hue: 205, moves: [['attack', 11], ['attack', 7], ['attack', 13], ['block', 6]] },
  parrot:  { name: 'Thief Parrot', hp: 22, icon: '🦜', hue: 130, moves: [['attack', 5], ['steal', 6], ['attack', 9], ['buff', 2]] },
  turtle:  { name: 'Fortress Turtle', hp: 46, icon: '🐢', hue: 150, moves: [['block', 12], ['attack', 9], ['attack', 14], ['block', 8]] },
  ghost:   { name: 'Drowned Sailor', hp: 30, icon: '👻', hue: 260, moves: [['attack', 8], ['curse', 1], ['attack', 12], ['attack', 8]] },
  monkey:  { name: 'Powder Monkey', hp: 26, icon: '🐒', hue: 35,  moves: [['attack', 6], ['attack', 6], ['buff', 3], ['attack', 15]] },
  jelly:   { name: 'Lantern Jelly', hp: 27, icon: '🪼', hue: 320, moves: [['attack', 7], ['block', 10], ['attack', 10], ['curse', 1]] },
  elite1:  { name: 'Pirate Captain Raka', hp: 78, icon: '🏴‍☠️', hue: 350, moves: [['attack', 13], ['buff', 2], ['attack', 17], ['block', 14], ['attack', 11]] },
  elite2:  { name: 'The Reef Warden', hp: 92, icon: '🗿', hue: 170, moves: [['block', 16], ['attack', 15], ['attack', 12], ['curse', 1], ['attack', 19]] },
  boss:    { name: 'GUNUNG API — the Living Volcano', hp: 150, icon: '🌋', hue: 14, moves: [['attack', 16], ['buff', 2], ['attack', 12], ['attack', 22], ['block', 18], ['curse', 1]] },
};

export const RELICS = [
  ['🧭', 'Jade Compass', 'Start each combat with +1 Energy on turn 1.'],
  ['🌶', 'Pepper Pouch', 'Your first Attack each combat applies 3 Heat.'],
  ['🛟', 'Cork Life Ring', 'Heal 6 HP after every combat.'],
  ['💰', 'Merchant\'s Ledger', 'Gain 40% more gold.'],
  ['🪵', 'Ironwood Hull', '+12 Max HP.'],
  ['🔔', 'Ship\'s Bell', 'Draw +1 card on turn 1 of each combat.'],
  ['🧂', 'Salt Charm', 'Start each combat with 8 Block.'],
  ['🗺', 'Torn Treasure Map', 'Card rewards offer 4 choices.'],
];

export const EVENTS = [
  {
    title: 'A Floating Market',
    text: 'Lantern boats crowd the strait. A grandmother offers a mysterious crate for 30 gold.',
    choices: [['Buy the crate (30 gold)', 'crate'], ['Sail on', 'leave']],
  },
  {
    title: 'The Singing Reef',
    text: 'Coral pipes hum a tune your crew half-remembers. Listening feels like resting — or forgetting.',
    choices: [['Listen (heal 10)', 'heal'], ['Chart the reef (+1 max Energy next combat)', 'energy']],
  },
  {
    title: 'Stranded Cartographer',
    text: 'She trades a page of her atlas for a ride to the next island.',
    choices: [['Take the page (gain a relic)', 'relic'], ['Ask for gold instead (+45)', 'gold']],
  },
  {
    title: 'Storm Shrine',
    text: 'Offerings of cloves smoke on a black rock. The wind waits for your answer.',
    choices: [['Offer 6 HP (upgrade a random card)', 'upgrade'], ['Bow and leave', 'leave']],
  },
];

export const ISLAND_NAMES = [
  'Ternate', 'Banda Neira', 'Ambon', 'Tidore', 'Halmahera', 'Saparua',
  'Buru', 'Seram', 'Kei', 'Aru', 'Morotai', 'Bacan', 'Obi', 'Sula',
  'Peleng', 'Banggai', 'Taliabu', 'Mangole', 'Sanana', 'Weda',
];
