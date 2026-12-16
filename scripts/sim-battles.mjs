/* ================================================================
   戰鬥平衡模擬器（無瀏覽器）
   ----------------------------------------------------------------
   用與 src/battle/battle.ts 相同的公式，模擬「一般玩家」策略，
   對每個遭遇跑 N 場，輸出勝率與平均回合數，用來調難度。
   用法：
     npm run sim
     npm run sim -- --runs=400
     npm run sim -- --only=ch01_boss
   ================================================================ */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const D = path.join(ROOT, 'public/data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));

const chars = read('characters.json');
const skills = read('skills.json');
const items = read('items.json');
const enemies = read('enemies.json');
const encounters = read('encounters.json');

const arg = (k, d) => {
  const hit = process.argv.find((a) => a.startsWith(`--${k}=`));
  return hit ? hit.split('=')[1] : d;
};
const RUNS = Number(arg('runs', 300));
const ONLY = arg('only', '');

const BEATS = { metal: 'wood', wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', none: 'none' };

/* ---------------- 屬性 ---------------- */

function statsOf(id, level, equip = []) {
  const c = chars[id];
  const lv = level - 1;
  const s = {
    hp: Math.round(c.base.hp + c.growth.hp * lv),
    qi: Math.round(c.base.qi + c.growth.qi * lv),
    atk: Math.round(c.base.atk + c.growth.atk * lv),
    def: Math.round(c.base.def + c.growth.def * lv),
    spd: Math.round(c.base.spd + c.growth.spd * lv),
  };
  for (const e of equip) {
    const it = items[e];
    if (!it?.mod) continue;
    s.atk += it.mod.atk ?? 0;
    s.def += it.mod.def ?? 0;
    s.spd += it.mod.spd ?? 0;
  }
  return s;
}

function makeAlly(id, level, equip = []) {
  const c = chars[id];
  const s = statsOf(id, level, equip);
  return {
    id,
    side: 'ally',
    name: c.name,
    level,
    hp: s.hp,
    maxHp: s.hp,
    qi: s.qi,
    maxQi: s.qi,
    atk: s.atk,
    def: s.def,
    spd: s.spd,
    element: c.element,
    skills: c.skills,
    statuses: [],
    guard: false,
    alive: true,
    healItems: 2,
  };
}

function makeEnemy(id) {
  const e = enemies[id];
  return {
    id,
    side: 'enemy',
    name: e.name,
    level: 1,
    hp: e.hp,
    maxHp: e.hp,
    qi: 0,
    maxQi: 0,
    atk: e.atk,
    def: e.def,
    spd: e.spd,
    element: e.element,
    skills: e.skills ?? [],
    statuses: [],
    guard: false,
    alive: true,
    boss: !!e.boss,
  };
}

/* ---------------- 公式 ---------------- */

const rand = (a, b) => a + Math.random() * (b - a);

function computeDamage(atk, def, skill) {
  const power = skill?.power ?? 1;
  const pierce = skill?.pierce ?? 0;
  let base = atk.atk * power - def.def * 0.6 * (1 - pierce);
  base = Math.max(1, base);

  const el = skill?.element ?? atk.element;
  let mult = 1;
  if (el !== 'none' && def.element !== 'none') {
    if (BEATS[el] === def.element) mult = 1.5;
    else if (BEATS[def.element] === el) mult = 0.6;
  }
  const crit = Math.random() < 0.05;
  if (crit) mult *= 1.6;
  if (def.statuses.some((s) => s.id === 'shield')) mult *= 0.7;
  if (def.statuses.some((s) => s.id === 'weak')) mult *= 1.3;
  if (def.guard) mult *= 0.5;
  const variance = rand(0.92, 1.08);
  return { amount: Math.max(1, Math.round(base * mult * variance)), crit };
}

/** 期望傷害（不含亂數與暴擊），AI 選招用 */
function expectedDamage(atk, def, skill) {
  const power = skill?.power ?? 1;
  const pierce = skill?.pierce ?? 0;
  let base = Math.max(1, atk.atk * power - def.def * 0.6 * (1 - pierce));
  const el = skill?.element ?? atk.element;
  let mult = 1;
  if (el !== 'none' && def.element !== 'none') {
    if (BEATS[el] === def.element) mult = 1.5;
    else if (BEATS[def.element] === el) mult = 0.6;
  }
  if (def.statuses.some((s) => s.id === 'shield')) mult *= 0.7;
  if (def.statuses.some((s) => s.id === 'weak')) mult *= 1.3;
  return base * mult;
}

const effSpd = (c) => {
  let spd = c.spd;
  if (c.statuses.some((s) => s.id === 'haste')) spd *= 1.3;
  if (c.statuses.some((s) => s.id === 'freeze')) spd *= 0.5;
  return spd;
};

function applyStatus(c, id, turns) {
  if (turns <= 0) return;
  const ex = c.statuses.find((s) => s.id === id);
  if (ex) ex.turns = Math.max(ex.turns, turns);
  else c.statuses.push({ id, turns });
}

function resolveTargets(caster, skill, allies, enemies) {
  const foes = caster.side === 'ally' ? enemies : allies;
  const friends = caster.side === 'ally' ? allies : enemies;
  const aliveFoes = foes.filter((x) => x.alive);
  const aliveFriends = friends.filter((x) => x.alive);
  switch (skill.target) {
    case 'allEnemies':
      return aliveFoes;
    case 'allAllies':
      return aliveFriends;
    case 'self':
      return [caster];
    case 'deadAlly':
      return friends.filter((x) => !x.alive).slice(0, 1);
    case 'ally': {
      const hurt = aliveFriends.filter((x) => x.hp < x.maxHp);
      return hurt.length ? [hurt.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]] : [caster];
    }
    case 'enemy':
    default:
      return aliveFoes.length ? [aliveFoes[Math.floor(Math.random() * aliveFoes.length)]] : [];
  }
}

function dealDamage(target, amount) {
  target.hp = Math.max(0, target.hp - amount);
  if (target.hp <= 0) target.alive = false;
}

function tickStatuses(c) {
  for (const st of [...c.statuses]) {
    if (st.id === 'poison') dealDamage(c, Math.max(1, Math.round(c.maxHp * 0.05)));
    else if (st.id === 'burn') dealDamage(c, Math.max(1, Math.round(c.maxHp * 0.04 + c.atk * 0.15)));
  }
  if (!c.alive) return false;
  if (c.statuses.some((s) => s.id === 'freeze')) return false;
  if (c.statuses.some((s) => s.id === 'paralyze') && Math.random() < 0.5) return false;
  return true;
}

function decay(c) {
  for (const st of [...c.statuses]) {
    st.turns -= 1;
    if (st.turns <= 0) c.statuses = c.statuses.filter((x) => x !== st);
  }
}

/* ---------------- 行動 ---------------- */

function useSkill(caster, skill, allies, enemies) {
  caster.qi = Math.max(0, caster.qi - (caster.side === 'ally' ? skill.qi : 0));
  const targets = resolveTargets(caster, skill, allies, enemies);

  if (skill.heal && skill.heal > 0) {
    for (const t of targets) {
      if (!t.alive) continue;
      t.hp = Math.min(t.maxHp, t.hp + Math.round(caster.atk * skill.heal));
    }
  }
  if (skill.power > 0) {
    const hits = skill.hits ?? 1;
    for (const t of targets) {
      for (let h = 0; h < hits; h++) {
        if (!t.alive) break;
        const d = computeDamage(caster, t, skill);
        dealDamage(t, d.amount);
      }
    }
  }
  if (skill.status) {
    for (const t of targets) {
      if (t.alive && Math.random() < (skill.status.chance ?? 1)) {
        applyStatus(t, skill.status.id, skill.status.turns);
      }
    }
  }
}

function bestSingleTarget(caster, enemies) {
  const alive = enemies.filter((e) => e.alive);
  if (!alive.length) return null;
  return alive.sort((a, b) => a.hp - b.hp)[0];
}

function allyAct(a, allies, enemies) {
  const aliveFriends = allies.filter((x) => x.alive);
  const aliveFoes = enemies.filter((x) => x.alive);
  if (!aliveFoes.length) return;

  /* 復活 */
  const dead = allies.find((x) => !x.alive);
  const reviveSkill = a.skills.map((id) => skills[id]).find((s) => s && s.target === 'deadAlly' && a.qi >= s.qi);
  if (dead && reviveSkill) {
    useSkill(a, reviveSkill, allies, enemies);
    return;
  }

  /* 治療 */
  const healSkill = a.skills.map((id) => skills[id]).find((s) => s && s.heal > 0 && s.target === 'ally' && a.qi >= s.qi);
  const hurt = aliveFriends.filter((x) => x.hp / x.maxHp < 0.45);
  if (healSkill && hurt.length) {
    useSkill(a, healSkill, allies, enemies);
    return;
  }

  /* 沒技能就吃藥 */
  if (!healSkill && a.healItems > 0 && a.hp / a.maxHp < 0.35) {
    a.healItems--;
    a.hp = Math.min(a.maxHp, a.hp + 80);
    return;
  }

  /* 選傷害最高的招式（含全體） */
  const target = bestSingleTarget(a, enemies);
  if (!target) return;
  let bestSkill = null;
  let bestScore = expectedDamage(a, target, null);

  for (const sid of a.skills) {
    const sk = skills[sid];
    if (!sk || sk.power <= 0 || a.qi < sk.qi) continue;
    const targets = sk.target === 'allEnemies' ? aliveFoes : [target];
    const score = targets.reduce((sum, t) => sum + expectedDamage(a, t, sk), 0) * (sk.hits ?? 1);
    if (score > bestScore * 1.05) {
      bestScore = score;
      bestSkill = sk;
    }
  }

  if (bestSkill) useSkill(a, bestSkill, allies, enemies);
  else {
    const d = computeDamage(a, target, null);
    dealDamage(target, d.amount);
  }
}

function enemyAct(e, allies, enemies) {
  const aliveAllies = allies.filter((x) => x.alive);
  if (!aliveAllies.length) return;
  const sk = e.skills.map((id) => skills[id]).filter(Boolean);
  const hpRatio = e.hp / e.maxHp;
  const useSkill = sk.length > 0 && Math.random() < (hpRatio < 0.5 ? 0.55 : 0.35);

  if (useSkill) {
    const pick = sk[Math.floor(Math.random() * sk.length)];
    useSkill2(e, pick, allies, enemies);
  } else {
    const t = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
    const d = computeDamage(e, t, null);
    dealDamage(t, d.amount);
  }
}

function useSkill2(caster, skill, allies, enemies) {
  const targets = resolveTargets(caster, skill, allies, enemies);
  if (skill.heal && skill.heal > 0) {
    for (const t of targets) {
      if (!t.alive) continue;
      t.hp = Math.min(t.maxHp, t.hp + Math.round(caster.atk * skill.heal));
    }
  }
  if (skill.power > 0) {
    const hits = skill.hits ?? 1;
    for (const t of targets) {
      for (let h = 0; h < hits; h++) {
        if (!t.alive) break;
        const d = computeDamage(caster, t, skill);
        dealDamage(t, d.amount);
      }
    }
  }
  if (skill.status) {
    for (const t of targets) {
      if (t.alive && Math.random() < (skill.status.chance ?? 1)) {
        applyStatus(t, skill.status.id, skill.status.turns);
      }
    }
  }
}

/* ---------------- 模擬一場 ---------------- */

function simulate(encId, partyDef) {
  const enc = encounters[encId];
  const allies = partyDef.map((p) => makeAlly(p.id, p.level, p.equip));
  const foes = enc.enemies.map(makeEnemy);

  let round = 0;
  while (round++ < 200) {
    const order = [...allies, ...foes]
      .filter((c) => c.alive)
      .sort((a, b) => effSpd(b) - effSpd(a) + rand(-1.5, 1.5));

    for (const c of order) {
      if (!c.alive) continue;
      if (allies.every((x) => !x.alive) || foes.every((x) => !x.alive)) break;
      if (!tickStatuses(c)) {
        decay(c);
        continue;
      }
      if (c.side === 'ally') allyAct(c, allies, foes);
      else enemyAct(c, allies, foes);
      c.guard = false;
    }

    for (const c of [...allies, ...foes]) if (c.alive) decay(c);

    if (foes.every((x) => !x.alive)) {
      const hpLeft = allies.reduce((s, x) => s + Math.max(0, x.hp), 0);
      const hpMax = allies.reduce((s, x) => s + x.maxHp, 0);
      return { win: true, rounds: round, hpPct: hpLeft / hpMax };
    }
    if (allies.every((x) => !x.alive)) return { win: false, rounds: round, hpPct: 0 };
  }
  return { win: false, rounds: round, hpPct: 0, timeout: true };
}

/* ---------------- 檢查點：預期等級與裝備 ---------------- */

const CHECKPOINTS = [
  {
    id: 'ch01_boss',
    label: '第一章・妖狼王（Lv1 直衝）',
    party: [{ id: 'chuyunche', level: 1, equip: ['iron_sword', 'cloth_robe'] }],
  },
  {
    id: 'ch01_boss',
    label: '第一章・妖狼王（Lv3 有練功）',
    party: [{ id: 'chuyunche', level: 3, equip: ['iron_sword', 'cloth_robe'] }],
  },
  {
    id: 'ch02_reed',
    label: '第二章・蘆葦伏擊',
    party: [
      { id: 'chuyunche', level: 2, equip: ['iron_sword', 'cloth_robe'] },
      { id: 'suwan', level: 3, equip: ['fan', 'robe'] },
    ],
  },
  {
    id: 'ch02_boss',
    label: '第二章・澤主蛟龍',
    party: [
      { id: 'chuyunche', level: 3, equip: ['qingfeng', 'leather_armor'] },
      { id: 'suwan', level: 3, equip: ['fan', 'robe'] },
      { id: 'tieniu', level: 3, equip: ['axe', 'leather_armor'] },
    ],
  },
  {
    id: 'ch03_guardians',
    label: '第三章・劍靈攔路',
    party: [
      { id: 'chuyunche', level: 5, equip: ['qingfeng', 'scale_armor'] },
      { id: 'suwan', level: 5, equip: ['fan', 'scale_armor'] },
      { id: 'xuanzhen', level: 7, equip: ['whisk', 'daoist_robe'] },
    ],
  },
  {
    id: 'ch03_boss',
    label: '第三章・劍冢守護者',
    party: [
      { id: 'chuyunche', level: 6, equip: ['qingfeng', 'scale_armor'] },
      { id: 'suwan', level: 6, equip: ['fan', 'scale_armor'] },
      { id: 'xuanzhen', level: 8, equip: ['whisk', 'daoist_robe'] },
    ],
  },
  {
    id: 'ch04_swarm',
    label: '第四章・蠱蟲湧出',
    party: [
      { id: 'chuyunche', level: 7, equip: ['chixiao', 'scale_armor'] },
      { id: 'tieniu', level: 7, equip: ['axe', 'warrobe'] },
      { id: 'liuruyan', level: 8, equip: ['dagger', 'robe'] },
    ],
  },
  {
    id: 'ch04_spider',
    label: '第四章・毒蛛與蠱師',
    party: [
      { id: 'chuyunche', level: 7, equip: ['chixiao', 'scale_armor'] },
      { id: 'tieniu', level: 8, equip: ['axe', 'warrobe'] },
      { id: 'liuruyan', level: 9, equip: ['dagger', 'robe'] },
    ],
  },
  {
    id: 'ch04_boss',
    label: '第四章・蠱母',
    party: [
      { id: 'chuyunche', level: 8, equip: ['chixiao', 'scale_armor'] },
      { id: 'tieniu', level: 8, equip: ['axe', 'warrobe'] },
      { id: 'liuruyan', level: 9, equip: ['dagger', 'robe'] },
    ],
  },
  {
    id: 'ch05_guards',
    label: '第五章・血池鬼卒',
    party: [
      { id: 'chuyunche', level: 9, equip: ['chixiao', 'warrobe'] },
      { id: 'tieniu', level: 9, equip: ['axe', 'warrobe'] },
      { id: 'suwan', level: 10, equip: ['fan', 'hedgehog_armor'] },
    ],
  },
  {
    id: 'ch05_boss',
    label: '第五章・蒼梧',
    party: [
      { id: 'chuyunche', level: 10, equip: ['chixiao', 'warrobe'] },
      { id: 'tieniu', level: 10, equip: ['axe', 'warrobe'] },
      { id: 'suwan', level: 11, equip: ['fan', 'hedgehog_armor'] },
    ],
  },
  {
    id: 'ch05_final_boss',
    label: '第五章・蒼梧真身',
    party: [
      { id: 'chuyunche', level: 11, equip: ['chixiao', 'hedgehog_armor'] },
      { id: 'tieniu', level: 10, equip: ['axe', 'warrobe'] },
      { id: 'suwan', level: 11, equip: ['fan', 'hedgehog_armor'] },
    ],
  },
];

/* ---------------- 執行 ---------------- */

console.log(`每場模擬 ${RUNS} 次\n`);
const rows = [];

for (const cp of CHECKPOINTS) {
  if (ONLY && !cp.id.includes(ONLY)) continue;
  let wins = 0;
  let rounds = 0;
  let hp = 0;
  let timeouts = 0;
  for (let i = 0; i < RUNS; i++) {
    const r = simulate(cp.id, cp.party);
    if (r.win) {
      wins++;
      rounds += r.rounds;
      hp += r.hpPct;
    }
    if (r.timeout) timeouts++;
  }
  const rate = (wins / RUNS) * 100;
  const avgRounds = wins ? rounds / wins : 0;
  const avgHp = wins ? (hp / wins) * 100 : 0;
  rows.push({
    檢查點: cp.label,
    勝率: `${rate.toFixed(0)}%`,
    平均回合: wins ? avgRounds.toFixed(1) : '-',
    剩餘生命: wins ? `${avgHp.toFixed(0)}%` : '-',
    卡死: timeouts || '',
  });
}

console.table(rows);

console.log('\n判讀：勝率 < 25% 偏難、> 95% 偏簡單；Boss 建議 45~80%，平均回合 8~18。');
