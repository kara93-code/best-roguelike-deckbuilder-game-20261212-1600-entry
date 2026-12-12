// Input and boot. Mouse: click a foe to target it, click a card to play
// it, END TURN banks unspent energy. Keyboard: 1-9 play, E ends turn,
// Tab cycles target, R starts a new run.
import { newRun, enterRoom, playCard, endTurn, takeReward, restChoice, shopBuy, shopRemove, eventChoice, advance } from './engine.js';
import { render } from './render.js';
import { blip } from './audio.js';

const params = new URLSearchParams(location.search);
let run, target = 0;

function freshRun(seed) {
  run = newRun(seed);
  enterRoom(run, 'fight'); // boot straight into a playable fight
  target = 0;
  render(run, target);
}

// Deterministic screenshot setups: real engine state, arranged mid-run
// so each shot shows deck, hand, energy, intents and the road at once.
function shotSetup(name) {
  run = newRun(20261212);
  run.deck.push('heavy','twin','bank2','interest','wall','vuln','cascade','detonate','fortify','leech');
  run.relics.push('coalheart','ironbark');
  run.gold = 148; run.hp = 54;
  run.score = { rooms: 7, damage: 412, emberPayoff: 96, emberBanked: 31, kills: 13, goldEarned: 386 };
  if (name === 'cover' || name === 'play') {
    run.room = 7; enterRoom(run, 'elite');
    const f = run.fight;
    f.foes[0] = { ...f.foes[0], name:'Rust Knight', shape:'knight', hue:350, hp:23, maxHp:52, block:8, vuln:2, moves:[{k:'hit',v:13},{k:'guard',v:8}], moveIdx:0 };
    f.foes[1] = { ...f.foes[1], name:'Pyre Priest', shape:'priest', hue:45, hp:31, maxHp:40, str:3, moves:[{k:'hit',v:11},{k:'buff',v:3}], moveIdx:0 };
    f.foes = f.foes.slice(0, 2);
    f.hand = ['interest','heavy','guard','bank2','twin'];
    f.drawPile = run.deck.slice(0, 9); f.discard = run.deck.slice(9, 14); f.exhaust = ['energy'];
    f.energy = 2; f.ember = 4; f.block = 11; f.turn = 3; f.powers = ['fortify'];
    run.lastPayoff = { ember: 4, bonus: 12, card: 'Cinder Strike' };
    run.log = [
      'Turn ends: 2 unspent energy banks as 2 Ember (bank 4 → next strike +12).',
      'EMBER BANK PAYS: 4 Ember × 3 = +12 on Cinder Strike.',
      'Cinder Strike hits Rust Knight for 19. Interest Paid would keep the bank: 6 + 4×2 = 14.',
    ];
  } else if (name === 'reward') {
    run.room = 4; run.score.rooms = 5;
    enterRoom(run, 'boss');
    const f = run.fight;
    f.hand = ['strike','guard','save','poke','brace'];
    f.drawPile = run.deck.slice(0, 8); f.discard = run.deck.slice(8, 13);
    f.energy = 3; f.ember = 3; f.block = 6; f.turn = 6;
    run.reward = { gold: 90, choices: ['detonate','vault','colossus'], relic: 'embercap' };
    if (!run.relics.includes('embercap')) run.relics.push('embercap');
    run.phase = 'reward';
    run.log = ['BOSS · The Toll Warden falls. Room 5 cleared. +90 gold.', 'Relic gained: Bigger Bank.'];
  } else if (name === 'boss') {
    run.room = 14; run.hp = 41; run.score.rooms = 14; run.score.damage = 1180; run.score.emberPayoff = 310; run.score.kills = 27; run.score.goldEarned = 940;
    enterRoom(run, 'boss');
    const f = run.fight;
    f.foes[0].hp = 86; f.foes[0].block = 18; f.foes[0].str = 3; f.foes[0].vuln = 1;
    f.foes[0].moves = [{k:'hit',v:22},{k:'guard',v:18}]; f.foes[0].moveIdx = 0;
    f.hand = ['detonate','vault','colossus','guard','allin'];
    f.drawPile = run.deck.slice(0, 7); f.discard = run.deck.slice(7, 15); f.exhaust = ['overclock','phoenix'];
    f.energy = 3; f.ember = 6; f.block = 14; f.turn = 4; f.powers = ['rage','ledger'];
    run.lastPayoff = { ember: 6, bonus: 24, card: 'Anvil Blow' };
    run.log = [
      'EMBER BANK PAYS: 6 Ember × 4 (Banked Rage) = +24 on Anvil Blow.',
      'The Ember Banker winds up for 22. Detonate Bank: 6 Ember × 5 = 30 to every foe.',
    ];
  } else if (name === 'end') {
    run.room = 15; run.phase = 'won'; run.hp = 38; run.gold = 212;
    run.score = { rooms: 15, damage: 1436, emberPayoff: 402, emberBanked: 88, kills: 29, goldEarned: 1075 };
    run.relics.push('embercap','bloodember','sharpened');
    run.log = ['FINAL BOSS · The Ember Banker falls. The bank is yours.'];
  }
  render(run, target);
}

const shot = params.get('shot');
if (shot) shotSetup(shot);
else freshRun(Number(params.get('seed')) || ((Math.random() * 1e9) | 0));

function after(action, sound) {
  if (sound) blip(sound);
  if (run.fight) {
    const alive = run.fight.foes.findIndex(f => !f.dead);
    if (run.fight.foes[target]?.dead && alive >= 0) target = alive;
  }
  render(run, target);
}
document.addEventListener('click', (e) => {
  const foe = e.target.closest('[data-foe]');
  if (foe) { target = Number(foe.dataset.foe); blip('pick'); render(run, target); return; }
  const card = e.target.closest('[data-card]');
  if (card) { const ok = playCard(run, Number(card.dataset.card), target); after(ok, ok ? 'hit' : 'hurt'); return; }
  const reward = e.target.closest('[data-reward]');
  if (reward) { takeReward(run, reward.dataset.reward || null); after(true, 'pick'); return; }
  const door = e.target.closest('[data-door]');
  if (door) { enterRoom(run, door.dataset.door); target = 0; after(true, 'pick'); return; }
  const rest = e.target.closest('[data-rest]');
  if (rest) { restChoice(run, rest.dataset.rest); after(true, 'win'); return; }
  const buy = e.target.closest('[data-buy]');
  if (buy) { after(shopBuy(run, Number(buy.dataset.buy)), 'pick'); return; }
  if (e.target.closest('[data-remove]')) { after(shopRemove(run), 'pick'); return; }
  if (e.target.closest('[data-leave]')) { run.score.rooms++; advance(run); after(true, 'pick'); return; }
  const ev = e.target.closest('[data-event]');
  if (ev) { eventChoice(run, ev.dataset.event); after(true, 'pick'); return; }
  if (e.target.closest('[data-endturn]')) { const before = run.fight?.ember || 0; endTurn(run); after(true, (run.fight?.ember || 0) > before ? 'bank' : 'hurt'); return; }
  if (e.target.closest('[data-restart]')) { freshRun((Math.random() * 1e9) | 0); }
});
document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '9') { const ok = playCard(run, Number(e.key) - 1, target); after(ok, ok ? 'hit' : 'hurt'); }
  else if (e.key === 'e' || e.key === 'E' || e.key === ' ') { e.preventDefault(); endTurn(run); after(true, 'bank'); }
  else if (e.key === 'Tab') {
    e.preventDefault();
    if (run.fight) { const alive = run.fight.foes.map((f, i) => f.dead ? -1 : i).filter(i => i >= 0); target = alive[(alive.indexOf(target) + 1) % alive.length] ?? 0; render(run, target); }
  }
  else if (e.key === 'r' || e.key === 'R') freshRun((Math.random() * 1e9) | 0);
});
window.__shotReady = true;
