// 9 foe kinds and 3 bosses, each with a readable intent cycle.
// Intent kinds: hit (damage), multi (hits x damage), guard (block),
// buff (strength up), hex (weakens your strikes), drain (hit + heal).
export const FOES = [
  { id:'moth',    name:'Ash Moth',      hp:22, hue:38,  shape:'moth',  moves:[{k:'hit',v:6},{k:'hex',v:1},{k:'hit',v:8}] },
  { id:'sentry',  name:'Kiln Sentry',   hp:34, hue:14,  shape:'tower', moves:[{k:'guard',v:9},{k:'hit',v:9},{k:'hit',v:7}] },
  { id:'hound',   name:'Cinder Hound',  hp:26, hue:4,   shape:'hound', moves:[{k:'multi',v:4,n:2},{k:'hit',v:7},{k:'multi',v:3,n:3}] },
  { id:'widow',   name:'Smoke Widow',   hp:28, hue:265, shape:'widow', moves:[{k:'hex',v:2},{k:'drain',v:7},{k:'hit',v:10}] },
  { id:'golem',   name:'Slag Golem',    hp:48, hue:210, shape:'golem', moves:[{k:'hit',v:12},{k:'guard',v:12},{k:'hit',v:14}] },
  { id:'imp',     name:'Ledger Imp',    hp:20, hue:130, shape:'imp',   moves:[{k:'hit',v:5},{k:'buff',v:2},{k:'multi',v:4,n:2}] },
  { id:'knight',  name:'Rust Knight',   hp:42, hue:350, shape:'knight',moves:[{k:'hit',v:10},{k:'guard',v:8},{k:'hit',v:13}] },
  { id:'bat',     name:'Vault Bat',     hp:18, hue:285, shape:'bat',   moves:[{k:'drain',v:6},{k:'hit',v:7},{k:'drain',v:8}] },
  { id:'priest',  name:'Pyre Priest',   hp:32, hue:45,  shape:'priest',moves:[{k:'buff',v:3},{k:'hit',v:11},{k:'guard',v:10}] },
];
export const BOSSES = [
  { id:'warden',  name:'BOSS · The Toll Warden', hp:60,  hue:20,  shape:'warden', moves:[{k:'hit',v:13},{k:'guard',v:14},{k:'multi',v:6,n:2},{k:'buff',v:2}] },
  { id:'auditor', name:'BOSS · The Auditor',     hp:84, hue:190, shape:'auditor',moves:[{k:'hex',v:2},{k:'hit',v:16},{k:'drain',v:12},{k:'guard',v:16}] },
  { id:'banker',  name:'FINAL BOSS · The Ember Banker', hp:112, hue:0, shape:'banker', moves:[{k:'multi',v:7,n:2},{k:'hit',v:19},{k:'guard',v:18},{k:'buff',v:3},{k:'hit',v:22}] },
];
export const foeById = (id) => [...FOES, ...BOSSES].find(f => f.id === id);

// The 15-room road: three acts of five, a boss closing each act.
// Each room offers a choice of doors, so runs differ by the road taken.
export const ROAD = [
  { act:1, doors:['fight','fight'] },
  { act:1, doors:['fight','event'] },
  { act:1, doors:['fight','shop'] },
  { act:1, doors:['elite','rest'] },
  { act:1, doors:['boss'] },
  { act:2, doors:['fight','fight'] },
  { act:2, doors:['event','fight'] },
  { act:2, doors:['shop','elite'] },
  { act:2, doors:['elite','rest'] },
  { act:2, doors:['boss'] },
  { act:3, doors:['fight','elite'] },
  { act:3, doors:['event','shop'] },
  { act:3, doors:['elite','fight'] },
  { act:3, doors:['rest','elite'] },
  { act:3, doors:['boss'] },
];
export const DOOR_LABEL = { fight:'Fight', elite:'Elite — relic', rest:'Rest — heal / upgrade', shop:'Shop', event:'Strange door', boss:'BOSS' };
export const DOOR_ICON = { fight:'⚔', elite:'★', rest:'✚', shop:'◉', event:'?', boss:'♛' };
