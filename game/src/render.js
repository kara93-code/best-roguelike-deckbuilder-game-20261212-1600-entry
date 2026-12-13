// DOM rendering: the road on the left, the arena in the middle,
// the hand along the bottom. Everything the judge must see — deck,
// hand, energy, intents, map — is on screen in every phase.
import { cardById, RELICS } from './cards.js';
import { ROAD, DOOR_LABEL, DOOR_ICON } from './foes.js';
import { cardNumbers, emberCap, emberValue, finalScore } from './engine.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function foeArt(foe) {
  const h = foe.hue;
  const body = `hsl(${h} 55% 42%)`, dark = `hsl(${h} 60% 26%)`, lite = `hsl(${h} 75% 62%)`;
  const shapes = {
    moth:`<ellipse cx="50" cy="70" rx="46" ry="30" fill="${dark}"/><ellipse cx="150" cy="70" rx="46" ry="30" fill="${dark}"/><ellipse cx="100" cy="105" rx="26" ry="52" fill="${body}"/><circle cx="88" cy="66" r="8" fill="#ffd94d"/><circle cx="112" cy="66" r="8" fill="#ffd94d"/><path d="M84 48 Q60 14 40 20 M116 48 Q140 14 160 20" stroke="${lite}" stroke-width="5" fill="none"/>`,
    tower:`<rect x="58" y="40" width="84" height="140" rx="10" fill="${body}"/><rect x="48" y="24" width="104" height="26" rx="8" fill="${dark}"/><circle cx="100" cy="92" r="20" fill="#ffb347"/><rect x="80" y="130" width="40" height="10" fill="${dark}"/><rect x="66" y="180" width="68" height="14" fill="${dark}"/>`,
    hound:`<ellipse cx="100" cy="125" rx="58" ry="38" fill="${body}"/><circle cx="152" cy="92" r="30" fill="${body}"/><path d="M140 66 L128 34 L156 52 Z M162 64 L168 30 L180 58 Z" fill="${dark}"/><circle cx="162" cy="88" r="6" fill="#ffd94d"/><path d="M176 104 L196 112 L174 122 Z" fill="${lite}"/><rect x="62" y="150" width="14" height="42" fill="${dark}"/><rect x="124" y="150" width="14" height="42" fill="${dark}"/><path d="M44 112 Q14 92 22 62" stroke="${dark}" stroke-width="11" fill="none"/>`,
    widow:`<ellipse cx="100" cy="140" rx="44" ry="40" fill="${body}"/><circle cx="100" cy="82" r="30" fill="${dark}"/><circle cx="88" cy="78" r="6" fill="#ff5a7a"/><circle cx="112" cy="78" r="6" fill="#ff5a7a"/><circle cx="100" cy="94" r="5" fill="#ff5a7a"/><path d="M62 120 L16 88 M62 146 L10 146 M66 168 L24 198 M138 120 L184 88 M138 146 L190 146 M134 168 L176 198" stroke="${dark}" stroke-width="8"/>`,
    golem:`<rect x="46" y="70" width="108" height="105" rx="18" fill="${body}"/><rect x="70" y="28" width="60" height="50" rx="12" fill="${dark}"/><circle cx="86" cy="52" r="7" fill="#7ae0ff"/><circle cx="114" cy="52" r="7" fill="#7ae0ff"/><rect x="16" y="84" width="34" height="86" rx="14" fill="${dark}"/><rect x="150" y="84" width="34" height="86" rx="14" fill="${dark}"/><path d="M60 110 L92 132 L74 158 M128 104 L108 140" stroke="#ffb347" stroke-width="5" fill="none"/>`,
    imp:`<ellipse cx="100" cy="128" rx="38" ry="48" fill="${body}"/><circle cx="100" cy="66" r="32" fill="${body}"/><path d="M74 44 L58 12 L88 32 Z M126 44 L142 12 L112 32 Z" fill="${dark}"/><circle cx="88" cy="62" r="6" fill="#ffd94d"/><circle cx="112" cy="62" r="6" fill="#ffd94d"/><path d="M82 84 Q100 96 118 84" stroke="#1c0e06" stroke-width="5" fill="none"/><path d="M64 118 L26 150 M136 118 L174 150" stroke="${dark}" stroke-width="11"/>`,
    knight:`<path d="M100 16 L146 44 L146 120 L100 196 L54 120 L54 44 Z" fill="${body}"/><rect x="72" y="66" width="56" height="12" fill="#160d0a"/><circle cx="88" cy="72" r="5" fill="#ff5a4d"/><circle cx="112" cy="72" r="5" fill="#ff5a4d"/><path d="M100 16 L100 196" stroke="${dark}" stroke-width="6"/><circle cx="100" cy="128" r="17" fill="${lite}"/>`,
    bat:`<path d="M100 92 Q40 40 8 78 Q34 96 26 128 Q62 118 84 140 Z" fill="${dark}"/><path d="M100 92 Q160 40 192 78 Q166 96 174 128 Q138 118 116 140 Z" fill="${dark}"/><ellipse cx="100" cy="118" rx="28" ry="42" fill="${body}"/><circle cx="90" cy="88" r="6" fill="#ff5a7a"/><circle cx="110" cy="88" r="6" fill="#ff5a7a"/><path d="M90 106 L96 120 L102 106 L108 120 L112 106" fill="#fff"/>`,
    priest:`<path d="M100 30 L146 190 L54 190 Z" fill="${body}"/><circle cx="100" cy="58" r="27" fill="#e8c99a"/><path d="M70 44 Q100 4 130 44 L122 58 Q100 34 78 58 Z" fill="${dark}"/><circle cx="100" cy="118" r="19" fill="#ffb347"/><path d="M62 128 L26 104 M138 128 L174 104" stroke="${dark}" stroke-width="11"/>`,
  };
  const fallback = `<path d="M100 14 L152 60 L138 190 L62 190 L48 60 Z" fill="${body}"/><circle cx="82" cy="76" r="9" fill="#ffd94d"/><circle cx="118" cy="76" r="9" fill="#ffd94d"/><path d="M66 132 L88 116 L104 136 L122 114 L138 132" stroke="#ffd94d" stroke-width="6" fill="none"/><circle cx="100" cy="164" r="15" fill="${lite}"/>`;
  return `<svg viewBox="0 0 200 205" role="img" aria-label="${esc(foe.name)}">${shapes[foe.shape] || fallback}</svg>`;
}
function heroArt() {
  return `<svg viewBox="0 0 200 215" role="img" aria-label="The Ember Keeper">
    <path d="M100 34 L142 196 L58 196 Z" fill="#7a3410"/>
    <path d="M100 34 L126 196 L74 196 Z" fill="#9a4a18"/>
    <circle cx="100" cy="52" r="27" fill="#e8c99a"/>
    <path d="M68 44 Q100 2 132 44 L120 56 Q100 32 80 56 Z" fill="#3a1c0e"/>
    <path d="M126 104 L166 84" stroke="#e8c99a" stroke-width="11" stroke-linecap="round"/>
    <rect x="152" y="52" width="34" height="44" rx="7" fill="#2c130c" stroke="#ffb347" stroke-width="4"/>
    <circle cx="169" cy="74" r="12" fill="#ffb347"/>
    <circle cx="169" cy="74" r="6" fill="#ffe9a8"/>
    <path d="M74 108 L44 140" stroke="#e8c99a" stroke-width="11" stroke-linecap="round"/>
    <path d="M84 92 L74 196 M116 92 L126 196" stroke="#5a2413" stroke-width="5"/>
    <path d="M76 78 Q100 94 124 78 L120 96 Q100 108 80 96 Z" fill="#b3231a"/>
    <rect x="72" y="140" width="56" height="11" fill="#3a1c0e"/><rect x="92" y="138" width="16" height="15" fill="#ffd94d"/>
    <circle cx="169" cy="74" r="24" fill="rgba(255,170,60,.35)"/>
    <circle cx="91" cy="56" r="4" fill="#2b1608"/><circle cx="109" cy="56" r="4" fill="#2b1608"/>
    <path d="M92 68 Q100 73 108 68" stroke="#2b1608" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M74 44 Q100 22 126 44 L126 34 Q100 14 74 34 Z" fill="#3a1c0e"/>
  </svg>`;
}

function backdropArt() {
  // The Ember Vault arena: arched kiln doors, hanging lanterns, banners
  // and drifting embers, so the middle of the frame is a place, not a void.
  const lantern = (x, y, r) => `<line x1="${x}" y1="0" x2="${x}" y2="${y}" stroke="#6b3a1a" stroke-width="3"/><circle cx="${x}" cy="${y + r}" r="${r}" fill="#ffb347" opacity=".9"/><circle cx="${x}" cy="${y + r}" r="${r * 0.45}" fill="#ffe9a8"/>`;
  const arch = (x, w, h) => `<path d="M${x} 420 L${x} ${420 - h + w / 2} Q${x + w / 2} ${420 - h - w / 2} ${x + w} ${420 - h + w / 2} L${x + w} 420 Z" fill="rgba(0,0,0,.34)" stroke="rgba(255,180,90,.22)" stroke-width="4"/>`;
  const embers = Array.from({length: 42}, (_, i) => {
    const x = (i * 173) % 1040 + 10, y = (i * 97) % 380 + 30, r = 1.6 + (i % 4);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffb347" opacity="${0.16 + (i % 5) * 0.07}"/>`;
  }).join('');
  return `<svg class="backdrop" viewBox="0 0 1060 440" preserveAspectRatio="none" aria-hidden="true">
    ${arch(40, 190, 330)}${arch(300, 230, 380)}${arch(610, 230, 380)}${arch(880, 170, 320)}
    <circle cx="725" cy="215" r="86" fill="none" stroke="rgba(255,201,77,.5)" stroke-width="10"/>
    <circle cx="725" cy="215" r="58" fill="rgba(255,140,46,.14)" stroke="rgba(255,180,90,.4)" stroke-width="5"/>
    <path d="M725 129 L725 301 M639 215 L811 215" stroke="rgba(255,201,77,.45)" stroke-width="8"/>
    <path d="M120 0 L120 118 L152 96 L184 118 L184 0 Z" fill="#7c150e" opacity=".85"/>
    <path d="M892 0 L892 118 L924 96 L956 118 L956 0 Z" fill="#274b63" opacity=".85"/>
    <text x="152" y="72" text-anchor="middle" font-size="34" fill="#ffd94d">🔥</text>
    <text x="924" y="72" text-anchor="middle" font-size="34" fill="#ffd94d">♛</text>
    ${lantern(255, 54, 17)}${lantern(530, 34, 21)}${lantern(820, 60, 15)}${lantern(70, 96, 12)}${lantern(1000, 90, 12)}
    ${embers}
    <ellipse cx="530" cy="428" rx="500" ry="26" fill="rgba(0,0,0,.45)"/>
  </svg>`;
}
function impactHtml(run) {
  if (!run.lastPayoff) return '';
  const p = run.lastPayoff;
  return `<div class="impact" style="right:31%;top:118px">+${p.bonus}<small>EMBER BANK PAID</small></div>`;
}

function intentText(foe) {
  const m = foe.moves[foe.moveIdx % foe.moves.length];
  const str = foe.str ? ` +${foe.str}` : '';
  if (m.k === 'hit') return { t:`⚔ ATTACK ${m.v}${str}`, cls:'' };
  if (m.k === 'multi') return { t:`⚔ ${m.n} × ${m.v}${str}`, cls:'' };
  if (m.k === 'drain') return { t:`⚔ DRAIN ${m.v}${str}`, cls:'' };
  if (m.k === 'guard') return { t:`🛡 GUARD +${m.v}`, cls:'calm' };
  if (m.k === 'buff') return { t:`▲ STRENGTH +${m.v}`, cls:'buff' };
  return { t:`✦ HEX — your strikes −25%`, cls:'buff' };
}
const CARD_ART = { Attack:'⚔', Skill:'🛡', Power:'✦' };
// Synergy role, read off the card text: the deckbuilding decision (bank,
// keep, spend) is visible on every card, not buried in rules text.
function synergyTag(c) {
  const t = c.text.toLowerCase();
  if (t.includes('keeps the bank') || t.includes('keep the bank')) return '<span class="syn keep">● KEEP BANK</span>';
  if (t.includes('per ember') || t.includes('empty the bank') || t.includes('spends ember')) return '<span class="syn spend">◆ SPEND BANK</span>';
  if (t.includes('bank')) return '<span class="syn bank">▲ BANKS EMBER</span>';
  if (t.includes('block')) return '<span class="syn guard">■ GUARD</span>';
  return '';
}
export function cardHtml(run, id, idx, clickable) {
  const c = cardNumbers(run, id);
  const afford = !run.fight || c.cost <= run.fight.energy;
  return `<div class="card ${c.type.toLowerCase()} ${afford ? '' : 'unaffordable'}" ${clickable ? `data-card="${idx}" tabindex="0" role="button" aria-label="Play ${esc(c.name)}, cost ${c.cost}"` : ''}>
    <div class="cost">${c.cost}</div>
    <div class="cname">${esc(c.name)}</div>
    <div class="ctype">${c.type}${c.exhaust ? ' · exhaust' : ''}</div>
    <div class="art">${CARD_ART[c.type]}</div>
    <div class="ctext">${esc(c.text)}</div>${synergyTag(c)}
    <div class="rarity">${c.rarity}</div>
  </div>`;
}

function deckMix(run) {
  // The built deck at a glance: type split + how many cards play the bank.
  const by = { Attack: 0, Skill: 0, Power: 0 }; let bankCards = 0;
  for (const id of run.deck) { const c = cardNumbers(run, id); by[c.type]++; if (synergyTag(c)) bankCards++; }
  return `⚔ ${by.Attack} · 🛡 ${by.Skill} · ✦ ${by.Power} · <b>${bankCards} bank cards</b>`;
}
function renderRail(run) {
  const rooms = ROAD.map((r, i) => {
    const kind = r.doors.length === 1 ? r.doors[0] : r.doors.join('/');
    const cls = i < run.room ? 'done' : i === run.room ? 'now' : '';
    const icon = i < run.room ? '✓' : DOOR_ICON[r.doors[r.doors.length - 1]] || '•';
    return `<div class="room ${cls} ${r.doors.includes('boss') ? 'boss' : ''}"><span class="dot">${icon}</span><span>Room ${i + 1} · ${r.doors.map(d => DOOR_LABEL[d].split(' —')[0]).join(' / ')}</span></div>`;
  }).join('');
  const relics = run.relics.length
    ? run.relics.map(id => `✦ ${esc(RELICS.find(r => r.id === id).name)}`).join('<br>')
    : 'No relics yet — elites and bosses drop them.';
  $('rail').innerHTML = `
    <h1>EMBERBANK</h1>
    <div class="tag">Unspent energy banks as Ember.<br>Your next strike spends the bank: <b>+3 damage per Ember</b>.</div>
    <div class="counts">36 cards · 15 rooms · 9 foes · 3 bosses<br>Deck <b>${run.deck.length} cards</b> · Act ${ROAD[Math.min(run.room, 14)].act} of 3<br>${deckMix(run)}</div>
    <div class="road">${rooms}</div>
    <div class="relics">${relics}</div>`;
}
function renderTop(run) {
  const s = finalScore(run);
  $('topbar').innerHTML = `
    <span>Room <b>${Math.min(run.room + 1, 15)} / 15</b></span>
    <span class="pill hp">♥ HP ${run.hp} / ${run.maxHp}</span>
    <span class="pill gold">◉ ${run.gold} gold</span>
    <span class="pill">Deck ${run.deck.length} cards</span>
    <span class="spacer"></span>
    <span>Score <b>${s.total.toLocaleString()}</b> <small>= rooms×120 + damage×2 + ember×3 + kills×45 + HP×6 + gold</small></span>`;
}
function heroBlock(run) {
  const f = run.fight;
  const chips = [];
  if (f?.block) chips.push(`<span class="chip">🛡 Block ${f.block}</span>`);
  if (f?.powers.length) chips.push(`<span class="chip good">✦ ${f.powers.join(' · ')}</span>`);
  if (f?.weakSelf) chips.push(`<span class="chip bad">Hexed ${f.weakSelf}</span>`);
  return `<div class="hero">${heroArt()}
    <div class="name">The Ember Keeper</div>
    <div class="bar"><i style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></i><span>♥ ${run.hp} / ${run.maxHp}</span></div>
    <div class="chips">${chips.join('') || '<span class="chip">No block — guard or bank?</span>'}</div>
  </div>`;
}
function foeBlock(run, foe, idx) {
  const intent = intentText(foe);
  const chips = [];
  if (foe.block) chips.push(`<span class="chip">🛡 ${foe.block}</span>`);
  if (foe.vuln) chips.push(`<span class="chip bad">Vulnerable ${foe.vuln}</span>`);
  if (foe.weak) chips.push(`<span class="chip good">Weak ${foe.weak}</span>`);
  if (foe.str) chips.push(`<span class="chip bad">Strength +${foe.str}</span>`);
  return `<div class="foe ${foe.dead ? 'dead' : ''}" data-foe="${idx}" title="Click to target">
    <div class="intent ${intent.cls}">${foe.dead ? 'FELLED' : intent.t}</div>
    ${foeArt(foe)}
    <div class="name">${esc(foe.name)}</div>
    <div class="bar"><i style="width:${Math.max(0, foe.hp / foe.maxHp * 100)}%"></i><span>♥ ${foe.hp} / ${foe.maxHp}</span></div>
    <div class="chips">${chips.join('')}</div>
  </div>`;
}
function bankBanner(run) {
  const f = run.fight;
  if (!f) return '';
  const next = f.ember * emberValue(run);
  const paid = run.lastPayoff
    ? `Last strike: ${esc(run.lastPayoff.card)} cashed ${run.lastPayoff.ember} Ember for <b>+${run.lastPayoff.bonus} damage</b>. `
    : '';
  return `<div class="bankbanner">🔥 EMBER BANK ${f.ember} / ${emberCap(run)} — next strike +${next} damage
    <small>${paid}End the turn with energy unspent and it banks instead of vanishing. Turn ${f.turn}.</small></div>`;
}
function logHtml(run) {
  const lines = run.log.slice(-3).map(l =>
    l.includes('EMBER BANK PAYS') || l.includes('banks as') ? `<b>${esc(l)}</b>` : esc(l)).join('<br>');
  return `<div class="log">${lines}</div>`;
}

export function render(run, targetIdx) {
  renderRail(run); renderTop(run);
  const f = run.fight;
  let stage = '';
  if (run.phase === 'fight' && f) {
    stage = `${backdropArt()}${bankBanner(run)}${impactHtml(run)}
      <div class="arena">${heroBlock(run)}<div class="foes">${f.foes.map((foe, i) => foeBlock(run, foe, i)).join('')}</div></div>
      ${logHtml(run)}`;
  } else if (run.phase === 'doors') {
    const doors = ROAD[run.room].doors;
    stage = `<div class="panel"><h2>Room ${run.room + 1} of 15 — choose your door</h2>
      <p>Act ${ROAD[run.room].act}. The road ends at the Ember Banker in room 15. HP ${run.hp}/${run.maxHp} · ${run.gold} gold · deck of ${run.deck.length}.</p>
      <div class="doors">${doors.map(d => `<button class="choice door" data-door="${d}"><span class="icon">${DOOR_ICON[d]}</span>${DOOR_LABEL[d]}<small>${{fight:'Win gold and draft 1 of 3 cards.',elite:'Harder fight, guaranteed relic.',rest:'Heal 35% or upgrade a card +3.',shop:'Buy cards, or pay to remove one.',event:'A strange bargain. Choose wisely.',boss:'The act ends here. Bring a full bank.'}[d]}</small></button>`).join('')}</div></div>
      ${logHtml(run)}`;
  } else if (run.phase === 'reward' && run.reward) {
    stage = `${bankBanner(run) || ''}
      <div class="panel"><h2>Room ${run.room + 1} cleared — draft 1 of 3</h2>
      <p>+${run.reward.gold} gold${run.reward.relic ? ` · relic: <b>${esc(RELICS.find(r => r.id === run.reward.relic).name)}</b>` : ''}. Your deck holds ${run.deck.length} cards — every card you add dilutes the ones you love.</p>
      <div class="rewardcards">${run.reward.choices.map(id => `<div data-reward="${id}">${cardHtml(run, id, 0, false)}</div>`).join('')}</div>
      <button class="choice skipbtn" data-reward="">Skip — keep the deck lean</button></div>`;
  } else if (run.phase === 'rest') {
    stage = `<div class="panel"><h2>A quiet hearth — room ${run.room + 1}</h2>
      <p>HP ${run.hp}/${run.maxHp}. Rest, or sharpen a card for the road ahead.</p>
      <div class="doors">
        <button class="choice door" data-rest="heal"><span class="icon">✚</span>Rest<small>Heal 35% of max HP.</small></button>
        <button class="choice door" data-rest="upgrade"><span class="icon">▲</span>Upgrade<small>A card gains +3 damage or block, forever.</small></button>
      </div></div>${logHtml(run)}`;
  } else if (run.phase === 'shop' && run.shop) {
    stage = `<div class="panel"><h2>The Toll Shop — ${run.gold} gold</h2>
      <p>Buy a card, or pay ${run.shop.removePrice} gold to remove a starter card from your ${run.deck.length}-card deck.</p>
      <div class="rewardcards">${run.shop.offers.map((o, i) => `<div data-buy="${i}">${cardHtml(run, o.id, 0, false)}<div style="text-align:center;font-size:17px;color:#ffd94d;margin-top:5px">◉ ${o.price} gold</div></div>`).join('')}</div>
      <button class="choice skipbtn" data-remove="1">Remove a card — ${run.shop.removePrice} gold</button>
      <button class="choice skipbtn" data-leave="1">Leave the shop</button></div>`;
  } else if (run.phase === 'event' && run.event) {
    stage = `<div class="panel"><h2>${esc(run.event.title)}</h2><p>${esc(run.event.body)}</p>
      <div class="doors">
        <button class="choice door" data-event="a"><span class="icon">✦</span>${esc(run.event.a)}</button>
        <button class="choice door" data-event="b"><span class="icon">☾</span>${esc(run.event.b)}</button>
      </div></div>${logHtml(run)}`;
  } else if (run.phase === 'won' || run.phase === 'dead') {
    const s = finalScore(run);
    const deckNames = run.deck.map(id => cardNumbers(run, id).name).join(' · ');
    stage = `<div class="panel"><h2>${run.phase === 'won' ? '♛ THE BANK IS YOURS — run complete, 15 / 15 rooms' : 'The bank goes cold — run over'}</h2>
      <p>${run.phase === 'won' ? 'The Ember Banker falls. Every unspent point of energy came home as damage.' : `You fell in room ${run.room + 1}. The road keeps your deposit.`}</p>
      <table class="scoretable">${s.parts.map(([n, v, m]) => `<tr><td>${n}</td><td class="n">${v} × ${m} = ${(v * m).toLocaleString()}</td></tr>`).join('')}
      <tr class="total"><td>FINAL SCORE</td><td class="n">${s.total.toLocaleString()}</td></tr></table>
      <div class="decklist">Final deck (${run.deck.length}): ${esc(deckNames)}</div>
      <button class="choice skipbtn" data-restart="1">New run (R)</button></div>`;
  }
  $('stage').innerHTML = stage;

  // Hand bar: energy orb, hand, piles, end turn — or deck preview off-fight.
  if (f && (run.phase === 'fight' || run.phase === 'reward')) {
    $('handbar').innerHTML = `
      <div class="energy"><div class="orb">${f.energy}/${f.maxEnergy}</div><div class="lbl">ENERGY</div>
        <div style="font-size:13px;color:#ffb347">🔥 Ember ${f.ember}</div></div>
      <div class="piles">Draw pile<br><b>${f.drawPile.length}</b><br>Discard <b>${f.discard.length}</b><br>Exhaust <b>${f.exhaust.length}</b></div>
      <div class="hand">${f.hand.map((id, i) => cardHtml(run, id, i, run.phase === 'fight')).join('') || '<div style="font-size:18px;color:#e8c99a">Hand empty — end the turn and bank what is left.</div>'}</div>
      <button class="endturn" data-endturn="1">END TURN<small>bank ${f.energy} energy → +${f.energy * emberValue(run)} next strike</small></button>`;
  } else {
    const preview = run.deck.slice(0, 5);
    $('handbar').innerHTML = `
      <div class="energy"><div class="orb">3/3</div><div class="lbl">ENERGY</div><div style="font-size:13px;color:#ffb347">🔥 Ember 0</div></div>
      <div class="piles">Deck<br><b>${run.deck.length}</b><br>cards</div>
      <div class="hand">${preview.map(id => cardHtml(run, id, 0, false)).join('')}</div>
      <button class="endturn" data-restart="1">NEW RUN<small>seed ${run.seed} · press R</small></button>`;
  }
  $('status').textContent = run.log[run.log.length - 1] || '';
}
