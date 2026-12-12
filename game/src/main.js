// REMPAH — Spice Route Deckbuilder.
// Sail a brig of cloves and nutmeg across a fictional archipelago: pick a
// route on the chart, fight with a hand of cargo-and-weather cards, draft a
// stronger deck after every island, and face the living volcano at the end.
import { CARDS, STARTER_DECK, REWARD_POOL, ENEMIES, RELICS, EVENTS, ISLAND_NAMES } from './data.js';
import { skySea, ship, enemyFigure, cardFace, wrapText, bar, rr } from './art.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

// ---------- seeded rng (deterministic per seed, for screenshots) ----------
let seed = Number(params.get('seed') || (Math.random() * 1e9) | 0);
function rnd() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- audio: tiny synthesized shanty blips ----------
let AC = null;
function tone(freq, dur = 0.12, type = 'triangle', vol = 0.05, slide = 0) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), AC.currentTime + dur);
    g.gain.setValueAtTime(vol, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + dur);
    o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
  } catch { /* sound is optional */ }
}
const sfx = {
  card: () => tone(520, 0.09, 'triangle', 0.04, 220),
  hit: () => tone(150, 0.16, 'sawtooth', 0.05, -80),
  block: () => tone(300, 0.1, 'square', 0.03),
  coin: () => { tone(880, 0.08); setTimeout(() => tone(1320, 0.12), 70); },
  hurt: () => tone(110, 0.25, 'sawtooth', 0.06, -50),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22), i * 130)),
};

// ---------- run state ----------
const S = {
  screen: 'title', t: 0, mouse: { x: 0, y: 0 }, zones: [], hoverCard: -1,
  hp: 72, maxHp: 72, gold: 99, deck: [], relics: [], floor: 0, map: [], pos: null,
  combat: null, reward: null, shop: null, event: null, message: '', log: '',
  floaters: [], particles: [], shake: 0, stats: null, showDeck: false,
  nextEnergyBonus: 0, endTitle: '', restMode: 'choose',
};

function cardOf(entry) {
  if (entry.id === 'soggy') return { id: 'soggy', name: 'Soggy Cargo', cost: 1, type: 'skill', rarity: 'starter', icon: '🧽', text: 'Exhaust. (It just sits there, dripping.)', fx: { exhaust: true }, hue: 200, up: false };
  const [name, cost, type, rarity, icon, text, fx] = CARDS[entry.id];
  let hue = 0; for (const ch of entry.id) hue = (hue * 31 + ch.charCodeAt(0)) % 360;
  return { id: entry.id, name, cost, type, rarity, icon, text, fx, hue, up: !!entry.up };
}
const hasRelic = (i) => S.relics.includes(i);

function newRun() {
  S.hp = 72; S.maxHp = 72; S.gold = 99; S.floor = 0; S.relics = [];
  S.deck = STARTER_DECK.map((id) => ({ id, up: false }));
  S.stats = { fights: 0, cardsPlayed: 0, goldEarned: 0, turns: 0 };
  S.nextEnergyBonus = 0; S.pos = null; S.combat = null;
  genMap();
  S.screen = 'map';
  S.message = 'Chart your course: click a glowing island to sail there.';
}

function genMap() {
  const types = ['battle', 'battle', 'battle', 'event', 'shop', 'rest', 'elite', 'battle', 'event'];
  S.map = [];
  for (let row = 0; row < 8; row++) {
    const nodes = [];
    for (let col = 0; col < 3; col++) {
      let type = row === 0 ? 'battle' : pick(types);
      if (row === 3 && col === 1) type = 'elite';
      if (row === 6) type = col === 1 ? 'rest' : pick(['battle', 'shop', 'event']);
      if (row === 7) type = col === 1 ? 'elite' : pick(['battle', 'event', 'rest']);
      nodes.push({
        row, col, type, name: pick(ISLAND_NAMES), visited: false,
        x: 340 + col * 300 + ri(-38, 38), y: 624 - row * 62,
      });
    }
    S.map.push(nodes);
  }
  S.map.push([{ row: 8, col: 1, type: 'boss', name: 'Gunung Api', visited: false, x: 640, y: 132 }]);
}
function availableNodes() {
  if (!S.pos) return S.map[0];
  const next = S.map[S.pos.row + 1] || [];
  return next.filter((n) => Math.abs(n.col - S.pos.col) <= 1 || n.type === 'boss');
}

// ---------- combat ----------
function startCombat(kind) {
  const f = S.floor;
  let ids;
  if (kind === 'boss') ids = ['boss'];
  else if (kind === 'elite') ids = [pick(['elite1', 'elite2'])];
  else {
    const pool = ['crab', 'imp', 'parrot', 'monkey', 'jelly', 'ghost', 'shark', 'turtle'];
    const n = f < 1 ? 2 : ri(2, 3);
    ids = shuffle([...pool]).slice(0, n);
  }
  const enemies = ids.map((id, i) => {
    const base = ENEMIES[id];
    const scale = kind === 'boss' ? 1 : 1 + f * 0.07;
    return {
      id, name: base.name, icon: base.icon, hue: base.hue, moves: base.moves,
      hp: Math.round(base.hp * scale), maxHp: Math.round(base.hp * scale),
      block: 0, heat: 0, str: 0, moveIdx: ri(0, base.moves.length - 1),
      seed: rnd() * 9, flash: 0, x: 0, y: 0,
    };
  });
  S.combat = {
    kind, enemies, hand: [], drawPile: shuffle(S.deck.map((c) => ({ ...c }))),
    discard: [], exhaust: [], energy: 3, maxEnergy: 3 + S.nextEnergyBonus,
    block: hasRelic(6) ? 8 : 0, turn: 1, selected: -1, powerBlock: 0, powerDraw: 0,
    doubleNext: false, firstAttack: true, over: false,
  };
  S.nextEnergyBonus = 0;
  if (hasRelic(0)) S.combat.energy += 1;
  drawCards(5 + (hasRelic(5) ? 1 : 0));
  S.screen = 'combat';
  S.log = kind === 'boss' ? 'The volcano itself rises from the sea!' : `${enemies.map((e) => e.name).join(' & ')} block the strait!`;
  S.stats.fights++;
}
function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) { c.drawPile = shuffle(c.discard); c.discard = []; }
    if (c.drawPile.length && c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}
function floater(x, y, text, color = '#fff') { S.floaters.push({ x, y, text, color, life: 1 }); }
function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) S.particles.push({ x, y, vx: (rnd() - 0.5) * 340, vy: -rnd() * 260 - 40, life: 0.7 + rnd() * 0.5, color, r: 2 + rnd() * 4 });
}
function damageEnemy(e, amount) {
  let dmg = amount;
  if (e.block > 0) { const absorbed = Math.min(e.block, dmg); e.block -= absorbed; dmg -= absorbed; }
  e.hp -= dmg; e.flash = 1;
  floater(e.x, e.y - 96, dmg > 0 ? `-${dmg}` : 'Blocked', dmg > 0 ? '#ffd166' : '#bfeef2');
  burst(e.x, e.y - 10, '#ffb703', 12);
  sfx.hit();
}
function boosted(fx, up) {
  if (!up) return fx;
  const out = { ...fx };
  if (out.dmg) out.dmg += 3;
  if (out.block) out.block += 3;
  if (out.heal) out.heal += 3;
  if (out.heat) out.heat += 2;
  return out;
}
function needsTarget(card) {
  const fx = card.fx;
  return (fx.dmg || fx.heat || fx.weaken) && !fx.all && !fx.random && S.combat.enemies.filter((e) => e.hp > 0).length > 1;
}
function playCard(idx, target) {
  const c = S.combat, entry = c.hand[idx];
  if (!entry || c.over) return;
  const card = cardOf(entry), fx = boosted(card.fx, card.up);
  if (card.cost > c.energy) { S.log = 'Not enough Energy for that card.'; return; }
  if (needsTarget(card) && !target) { c.selected = idx; S.log = `Choose a target for ${card.name}.`; return; }
  c.energy -= card.cost; c.hand.splice(idx, 1); c.selected = -1;
  (fx.exhaust ? c.exhaust : c.discard).push(entry);
  S.stats.cardsPlayed++; sfx.card();
  const living = () => c.enemies.filter((e) => e.hp > 0);
  const targets = fx.all ? living() : fx.random ? null : [target || living()[0]].filter(Boolean);
  let dmg = fx.dmg || 0;
  if (dmg && c.doubleNext) { dmg *= 2; c.doubleNext = false; floater(300, 300, 'DOUBLE!', '#ffd166'); }
  if (dmg || fx.heat) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      const ts = fx.random ? [pick(living())].filter(Boolean) : targets;
      for (const e of ts) {
        if (dmg) damageEnemy(e, dmg);
        if (fx.heat) { e.heat += fx.heat; floater(e.x, e.y - 124, `🌶 Heat ${e.heat}`, '#ff8c66'); }
        if (fx.weaken) { e.str -= fx.weaken; floater(e.x, e.y - 124, `Strength ${e.str}`, '#cdb4f6'); }
      }
    }
    if (c.firstAttack && hasRelic(1) && targets && targets[0]) targets[0].heat += 3;
    c.firstAttack = false;
    if (fx.drawOnKill && targets && targets[0] && targets[0].hp <= 0) drawCards(fx.drawOnKill);
  } else if (fx.weaken && targets) {
    for (const e of targets) { e.str -= fx.weaken; floater(e.x, e.y - 124, `Strength ${e.str}`, '#cdb4f6'); }
  }
  if (fx.block) { c.block += fx.block; floater(300, 330, `🛡 +${fx.block} Block`, '#bfeef2'); sfx.block(); }
  if (fx.heal) { S.hp = Math.min(S.maxHp, S.hp + fx.heal); floater(300, 300, `+${fx.heal} HP`, '#95d5b2'); }
  if (fx.energy) { c.energy += fx.energy; floater(150, 560, `+${fx.energy} Energy`, '#ffd166'); }
  if (fx.draw) drawCards(fx.draw);
  if (fx.powerBlock) { c.powerBlock += fx.powerBlock; S.log = `Reef Charts: +${c.powerBlock} Block each turn.`; }
  if (fx.powerDraw) { c.powerDraw += fx.powerDraw; S.log = 'Trade Winds fill your sails: draw +1 each turn.'; }
  if (fx.doubleNext) { c.doubleNext = true; S.log = 'Double Rations: your next Attack hits twice as hard.'; }
  if (!fx.dmg && !fx.heat) S.log = `Played ${card.name}.`;
  checkCombatEnd();
}
function endTurn() {
  const c = S.combat;
  if (!c || c.over) return;
  c.discard.push(...c.hand); c.hand = []; c.selected = -1;
  S.stats.turns++;
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    if (e.heat > 0) { e.hp -= e.heat; floater(e.x, e.y - 96, `🌶 -${e.heat}`, '#ff8c66'); e.heat = Math.max(0, e.heat - 1); }
    if (e.hp <= 0) continue;
    const [kind, val] = e.moves[e.moveIdx % e.moves.length];
    e.moveIdx++;
    if (kind === 'attack') {
      let dmg = Math.max(0, val + e.str);
      const absorbed = Math.min(c.block, dmg); c.block -= absorbed; dmg -= absorbed;
      S.hp -= dmg; S.shake = dmg > 0 ? 9 : 3;
      floater(300, 300, dmg > 0 ? `-${dmg} HP` : 'Blocked!', dmg > 0 ? '#ff6b6b' : '#bfeef2');
      if (dmg > 0) { sfx.hurt(); burst(300, 380, '#ff6b6b', 14); }
      S.log = `${e.name} attacks for ${val + e.str}${absorbed ? ` (${absorbed} blocked)` : ''}.`;
    } else if (kind === 'block') { e.block += val; floater(e.x, e.y - 124, `🛡 +${val}`, '#bfeef2'); }
    else if (kind === 'buff') { e.str += val; floater(e.x, e.y - 124, `💪 +${val} Strength`, '#ffd166'); }
    else if (kind === 'steal') { const stolen = Math.min(S.gold, val); S.gold -= stolen; floater(e.x, e.y - 124, `Stole ${stolen} gold!`, '#ffd166'); }
    else if (kind === 'curse') { c.discard.push({ id: 'soggy', up: false }); floater(e.x, e.y - 124, '🧽 Soggy Cargo!', '#cdb4f6'); }
    if (S.hp <= 0) { S.hp = 0; gameOver(false); return; }
  }
  if (checkCombatEnd()) return;
  c.turn++; c.energy = c.maxEnergy; c.block = c.powerBlock;
  drawCards(5 + c.powerDraw);
}
function checkCombatEnd() {
  const c = S.combat;
  if (!c || c.over || c.enemies.some((e) => e.hp > 0)) return false;
  c.over = true;
  if (hasRelic(2)) S.hp = Math.min(S.maxHp, S.hp + 6);
  if (c.kind === 'boss') { gameOver(true); return true; }
  const goldGain = Math.round((c.kind === 'elite' ? ri(38, 55) : ri(14, 28)) * (hasRelic(3) ? 1.4 : 1));
  S.gold += goldGain; S.stats.goldEarned += goldGain; sfx.coin();
  const choices = shuffle([...REWARD_POOL]).slice(0, hasRelic(7) ? 4 : 3);
  S.reward = { gold: goldGain, choices, relic: c.kind === 'elite' ? gainRelic() : null };
  S.screen = 'reward';
  return true;
}
function gainRelic() {
  const owned = new Set(S.relics);
  const free = RELICS.map((_, i) => i).filter((i) => !owned.has(i));
  if (!free.length) { S.gold += 50; return null; }
  const idx = pick(free); S.relics.push(idx);
  if (idx === 4) { S.maxHp += 12; S.hp += 12; }
  return idx;
}
function gameOver(won) {
  S.screen = 'end';
  S.endTitle = won ? '🏆 THE SPICE ROUTE IS YOURS!' : '🌊 THE SEA CLAIMS THE CARGO';
  if (won) sfx.win();
}

// ---------- islands ----------
function visitNode(node) {
  node.visited = true; S.pos = node; S.floor = node.row;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'shop') {
    S.shop = {
      cards: shuffle([...REWARD_POOL]).slice(0, 4).map((id) => ({ id, price: ri(45, 95), sold: false })),
      relicPrice: 150, relicSold: false, removePrice: 75, removed: false,
    };
    S.screen = 'shop'; S.message = 'A harbour market: spices, charts and second-hand cannons.';
  } else if (node.type === 'rest') { S.screen = 'rest'; S.restMode = 'choose'; S.message = 'A quiet cove. The crew mends sails and argues about soup.'; }
  else { S.event = pick(EVENTS); S.screen = 'event'; }
}
function resolveEvent(action) {
  if (action === 'crate') {
    if (S.gold >= 30) { S.gold -= 30; const id = pick(REWARD_POOL); S.deck.push({ id, up: true }); S.message = `Inside: ${cardOf({ id }).name}+, still smelling of cloves.`; }
    else S.message = 'Not enough gold. The grandmother shrugs and rows away.';
  } else if (action === 'heal') { S.hp = Math.min(S.maxHp, S.hp + 10); S.message = 'You wake rested. +10 HP.'; }
  else if (action === 'energy') { S.nextEnergyBonus = 1; S.message = 'The reef wind follows you: +1 Energy next combat.'; }
  else if (action === 'relic') { const r = gainRelic(); S.message = r !== null ? `She gives you: ${RELICS[r][0]} ${RELICS[r][1]}.` : 'Her atlas page sells for 50 gold.'; }
  else if (action === 'gold') { S.gold += 45; S.stats.goldEarned += 45; S.message = '+45 gold for the ride.'; }
  else if (action === 'upgrade') {
    S.hp = Math.max(1, S.hp - 6);
    const plain = S.deck.filter((c) => !c.up);
    if (plain.length) { const c = pick(plain); c.up = true; S.message = `The shrine blesses your ${cardOf(c).name}+. (-6 HP)`; }
    else S.message = 'Every card already shines. The wind approves.';
  } else S.message = 'You sail on, cargo intact.';
  S.screen = 'map';
}
function backToMap(msg) { if (msg) S.message = msg; S.screen = 'map'; }

// ---------- drawing helpers ----------
function text(str, x, y, size = 20, color = '#fff', align = 'center', bold = false) {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`;
  ctx.fillText(str, x, y);
}
function panel(x, y, w, h, fill = 'rgba(16,34,52,.88)') {
  ctx.fillStyle = fill; rr(ctx, x - w / 2, y - h / 2, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.lineWidth = 2.5; ctx.stroke();
}
function button(x, y, w, h, label, action, opts = {}) {
  const hot = S.mouse.x > x - w / 2 && S.mouse.x < x + w / 2 && S.mouse.y > y - h / 2 && S.mouse.y < y + h / 2;
  ctx.fillStyle = opts.disabled ? 'rgba(90,100,110,.85)' : hot ? '#e76f51' : (opts.color || '#bc4749');
  rr(ctx, x - w / 2, y - h / 2, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.stroke();
  text(label, x, y + 1, opts.size || 21, '#fff', 'center', true);
  if (!opts.disabled) S.zones.push({ x: x - w / 2, y: y - h / 2, w, h, action });
  return hot;
}
function topBar() {
  ctx.fillStyle = 'rgba(10,26,42,.86)'; ctx.fillRect(0, 0, W, 54);
  text('🌶 REMPAH', 96, 28, 25, '#ffd166', 'center', true);
  bar(ctx, 300, 27, 220, 24, S.hp / S.maxHp, '#e63946', `❤ ${S.hp} / ${S.maxHp}`);
  text(`🪙 ${S.gold}`, 470, 28, 22, '#ffd166', 'center', true);
  text(`🂠 Deck ${S.deck.length}`, 590, 28, 20, '#bfeef2');
  S.zones.push({ x: 520, y: 4, w: 140, h: 46, action: () => { S.showDeck = !S.showDeck; } });
  text(S.pos ? `Floor ${S.floor + 1} / 9 · ${S.pos.name}` : 'The Spice Route', 790, 28, 19, '#fdf3d8');
  S.relics.forEach((r, i) => {
    ctx.font = '26px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(RELICS[r][0], 1010 + i * 38, 28);
  });
  if (!S.relics.length) text('no relics yet', 1060, 28, 16, 'rgba(255,255,255,.55)');
  text('D = deck · 1-9 = card · E = end turn', 640, H - 14, 14, 'rgba(255,255,255,.0)');
}

const NODE_ICON = { battle: '✕', elite: '👑', shop: '🛒', rest: '⌂', event: '❓', boss: '🌋' };
const NODE_LABEL = { battle: 'Battle', elite: 'ELITE', shop: 'Market', rest: 'Cove', event: 'Mystery', boss: 'GUNUNG API' };

function drawTitle() {
  skySea(ctx, W, H, S.t, 'dusk');
  ship(ctx, 330, 470, 1.25, S.t);
  panel(840, 330, 620, 470);
  text('🌶 REMPAH 🌶', 840, 152, 58, '#ffd166', 'center', true);
  text('SPICE ROUTE DECKBUILDER', 840, 198, 24, '#bfeef2', 'center', true);
  ctx.fillStyle = '#fdf3d8'; ctx.font = '19px Georgia, serif'; ctx.textAlign = 'center';
  wrapText(ctx, 'Sail a brig loaded with cloves, nutmeg and pepper across nine islands. Fight cannon crabs and pirate captains with a hand of cargo cards, draft a stronger deck at every harbour, and face Gunung Api, the living volcano.', 840, 248, 540, 27, 5);
  const lines = [
    '🂠  Build your deck — 24 cards, relics, upgrades',
    '🗺  Chart your route — battles, markets, coves, mysteries',
    '👁  Read enemy intents, spend Energy wisely',
    '🌋  One run, nine floors, permadeath',
  ];
  lines.forEach((l, i) => text(l, 840, 392 + i * 34, 19, '#fff'));
  button(840, 552, 300, 58, '⛵ SET SAIL', () => newRun(), { size: 25 });
  text('Mouse + keyboard · click cards, or press 1-9 · E ends your turn', 840, 612, 15, 'rgba(255,255,255,.75)');
}

function drawMap() {
  skySea(ctx, W, H, S.t, 'day');
  // parchment chart
  ctx.fillStyle = 'rgba(253,240,205,.92)'; rr(ctx, 190, 66, 900, 612, 22); ctx.fill();
  ctx.strokeStyle = '#b08968'; ctx.lineWidth = 3; ctx.stroke();
  text('🗺 CHART OF THE SPICE ROUTE', 430, 94, 24, '#5d3719', 'center', true);
  const avail = new Set(availableNodes());
  // routes
  ctx.setLineDash([7, 7]); ctx.lineWidth = 3;
  for (let r = 0; r < S.map.length - 1; r++) {
    for (const a of S.map[r]) for (const b of S.map[r + 1]) {
      if (Math.abs(a.col - b.col) > 1 && b.type !== 'boss') continue;
      ctx.strokeStyle = a.visited && b.visited ? '#bc4749' : 'rgba(122,90,55,.5)';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  for (const row of S.map) for (const n of row) {
    const isAvail = avail.has(n), isHere = S.pos === n;
    const pulse = isAvail ? 1 + Math.sin(S.t * 4) * 0.10 : 1;
    const rad = (n.type === 'boss' ? 36 : 23) * pulse;
    ctx.fillStyle = n.visited ? '#bc4749' : isAvail ? '#ffd166' : '#e9dcc0';
    ctx.beginPath(); ctx.arc(n.x, n.y, rad, 0, 7); ctx.fill();
    ctx.strokeStyle = isHere ? '#1f7a8c' : '#7a5a37'; ctx.lineWidth = isHere ? 5 : 2.5; ctx.stroke();
    ctx.font = `${n.type === 'boss' ? 38 : 24}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = n.visited ? '#fff' : '#5d3719';
    ctx.fillText(isHere ? '⛵' : NODE_ICON[n.type], n.x, n.y + 1);
    if (n.type === 'boss') {
      text('🌋 GUNUNG API', n.x + 150, n.y, 17, '#bc4749', 'center', true);
    } else if (isAvail) {
      text(NODE_LABEL[n.type], n.x, n.y + rad + 12, 14, '#5d3719', 'center', true);
      text(n.name, n.x, n.y - rad - 10, 13, '#7a5a37');
    }
    if (isAvail) S.zones.push({ x: n.x - rad, y: n.y - rad, w: rad * 2, h: rad * 2, action: () => visitNode(n) });
  }
  panel(640, 700 - 6, 980, 34, 'rgba(10,26,42,.85)');
  text(S.message || 'Click a glowing island.', 640, 694, 17, '#fdf3d8');
  topBar();
}

function intentOf(e) {
  const [kind, val] = e.moves[e.moveIdx % e.moves.length];
  if (kind === 'attack') return [`⚔ ${Math.max(0, val + e.str)}`, '#ff6b6b'];
  if (kind === 'block') return [`🛡 ${val}`, '#7fd4e8'];
  if (kind === 'buff') return [`💪 +${val}`, '#ffd166'];
  if (kind === 'steal') return [`🪙 steal ${val}`, '#ffd166'];
  return ['🧽 curse', '#cdb4f6'];
}

function drawCombat() {
  const c = S.combat;
  skySea(ctx, W, H, S.t, c.kind === 'boss' ? 'boss' : S.floor > 4 ? 'dusk' : 'day');
  const shaking = S.shake > 0;
  if (shaking) { ctx.save(); ctx.translate((rnd() - 0.5) * S.shake, (rnd() - 0.5) * S.shake); S.shake *= 0.82; if (S.shake < 0.4) S.shake = 0; }
  ship(ctx, 292, 428, 1.18, S.t);
  bar(ctx, 292, 512, 230, 26, S.hp / S.maxHp, '#e63946', `❤ ${S.hp} / ${S.maxHp}`);
  if (c.block > 0) text(`🛡 Block ${c.block}`, 292, 544, 20, '#bfeef2', 'center', true);
  if (c.doubleNext) text('🍚 next Attack ×2', 292, 570, 17, '#ffd166', 'center', true);
  text('Your brig · the Kencana', 292, 262, 17, 'rgba(255,255,255,.92)', 'center', true);

  const living = c.enemies.filter((e) => e.hp > 0);
  living.forEach((e, i) => {
    const spread = living.length === 1 ? 0 : (i - (living.length - 1) / 2) * 252;
    e.x = 880 + spread; e.y = c.kind === 'boss' ? 312 : 338;
    const s = c.kind === 'boss' ? 1.58 : living.length > 2 ? 0.92 : 1.08;
    enemyFigure(ctx, e, e.x, e.y, s, S.t);
    e.flash = Math.max(0, e.flash - 0.06);
    // intent bubble
    const [label, color] = intentOf(e);
    ctx.fillStyle = 'rgba(10,20,32,.9)'; rr(ctx, e.x - 62, e.y - 168 * s + 22, 124, 36, 17); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.stroke();
    text(label, e.x, e.y - 168 * s + 41, 20, color, 'center', true);
    text(e.name, e.x, e.y + 92 * s, c.kind === 'boss' ? 21 : 17, '#fff', 'center', true);
    bar(ctx, e.x, e.y + 92 * s + 28, c.kind === 'boss' ? 300 : 190, 22, e.hp / e.maxHp, '#bc4749', `${e.hp} / ${e.maxHp}`);
    const badges = [];
    if (e.block) badges.push(`🛡${e.block}`);
    if (e.heat) badges.push(`🌶${e.heat}`);
    if (e.str) badges.push(`💪${e.str > 0 ? '+' : ''}${e.str}`);
    if (badges.length) text(badges.join('  '), e.x, e.y + 92 * s + 56, 17, '#ffd166', 'center', true);
    if (c.selected >= 0) {
      ctx.strokeStyle = `rgba(255,209,102,${0.6 + Math.sin(S.t * 6) * 0.4})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(e.x, e.y - 6, 82 * s, 0, 7); ctx.stroke();
      S.zones.push({ x: e.x - 85, y: e.y - 95, w: 170, h: 190, action: () => playCard(c.selected, e) });
    }
  });

  // log banner
  panel(470, 82, 700, 40);
  text(S.log, 470, 83, 17, '#fdf3d8');
  text(`Turn ${c.turn}`, 1180, 82, 18, '#ffd166', 'center', true);

  // energy orb + piles
  ctx.fillStyle = '#1f7a8c'; ctx.beginPath(); ctx.arc(96, 596, 52, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
  text('⚡', 96, 574, 26);
  text(`${c.energy}/${c.maxEnergy}`, 96, 606, 27, '#fff', 'center', true);
  text('ENERGY', 96, 632, 13, '#bfeef2', 'center', true);
  text(`🂠 Draw ${c.drawPile.length}`, 196, 690, 17, '#fff', 'center', true);
  text(`♻ Discard ${c.discard.length}`, 1090, 690, 17, '#fff', 'center', true);
  if (c.exhaust.length) text(`🔥 Exhaust ${c.exhaust.length}`, 1090, 664, 15, 'rgba(255,255,255,.8)');

  button(1152, 592, 196, 58, 'END TURN ⏭', () => endTurn(), { size: 22, color: '#2a9d8f' });

  // hand of cards, fanned
  const n = c.hand.length, cw = 150, ch = 212;
  S.hoverCard = -1;
  const positions = c.hand.map((entry, i) => {
    const mid = (n - 1) / 2;
    return { x: 640 + (i - mid) * Math.min(138, 760 / Math.max(1, n)), y: 598 + Math.abs(i - mid) * 11, rot: (i - mid) * 0.045 };
  });
  positions.forEach((p, i) => {
    if (Math.abs(S.mouse.x - p.x) < cw / 2 && Math.abs(S.mouse.y - p.y) < ch / 2) S.hoverCard = i;
  });
  c.hand.forEach((entry, i) => {
    const card = cardOf(entry);
    const hover = i === S.hoverCard || i === c.selected;
    const p = positions[i];
    cardFace(ctx, card, p.x, hover ? p.y - 44 : p.y, hover ? cw * 1.16 : cw, hover ? ch * 1.16 : ch,
      { hover, playable: card.cost <= c.energy, upgraded: card.up, rot: hover ? 0 : p.rot });
    text(String(i + 1), p.x - cw / 2 + 14, p.y + ch / 2 - 16, 15, 'rgba(51,36,26,.75)', 'center', true);
    S.zones.push({ x: p.x - cw / 2, y: (hover ? p.y - 44 : p.y) - ch / 2, w: cw, h: ch, action: () => playCard(i) });
  });
  if (shaking) ctx.restore();
  topBar();
}

function drawReward() {
  skySea(ctx, W, H, S.t, 'dusk');
  ship(ctx, 240, 470, 1.05, S.t);
  panel(740, 360, 820, 520);
  text('🎉 ISLAND TAKEN!', 740, 140, 40, '#ffd166', 'center', true);
  text(`Loot: 🪙 +${S.reward.gold} gold${S.reward.relic !== null && S.reward.relic !== undefined ? ` · Relic: ${RELICS[S.reward.relic][0]} ${RELICS[S.reward.relic][1]} — ${RELICS[S.reward.relic][2]}` : ''}`, 740, 188, 19, '#fdf3d8');
  text('Choose a card for your deck:', 740, 232, 21, '#bfeef2', 'center', true);
  const choices = S.reward.choices;
  choices.forEach((id, i) => {
    const x = 740 + (i - (choices.length - 1) / 2) * 196;
    const hot = Math.abs(S.mouse.x - x) < 88 && Math.abs(S.mouse.y - 400) < 128;
    cardFace(ctx, cardOf({ id }), x, hot ? 388 : 400, hot ? 184 : 172, hot ? 260 : 244, { hover: hot });
    S.zones.push({ x: x - 88, y: 272, w: 176, h: 256, action: () => {
      S.deck.push({ id, up: false }); sfx.coin();
      backToMap(`Added ${cardOf({ id }).name} to your deck (${S.deck.length} cards). Chart the next island.`);
    } });
  });
  button(740, 578, 280, 50, 'Skip card →', () => backToMap('You keep the deck lean and sail on.'), { color: '#2a9d8f' });
  topBar();
}

function drawShop() {
  skySea(ctx, W, H, S.t, 'day');
  panel(640, 370, 1020, 540);
  text('🛒 HARBOUR MARKET', 640, 132, 36, '#ffd166', 'center', true);
  text(S.message, 640, 172, 18, '#fdf3d8');
  S.shop.cards.forEach((item, i) => {
    const x = 300 + i * 228;
    if (item.sold) { text('SOLD', x, 360, 26, 'rgba(255,255,255,.5)', 'center', true); return; }
    const hot = Math.abs(S.mouse.x - x) < 82 && Math.abs(S.mouse.y - 350) < 120;
    cardFace(ctx, cardOf({ id: item.id }), x, hot ? 340 : 350, 164, 232, { hover: hot, playable: S.gold >= item.price });
    button(x, 500, 150, 44, `🪙 ${item.price}`, () => {
      if (S.gold < item.price) { S.message = 'Not enough gold for that.'; return; }
      S.gold -= item.price; item.sold = true; S.deck.push({ id: item.id, up: false }); sfx.coin();
      S.message = `Bought ${cardOf({ id: item.id }).name}.`;
    }, { size: 19, disabled: S.gold < item.price });
  });
  button(430, 586, 330, 50, S.shop.relicSold ? 'Relic sold' : `✨ Mystery relic · 🪙 ${S.shop.relicPrice}`, () => {
    if (S.gold < S.shop.relicPrice) { S.message = 'Not enough gold for the relic.'; return; }
    S.gold -= S.shop.relicPrice; S.shop.relicSold = true;
    const r = gainRelic(); sfx.coin();
    S.message = r !== null ? `Relic: ${RELICS[r][0]} ${RELICS[r][1]} — ${RELICS[r][2]}` : 'No relics left; 50 gold refunded as change.';
  }, { size: 18, disabled: S.shop.relicSold || S.gold < S.shop.relicPrice, color: '#7b5ea7' });
  button(790, 586, 330, 50, S.shop.removed ? 'Card removed' : `✂ Remove a card · 🪙 ${S.shop.removePrice}`, () => {
    if (S.gold < S.shop.removePrice) { S.message = 'Not enough gold to remove a card.'; return; }
    const idx = S.deck.findIndex((c) => c.id === 'brace') >= 0 ? S.deck.findIndex((c) => c.id === 'brace') : 0;
    const [gone] = S.deck.splice(idx, 1);
    S.gold -= S.shop.removePrice; S.shop.removed = true;
    S.message = `Removed ${cardOf(gone).name} from your deck.`;
  }, { size: 18, disabled: S.shop.removed || S.gold < S.shop.removePrice, color: '#2a9d8f' });
  button(640, 656, 260, 48, 'Sail on →', () => backToMap('The market fades astern. Chart the next island.'), {});
  topBar();
}

function drawRest() {
  skySea(ctx, W, H, S.t, 'dusk');
  ship(ctx, 300, 450, 1.2, S.t);
  panel(820, 360, 700, 500);
  text('🏕 A QUIET COVE', 820, 158, 36, '#ffd166', 'center', true);
  text(S.message, 820, 202, 18, '#fdf3d8');
  if (S.restMode === 'choose') {
    const heal = Math.round(S.maxHp * 0.3);
    button(820, 300, 460, 64, `🍲 Rest & feast — heal ${heal} HP`, () => {
      S.hp = Math.min(S.maxHp, S.hp + heal);
      backToMap(`Rested and fed. HP ${S.hp}/${S.maxHp}. Chart the next island.`);
    }, { size: 21, color: '#2a9d8f' });
    button(820, 392, 460, 64, '🔨 Upgrade a card (+damage/block)', () => { S.restMode = 'upgrade'; }, { size: 21, color: '#7b5ea7' });
    text('Choose one. The tide will not wait.', 820, 472, 17, 'rgba(255,255,255,.8)');
  } else {
    text('Click a card to upgrade it:', 820, 248, 20, '#bfeef2', 'center', true);
    const plain = S.deck.map((c, i) => [c, i]).filter(([c]) => !c.up).slice(0, 8);
    if (!plain.length) text('Every card is already upgraded.', 820, 340, 19, '#fff');
    plain.forEach(([c], k) => {
      const x = 640 + (k % 4) * 122, y = 360 + Math.floor(k / 4) * 168;
      cardFace(ctx, cardOf(c), x, y, 112, 158, {});
      S.zones.push({ x: x - 56, y: y - 79, w: 112, h: 158, action: () => {
        c.up = true; sfx.coin();
        backToMap(`Upgraded ${cardOf(c).name}+. Chart the next island.`);
      } });
    });
    button(820, 580, 240, 46, '← Back', () => { S.restMode = 'choose'; }, { color: '#2a9d8f' });
  }
  topBar();
}

function drawEvent() {
  skySea(ctx, W, H, S.t, 'dusk');
  ship(ctx, 280, 460, 1.15, S.t);
  panel(830, 350, 680, 440);
  text('❓ ' + S.event.title, 830, 190, 34, '#ffd166', 'center', true);
  ctx.fillStyle = '#fdf3d8'; ctx.font = '20px Georgia, serif'; ctx.textAlign = 'center';
  wrapText(ctx, S.event.text, 830, 262, 580, 29, 4);
  S.event.choices.forEach(([label, action], i) => {
    button(830, 400 + i * 84, 520, 62, label, () => resolveEvent(action), { size: 20, color: i ? '#2a9d8f' : '#bc4749' });
  });
  topBar();
}

function drawEnd() {
  const won = S.hp > 0;
  skySea(ctx, W, H, S.t, won ? 'day' : 'boss');
  ship(ctx, 320, 470, 1.3, S.t);
  panel(830, 350, 680, 480);
  text(S.endTitle, 830, 180, 34, '#ffd166', 'center', true);
  ctx.fillStyle = '#fdf3d8'; ctx.font = '20px Georgia, serif'; ctx.textAlign = 'center';
  wrapText(ctx, won
    ? 'Gunung Api cools into a green island, and every harbour from Ternate to Banda flies your pepper-red flag. The hold groans with spice.'
    : 'The brig settles onto the reef, sacks of cloves bobbing away on the tide. Somewhere, a cannon crab wears your hat.', 830, 248, 580, 29, 4);
  const rows = [
    `Islands reached: floor ${S.floor + 1} of 9`,
    `Battles fought: ${S.stats.fights} · Cards played: ${S.stats.cardsPlayed}`,
    `Deck: ${S.deck.length} cards · Relics: ${S.relics.length}`,
    `Gold earned: ${S.stats.goldEarned} · Final HP: ${S.hp}/${S.maxHp}`,
  ];
  rows.forEach((r, i) => text(r, 830, 368 + i * 38, 20, '#fff'));
  button(830, 556, 320, 58, '⛵ SAIL AGAIN (R)', () => newRun(), { size: 23 });
  topBar();
}

function drawDeckOverlay() {
  ctx.fillStyle = 'rgba(6,16,28,.88)'; ctx.fillRect(0, 0, W, H);
  text(`🂠 YOUR DECK — ${S.deck.length} cards`, 640, 64, 30, '#ffd166', 'center', true);
  const sorted = [...S.deck].sort((a, b) => cardOf(a).name.localeCompare(cardOf(b).name));
  sorted.slice(0, 24).forEach((c, i) => {
    const x = 150 + (i % 8) * 140, y = 210 + Math.floor(i / 8) * 196;
    cardFace(ctx, cardOf(c), x, y, 128, 180, { upgraded: c.up });
  });
  if (S.relics.length) {
    text('Relics: ' + S.relics.map((r) => `${RELICS[r][0]} ${RELICS[r][1]}`).join(' · '), 640, 668, 17, '#bfeef2');
  }
  text('Click anywhere or press D / Esc to close', 640, 696, 16, 'rgba(255,255,255,.75)');
  S.zones.push({ x: 0, y: 0, w: W, h: H, action: () => { S.showDeck = false; } });
}

// ---------- input ----------
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
canvas.addEventListener('mousemove', (ev) => { S.mouse = canvasPos(ev); });
canvas.addEventListener('click', (ev) => {
  const p = canvasPos(ev); S.mouse = p;
  for (let i = S.zones.length - 1; i >= 0; i--) {
    const z = S.zones[i];
    if (p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h) { z.action(); return; }
  }
});
window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'd') { S.showDeck = !S.showDeck; return; }
  if (k === 'escape') { S.showDeck = false; if (S.combat) S.combat.selected = -1; return; }
  if (S.screen === 'title' && (k === 'enter' || k === ' ')) newRun();
  else if (S.screen === 'end' && k === 'r') newRun();
  else if (S.screen === 'combat') {
    if (k === 'e' || k === ' ') { ev.preventDefault(); endTurn(); }
    const n = Number(k);
    if (n >= 1 && n <= 9 && S.combat.hand[n - 1]) playCard(n - 1);
  }
});

// ---------- screenshot staging (?shot=play|map|reward|boss&seed=1) ----------
function stageShot() {
  newRun();
  S.relics = [0, 2, 6]; S.gold = 164; S.deck.push({ id: 'broadside', up: true }, { id: 'cinnamon', up: false }, { id: 'compass', up: false });
  if (SHOT === 'map') {
    for (let r = 0; r < 4; r++) { const n = S.map[r][1]; n.visited = true; S.pos = n; }
    S.floor = 3; S.hp = 54;
    S.message = 'Floor 4 taken. Sail north: battle, market — the chart is yours to choose.';
    S.screen = 'map'; return;
  }
  if (SHOT === 'reward') {
    S.floor = 3; S.hp = 47; S.relics = [0, 2, 7];
    S.reward = { gold: 46, choices: ['volcano', 'tradewind', 'kraken', 'typhoon'], relic: 6 };
    S.screen = 'reward'; return;
  }
  if (SHOT === 'boss') {
    S.floor = 8; S.hp = 38; S.relics = [0, 1, 2, 6, 7];
    S.pos = S.map[8][0];
    startCombat('boss');
    const c = S.combat, boss = c.enemies[0];
    boss.hp = 96; boss.heat = 4; boss.str = 2; boss.moveIdx = 3;
    c.hand = ['volcano', 'pepper', 'monsoon', 'compass', 'broadside'].map((id) => ({ id, up: id === 'broadside' }));
    c.energy = 3; c.block = 8; c.turn = 6; c.discard = [{ id: 'cutlass' }, { id: 'brace' }, { id: 'sailwind' }];
    S.log = 'Gunung Api rears back — a 24-damage eruption is coming. Block, or finish it!';
    return;
  }
  // default: mid-combat cover shot
  S.floor = 3; S.hp = 54;
  S.pos = S.map[3][1]; S.pos.visited = true;
  startCombat('battle');
  const c = S.combat;
  c.enemies = ['crab', 'imp', 'parrot'].map((id) => {
    const b = ENEMIES[id];
    return { id, name: b.name, icon: b.icon, hue: b.hue, moves: b.moves, hp: b.hp - 9, maxHp: b.hp, block: id === 'crab' ? 8 : 0, heat: id === 'imp' ? 3 : 0, str: 0, moveIdx: id === 'crab' ? 1 : id === 'imp' ? 2 : 1, seed: rnd() * 9, flash: 0, x: 0, y: 0 };
  });
  c.hand = ['pepper', 'broadside', 'brace', 'sailwind', 'nutmeg'].map((id) => ({ id, up: id === 'broadside' }));
  c.energy = 2; c.block = 9; c.turn = 3;
  c.discard = [{ id: 'cutlass' }, { id: 'cutlass' }, { id: 'brace' }];
  S.log = 'Turn 3 in the Ambon Strait — the Ember Imp is burning (Heat 3). Spend your 2 Energy!';
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  S.t += Math.min(0.05, (now - last) / 1000); last = now;
  S.zones = [];
  ctx.clearRect(0, 0, W, H);
  if (S.screen === 'title') drawTitle();
  else if (S.screen === 'map') drawMap();
  else if (S.screen === 'combat') drawCombat();
  else if (S.screen === 'reward') drawReward();
  else if (S.screen === 'shop') drawShop();
  else if (S.screen === 'rest') drawRest();
  else if (S.screen === 'event') drawEvent();
  else if (S.screen === 'end') drawEnd();
  // particles + floaters
  for (const p of S.particles) {
    p.x += p.vx / 60; p.y += p.vy / 60; p.vy += 9; p.life -= 1 / 60;
    ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  S.particles = S.particles.filter((p) => p.life > 0);
  for (const f of S.floaters) {
    f.y -= 0.9; f.life -= 1 / 90;
    ctx.globalAlpha = Math.max(0, f.life);
    text(f.text, f.x, f.y, 24, f.color, 'center', true);
  }
  ctx.globalAlpha = 1;
  S.floaters = S.floaters.filter((f) => f.life > 0);
  if (S.showDeck) drawDeckOverlay();
  requestAnimationFrame(frame);
}
if (SHOT) stageShot();
requestAnimationFrame(frame);
