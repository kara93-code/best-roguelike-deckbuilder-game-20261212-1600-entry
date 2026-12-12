// Run state and combat rules. Pure logic, no DOM: the renderer reads
// this state, and the headless sim plays whole runs against it.
import { CARD_POOL, cardById, STARTER_DECK, RELICS } from './cards.js';
import { FOES, BOSSES, foeById, ROAD } from './foes.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const shuffle = (rng, a) => { for (let i = a.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function newRun(seed) {
  return {
    seed, rng: makeRng(seed), room: 0, phase: 'doors', // doors|fight|reward|rest|shop|event|won|dead
    hp: 86, maxHp: 86, gold: 60, deck: [...STARTER_DECK], upgrades: {},
    relics: [], score: { rooms: 0, damage: 0, emberPayoff: 0, emberBanked: 0, kills: 0, goldEarned: 0 },
    log: ['You carry a cold bank down a burning road. Unspent energy becomes Ember.'],
    fight: null, reward: null, shop: null, event: null, lastPayoff: null,
  };
}
export const emberCap = (run) => run.relics.includes('embercap') ? 9 : 6;
export const emberValue = (run) => run.fight?.powers.includes('rage') ? 4 : 3;

function pickFoes(run, kind) {
  const act = ROAD[run.room].act;
  if (kind === 'boss') return [BOSSES[act - 1].id];
  const pool = FOES.slice(0, 3 + act * 2).map(f => f.id);
  const n = kind === 'elite' ? 2 : (run.room < 2 ? 1 : (run.rng() < 0.55 ? 2 : 1));
  const out = [];
  for (let i = 0; i < n; i++) out.push(pool[(run.rng() * pool.length) | 0]);
  if (kind === 'elite') out.push(pool[(run.rng() * pool.length) | 0]);
  return out.slice(0, 3);
}

export function enterRoom(run, kind) {
  run.phase = kind === 'fight' || kind === 'elite' || kind === 'boss' ? 'fight' : kind;
  run.roomKind = kind;
  if (run.phase === 'fight') startFight(run, kind);
  if (kind === 'shop') {
    const offers = shuffle(run.rng, [...CARD_POOL.filter(c => c.rarity !== 'starter')]).slice(0, 4)
      .map(c => ({ id: c.id, price: c.rarity === 'rare' ? 95 : c.rarity === 'uncommon' ? 65 : 45 }));
    run.shop = { offers, removePrice: 60 };
  }
  if (kind === 'event') {
    const events = [
      { title:'The Tolling Shrine', body:'A shrine rings when you pass. Pay 30 gold, or bleed for the bell.', a:'Pay 30 gold → gain a relic', b:'Lose 8 HP → bank starts every fight at 3 Ember' },
      { title:'A Cold Forge', body:'The forge is cold but the coals remember. Feed it a card, or warm your hands.', a:'Lose a random card → heal 18', b:'Heal 8, nothing else' },
      { title:'The Ledger Stone', body:'Names and numbers, carved deep. Read your name, or carve a new one.', a:'Upgrade a random card', b:'Gain 70 gold' },
    ];
    run.event = events[(run.rng() * events.length) | 0];
  }
  return run;
}

function startFight(run, kind) {
  const scale = 0.88 + run.room * 0.022 + (kind === 'elite' ? 0.18 : 0);
  const foes = pickFoes(run, kind).map((id, i) => {
    const base = foeById(id);
    const hp = Math.round(base.hp * scale);
    return { ...base, hp, maxHp: hp, block: 0, vuln: 0, weak: 0, str: 0, moveIdx: i % base.moves.length, dead: false };
  });
  run.fight = {
    kind, foes, turn: 0, energy: 0, maxEnergy: 3, block: run.relics.includes('ironbark') ? 8 : 0,
    ember: run.relics.includes('coalheart') ? 2 : 0, powers: [], mirror: false, weakSelf: 0,
    drawPile: shuffle(run.rng, [...run.deck]), hand: [], discard: [], exhaust: [],
  };
  beginTurn(run, true);
}

export function beginTurn(run, first = false) {
  const f = run.fight;
  f.turn++;
  f.energy = f.maxEnergy + (first && run.relics.includes('widebellows') ? 1 : 0);
  if (!first) f.block = 0;
  if (f.powers.includes('fortify')) f.block += 3;
  drawCards(run, first && run.relics.includes('deeppockets') ? 6 : 5);
}
export function drawCards(run, n) {
  const f = run.fight;
  for (let i = 0; i < n; i++) {
    if (!f.drawPile.length) { f.drawPile = shuffle(run.rng, f.discard); f.discard = []; }
    if (f.drawPile.length && f.hand.length < 10) f.hand.push(f.drawPile.pop());
  }
}
const upgraded = (run, id) => (run.upgrades[id] || 0) > 0;
export function cardNumbers(run, id) {
  const c = { ...cardById(id) };
  if (upgraded(run, id)) { if (c.dmg) c.dmg += 3; if (c.block) c.block += 3; c.name += '+'; }
  return c;
}

function damageFoe(run, foe, amount, label) {
  let dmg = amount;
  if (foe.vuln > 0) dmg = Math.round(dmg * 1.5);
  const blocked = Math.min(foe.block, dmg);
  foe.block -= blocked; dmg -= blocked;
  foe.hp -= dmg; run.score.damage += dmg;
  run.log.push(`${label} hits ${foe.name} for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (foe.hp <= 0 && !foe.dead) { foe.dead = true; foe.hp = 0; run.score.kills++; run.log.push(`${foe.name} falls.`); }
  return dmg;
}

export function playCard(run, handIdx, targetIdx = 0) {
  const f = run.fight;
  if (!f || run.phase !== 'fight') return false;
  const id = f.hand[handIdx];
  if (!id) return false;
  const c = cardNumbers(run, id);
  if (c.cost > f.energy) { run.log.push(`Not enough energy for ${c.name} (needs ${c.cost}).`); return false; }
  f.energy -= c.cost;
  f.hand.splice(handIdx, 1);
  (c.exhaust ? f.exhaust : f.discard).push(id);
  const alive = f.foes.filter(x => !x.dead);
  const target = f.foes[targetIdx]?.dead ? alive[0] : f.foes[targetIdx];
  if (c.block) { f.block += c.block; run.log.push(`${c.name}: +${c.block} Block (now ${f.block}).`); }
  if (c.ember) { const add = Math.min(emberCap(run) - f.ember, c.ember); f.ember += add; run.score.emberBanked += add; run.log.push(`${c.name}: banked ${add} Ember (bank ${f.ember}).`); }
  if (c.energy) f.energy += c.energy;
  if (c.heal) { run.hp = Math.min(run.maxHp, run.hp + c.heal); run.log.push(`${c.name}: healed ${c.heal} (HP ${run.hp}).`); }
  if (c.power) { f.powers.push(c.power); if (c.power === 'mirror') f.mirror = true; run.log.push(`${c.name} is in play.`); }
  if (c.vuln && target) { const t = c.all ? alive : [target]; t.forEach(x => x.vuln += c.vuln); run.log.push(`${c.name}: Vulnerable applied.`); }
  if (c.weak && target) { target.weak += c.weak; run.log.push(`${c.name}: ${target.name} is Weak.`); }
  if (c.detonate) {
    const each = f.ember * 5;
    run.log.push(`Detonate Bank: ${f.ember} Ember × 5 = ${each} to every foe.`);
    run.score.emberPayoff += each * alive.length; run.lastPayoff = { ember: f.ember, bonus: each, card: c.name };
    f.ember = 0;
    alive.forEach(x => damageFoe(run, x, each, c.name));
  } else if (c.dmg || c.perEmber) {
    // The bank pays out on a strike unless the card says it keeps the bank.
    const keepsBank = !!c.perEmber;
    const bonus = keepsBank ? f.ember * c.perEmber : f.ember * emberValue(run);
    if (bonus > 0) {
      run.score.emberPayoff += bonus;
      run.lastPayoff = { ember: f.ember, bonus, card: c.name };
      run.log.push(`EMBER BANK PAYS: ${f.ember} Ember × ${keepsBank ? c.perEmber : emberValue(run)} = +${bonus} on ${c.name}.`);
    }
    if (!keepsBank) f.ember = 0;
    let base = (c.dmg || 0) + (run.relics.includes('sharpened') ? 2 : 0);
    if (c.execute && target && target.hp < target.maxHp / 2) base = c.execute + 12;
    if (f.weakSelf > 0) base = Math.round(base * 0.75);
    const hits = c.hits || 1;
    if (c.all) alive.forEach((x, i) => damageFoe(run, x, base + (i === 0 ? bonus : 0), c.name));
    else if (target) {
      if (c.strip) target.block = 0;
      for (let h = 0; h < hits && !target.dead; h++) damageFoe(run, target, base + (h === 0 ? bonus : 0), c.name);
    }
  }
  if (c.draw) drawCards(run, c.draw);
  checkFightEnd(run);
  return true;
}

export function endTurn(run) {
  const f = run.fight;
  if (!f || run.phase !== 'fight') return;
  // THE LOOP: unspent energy banks as Ember instead of vanishing.
  const banked = Math.min(emberCap(run) - f.ember, f.energy + (f.powers.includes('ledger') ? 1 : 0));
  if (banked > 0) { f.ember += banked; run.score.emberBanked += banked; run.log.push(`Turn ends: ${f.energy} unspent energy banks as ${banked} Ember (bank ${f.ember} → next strike +${f.ember * emberValue(run)}).`); }
  f.discard.push(...f.hand); f.hand = [];
  for (const foe of f.foes) {
    if (foe.dead) continue;
    const move = foe.moves[foe.moveIdx % foe.moves.length];
    foe.moveIdx++;
    const str = foe.str;
    const hitPlayer = (raw) => {
      let dmg = Math.max(0, raw + str);
      if (foe.weak > 0) dmg = Math.round(dmg * 0.75);
      if (f.mirror) { f.mirror = false; run.log.push(`Mirror Guard reflects ${dmg} back at ${foe.name}!`); damageFoe(run, foe, dmg, 'Mirror'); return; }
      const blocked = Math.min(f.block, dmg);
      f.block -= blocked; dmg -= blocked; run.hp -= dmg;
      run.log.push(`${foe.name} hits you for ${dmg}${blocked ? ` (${blocked} blocked)` : ''}. HP ${Math.max(0, run.hp)}.`);
      if (f.powers.includes('thorns')) damageFoe(run, foe, 3, 'Cinder Thorns');
    };
    if (move.k === 'hit') hitPlayer(move.v);
    else if (move.k === 'multi') for (let i = 0; i < (move.n || 2); i++) hitPlayer(move.v);
    else if (move.k === 'drain') { hitPlayer(move.v); foe.hp = Math.min(foe.maxHp, foe.hp + move.v); }
    else if (move.k === 'guard') { foe.block += move.v; run.log.push(`${foe.name} guards (+${move.v} Block).`); }
    else if (move.k === 'buff') { foe.str += move.v; run.log.push(`${foe.name} grows stronger (+${move.v} Strength).`); }
    else if (move.k === 'hex') { f.weakSelf += move.v; run.log.push(`${foe.name} hexes you: strikes deal 25% less for ${move.v} turns.`); }
    if (foe.vuln > 0) foe.vuln--;
    if (foe.weak > 0) foe.weak--;
    if (run.hp <= 0) { run.hp = 0; run.phase = 'dead'; run.log.push('The bank goes cold. The run ends.'); return; }
  }
  if (f.weakSelf > 0) f.weakSelf--;
  checkFightEnd(run);
  if (run.phase === 'fight') beginTurn(run);
}

function checkFightEnd(run) {
  const f = run.fight;
  if (!f || f.foes.some(x => !x.dead)) return;
  run.score.rooms++;
  const baseGold = f.kind === 'boss' ? 90 : f.kind === 'elite' ? 55 : 28 + ((run.rng() * 18) | 0);
  const gold = Math.round(baseGold * (run.relics.includes('luckycoin') ? 1.35 : 1));
  run.gold += gold; run.score.goldEarned += gold;
  run.hp = Math.min(run.maxHp, run.hp + 5 + (run.relics.includes('bloodember') ? 4 : 0));
  run.log.push(`Room ${run.room + 1} cleared. +${gold} gold.`);
  if (run.room >= 14) { run.phase = 'won'; return; }
  const choices = shuffle(run.rng, [...CARD_POOL.filter(c => c.rarity !== 'starter')]).slice(0, 3).map(c => c.id);
  const relic = (f.kind === 'elite' || f.kind === 'boss')
    ? RELICS.find(r => !run.relics.includes(r.id))?.id : null;
  if (relic) { run.relics.push(relic); run.log.push(`Relic gained: ${RELICS.find(r => r.id === relic).name}.`); }
  run.reward = { gold, choices, relic };
  run.phase = 'reward';
}

export function takeReward(run, cardId) {
  if (cardId) { run.deck.push(cardId); run.log.push(`Added ${cardById(cardId).name} to the deck (${run.deck.length} cards).`); }
  else run.log.push('Skipped the card. A lean deck draws its best cards more often.');
  advance(run);
}
export function advance(run) {
  run.room++; run.fight = null; run.reward = null; run.shop = null; run.event = null;
  run.phase = run.room >= 15 ? 'won' : 'doors';
}
export function restChoice(run, mode) {
  if (mode === 'heal') { const h = Math.min(run.maxHp - run.hp, Math.round(run.maxHp * 0.35)); run.hp += h; run.log.push(`Rested: healed ${h} (HP ${run.hp}).`); }
  else {
    const cand = run.deck.find(id => !run.upgrades[id]);
    if (cand) { run.upgrades[cand] = 1; run.log.push(`Upgraded ${cardById(cand).name} → ${cardById(cand).name}+ (+3).`); }
  }
  run.score.rooms++; advance(run);
}
export function shopBuy(run, idx) {
  const offer = run.shop?.offers[idx];
  if (!offer || run.gold < offer.price) return false;
  run.gold -= offer.price; run.deck.push(offer.id);
  run.log.push(`Bought ${cardById(offer.id).name} for ${offer.price} gold.`);
  run.shop.offers.splice(idx, 1);
  return true;
}
export function shopRemove(run) {
  if (!run.shop || run.gold < run.shop.removePrice || run.deck.length <= 6) return false;
  run.gold -= run.shop.removePrice;
  const idx = run.deck.findIndex(id => cardById(id).rarity === 'starter');
  const [gone] = run.deck.splice(idx >= 0 ? idx : 0, 1);
  run.log.push(`Removed ${cardById(gone).name} from the deck for ${run.shop.removePrice} gold.`);
  run.shop.removePrice += 25;
  return true;
}
export function eventChoice(run, which) {
  const ev = run.event;
  if (!ev) return;
  if (ev.title.includes('Shrine')) {
    if (which === 'a' && run.gold >= 30) { run.gold -= 30; const r = RELICS.find(x => !run.relics.includes(x.id)); if (r) { run.relics.push(r.id); run.log.push(`Relic gained: ${r.name}.`); } }
    else if (which === 'b') { run.hp = Math.max(1, run.hp - 8); if (!run.relics.includes('coalheart')) run.relics.push('coalheart'); run.log.push('You bleed for the bell. Fights now start with Ember banked.'); }
    else { run.log.push('You cannot pay. The shrine stays silent.'); return; }
  } else if (ev.title.includes('Forge')) {
    if (which === 'a') { const i = (run.rng() * run.deck.length) | 0; const [gone] = run.deck.splice(i, 1); run.hp = Math.min(run.maxHp, run.hp + 18); run.log.push(`Fed ${cardById(gone).name} to the forge. Healed 18.`); }
    else { run.hp = Math.min(run.maxHp, run.hp + 8); run.log.push('Warm hands. Healed 8.'); }
  } else {
    if (which === 'a') { const cand = run.deck.find(id => !run.upgrades[id]); if (cand) { run.upgrades[cand] = 1; run.log.push(`Upgraded ${cardById(cand).name}.`); } }
    else { run.gold += 70; run.score.goldEarned += 70; run.log.push('Carved a new name. +70 gold.'); }
  }
  run.score.rooms++; advance(run);
}
export function finalScore(run) {
  const s = run.score;
  const parts = [
    ['Rooms cleared', s.rooms, 120],
    ['Damage dealt', s.damage, 2],
    ['Ember payoff damage', s.emberPayoff, 3],
    ['Foes felled', s.kills, 45],
    ['HP remaining', run.hp, 6],
    ['Gold earned', s.goldEarned, 1],
  ];
  return { parts, total: parts.reduce((a, [, v, m]) => a + v * m, 0) };
}
