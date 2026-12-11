// 排盤引擎 — ported from app/engine/paipan.py
// Depends on lunar-javascript loaded as a global (Solar).

// ══════════════════════════════════════
// 天干地支基礎資料
// ══════════════════════════════════════
export const STEMS = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
export const BRANCHES = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];

export const STEM_ELEM = {
  '甲':'木','乙':'木','丙':'火','丁':'火','戊':'土',
  '己':'土','庚':'金','辛':'金','壬':'水','癸':'水'
};

export const BRANCH_ELEM = {
  '子':'水','丑':'土','寅':'木','卯':'木','辰':'土',
  '巳':'火','午':'火','未':'土','申':'金','酉':'金','戌':'土','亥':'水'
};

const BRANCH_SEASON = {
  '寅':'春','卯':'春','辰':'春',
  '巳':'夏','午':'夏','未':'夏',
  '申':'秋','酉':'秋','戌':'秋',
  '亥':'冬','子':'冬','丑':'冬'
};

const SHICHEN_TO_HOUR = {
  '子':23, '丑':1, '寅':3, '卯':5, '辰':7, '巳':9,
  '午':11, '未':13, '申':15, '酉':17, '戌':19, '亥':21
};

// ══════════════════════════════════════
// 十神計算
// ══════════════════════════════════════
const ELEM_RELATIONS = {
  '木': {'同我':'木', '我生':'火', '我剋':'土', '剋我':'金', '生我':'水'},
  '火': {'同我':'火', '我生':'土', '我剋':'金', '剋我':'水', '生我':'木'},
  '土': {'同我':'土', '我生':'金', '我剋':'水', '剋我':'木', '生我':'火'},
  '金': {'同我':'金', '我生':'水', '我剋':'木', '剋我':'火', '生我':'土'},
  '水': {'同我':'水', '我生':'木', '我剋':'火', '剋我':'土', '生我':'金'},
};

const STEM_YIN_YANG = {
  '甲':'陽','乙':'陰','丙':'陽','丁':'陰','戊':'陽',
  '己':'陰','庚':'陽','辛':'陰','壬':'陽','癸':'陰'
};

export function get_shishen(day_stem, other_stem) {
  const day_elem = STEM_ELEM[day_stem];
  const other_elem = STEM_ELEM[other_stem];
  const same_yy = STEM_YIN_YANG[day_stem] === STEM_YIN_YANG[other_stem];
  const r = ELEM_RELATIONS[day_elem];

  if (other_elem === r['同我']) return same_yy ? '比肩' : '劫財';
  if (other_elem === r['我生']) return same_yy ? '食神' : '傷官';
  if (other_elem === r['我剋']) return same_yy ? '偏財' : '正財';
  if (other_elem === r['剋我']) return same_yy ? '七殺' : '正官';
  if (other_elem === r['生我']) return same_yy ? '偏印' : '正印';
  return null;
}

// ══════════════════════════════════════
// 身強身弱判斷
// ══════════════════════════════════════
const STRONG_WEAK_TABLE = {
  '甲': {'春':true,  '夏':false, '秋':false, '冬':true},
  '乙': {'春':true,  '夏':false, '秋':false, '冬':true},
  '丙': {'春':true,  '夏':true,  '秋':false, '冬':false},
  '丁': {'春':true,  '夏':true,  '秋':false, '冬':false},
  '戊': {'春':false, '夏':true,  '秋':false, '冬':false},
  '己': {'春':false, '夏':true,  '秋':false, '冬':false},
  '庚': {'春':false, '夏':false, '秋':true,  '冬':false},
  '辛': {'春':false, '夏':false, '秋':true,  '冬':false},
  '壬': {'春':false, '夏':false, '秋':true,  '冬':true},
  '癸': {'春':false, '夏':false, '秋':true,  '冬':true},
};

function get_strong_weak(day_stem, month_branch) {
  const season = BRANCH_SEASON[month_branch];
  if (!season) return null;
  return STRONG_WEAK_TABLE[day_stem][season];
}

// ══════════════════════════════════════
// 庫馬花
// ══════════════════════════════════════
const MA_BRANCHES = new Set(['寅', '申', '巳', '亥']);
const HUA_BRANCHES = new Set(['子', '午', '卯', '酉']);
const KU_BRANCHES  = new Set(['辰', '戌', '丑', '未']);

function get_ku_ma_hua(branches) {
  const count = (set) => branches.reduce((n, b) => n + (set.has(b) ? 1 : 0), 0);
  return { '馬': count(MA_BRANCHES), '花': count(HUA_BRANCHES), '庫': count(KU_BRANCHES) };
}

// ══════════════════════════════════════
// 地支關係
// ══════════════════════════════════════
const LIUHE = new Set(['子-丑','寅-亥','卯-戌','辰-酉','巳-申','午-未']);
const LIUCHONG = new Set(['子-午','丑-未','寅-申','卯-酉','辰-戌','巳-亥']);
const LIUHAI = new Set(['子-未','丑-午','寅-巳','卯-辰','申-亥','酉-戌']);

const SANHEJUS = [
  [new Set(['申','子','辰']), '水局'],
  [new Set(['寅','午','戌']), '火局'],
  [new Set(['巳','酉','丑']), '金局'],
  [new Set(['亥','卯','未']), '木局'],
];

const ZIXING = new Set(['辰','午','酉','亥']);

function pair_key(a, b) {
  const ia = BRANCHES.indexOf(a), ib = BRANCHES.indexOf(b);
  return ia <= ib ? `${a}-${b}` : `${b}-${a}`;
}

function get_branch_relations(branches) {
  const results = [];
  const n = branches.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const b1 = branches[i], b2 = branches[j];
      const key = pair_key(b1, b2);
      if (LIUHE.has(key))   results.push({type:'六合',   branches:[b1,b2]});
      if (LIUCHONG.has(key))results.push({type:'六衝',   branches:[b1,b2]});
      if (LIUHAI.has(key))  results.push({type:'六害',   branches:[b1,b2]});
    }
  }

  const bset = new Set(branches);
  for (const [ju, name] of SANHEJUS) {
    const matched = [...ju].filter(b => bset.has(b));
    if (matched.length === 3) results.push({type:'三合', ju:name, branches:matched});
    else if (matched.length === 2) results.push({type:'半合', ju:name, branches:matched});
  }

  const seen = new Set();
  for (const b of branches) {
    if (ZIXING.has(b) && branches.filter(x => x === b).length >= 2 && !seen.has(b)) {
      seen.add(b);
      results.push({type:'自刑', branches:[b, b]});
    }
  }
  return results;
}

// ══════════════════════════════════════
// 五行
// ══════════════════════════════════════
function get_wuxing(stems, branches) {
  const count = {'木':0,'火':0,'土':0,'金':0,'水':0};
  for (const s of stems) if (s) count[STEM_ELEM[s]]++;
  for (const b of branches) if (b) count[BRANCH_ELEM[b]]++;
  const total = Object.values(count).reduce((a,b)=>a+b, 0);
  const percent = {};
  for (const [k,v] of Object.entries(count)) percent[k] = total ? Math.round(v/total*100) : 0;
  return { count, percent };
}

// ══════════════════════════════════════
// 特殊組合
// ══════════════════════════════════════
import { SPECIAL_COMBO_FRIENDLY } from '../knowledge/base.js';

export function get_special_combos(shishen_list) {
  const combos = [];
  const s = new Set(shishen_list);
  if (s.has('傷官') && s.has('正官'))
    combos.push({name:'傷官見官', warning:'行事要低調，不要做出頭鳥，升遷機會不一定是好事，小心無妄之災'});
  if (s.has('比肩') && s.has('偏財'))
    combos.push({name:'比肩奪偏財', warning:'注意大筆錢財流失、父親或家中男性長輩的健康，男性要小心感情上被算計'});
  if (s.has('劫財') && s.has('正財'))
    combos.push({name:'劫財奪正財', warning:'工作上要低調行事，客戶資源容易被搶，男女都要注意感情不順與身體健康'});
  if (s.has('偏印') && s.has('食神'))
    combos.push({name:'梟印奪食', warning:'小心小人出動、意外血光，人生容易大起大落，凡事三思而後行'});
  for (const c of combos) c.friendly_name = SPECIAL_COMBO_FRIENDLY[c.name] || c.name;
  return combos;
}

// ══════════════════════════════════════
// 四柱計算（透過 lunar-javascript）
// ══════════════════════════════════════
function lunar_eightchar(year, month, day, hour) {
  const Solar = window.Solar || globalThis.Solar;
  if (!Solar) throw new Error('lunar-javascript not loaded');
  // 子時 (hour=23) 現代派：早子時歸隔日，與 cnlunar 行為一致 → 推到隔日 00:00
  let d = new Date(year, month - 1, day, hour, 0, 0);
  if (hour === 23) d = new Date(year, month - 1, day + 1, 0, 0, 0);
  const solar = Solar.fromYmdHms(
    d.getFullYear(), d.getMonth() + 1, d.getDate(),
    d.getHours(), 0, 0,
  );
  const ec = solar.getLunar().getEightChar();
  return {
    year: ec.getYear(),
    month: ec.getMonth(),
    day: ec.getDay(),
    time: ec.getTime(),
  };
}

// ══════════════════════════════════════
// 主要排盤函式
// ══════════════════════════════════════
export function paipan(year, month, day, shichen, gender, name = '') {
  const hour = SHICHEN_TO_HOUR[shichen] ?? 11;
  const ec = lunar_eightchar(year, month, day, hour);

  const year_stem = ec.year[0], year_branch = ec.year[1];
  const month_stem = ec.month[0], month_branch = ec.month[1];
  const day_stem = ec.day[0], day_branch = ec.day[1];
  const hour_stem = ec.time[0], hour_branch = ec.time[1];

  const stems = [year_stem, month_stem, day_stem, hour_stem];
  const branches = [year_branch, month_branch, day_branch, hour_branch];

  const year_ss = get_shishen(day_stem, year_stem);
  const month_ss = get_shishen(day_stem, month_stem);
  const hour_ss = get_shishen(day_stem, hour_stem);
  const is_strong = get_strong_weak(day_stem, month_branch);

  const kmh = get_ku_ma_hua(branches);
  const wuxing = get_wuxing(stems, branches);
  const branch_relations = get_branch_relations(branches);

  const all_ss = [year_ss, month_ss, hour_ss].filter(s => s);
  const special_combos = get_special_combos(all_ss);

  const pillar = (s, b, gz) => ({
    '天干': s, '地支': b, '干支': gz,
    '五行干': STEM_ELEM[s], '五行支': BRANCH_ELEM[b],
  });

  return {
    name, gender,
    birthday: `${year}/${String(month).padStart(2,'0')}/${String(day).padStart(2,'0')}`,
    shichen,
    '四柱': {
      '年柱': pillar(year_stem, year_branch, ec.year),
      '月柱': pillar(month_stem, month_branch, ec.month),
      '日柱': pillar(day_stem, day_branch, ec.day),
      '時柱': pillar(hour_stem, hour_branch, ec.time),
    },
    '日主': day_stem,
    '十神': { '年柱': year_ss, '月柱': month_ss, '時柱': hour_ss },
    '身強身弱': is_strong ? '身強' : '身弱',
    '庫馬花': kmh,
    '五行': wuxing,
    '地支關係': branch_relations,
    '特殊組合': special_combos,
  };
}

export function paipan_simple(year, month, day) {
  const Solar = window.Solar || globalThis.Solar;
  if (!Solar) throw new Error('lunar-javascript not loaded');
  const solar = Solar.fromYmdHms(year, month, day, 12, 0, 0);
  const day_gz = solar.getLunar().getEightChar().getDay();
  const day_stem = day_gz[0];
  return { day_stem, day_elem: STEM_ELEM[day_stem], day_gz };
}

// ══════════════════════════════════════
// 流年 / 流月 / 流日 helpers
// ══════════════════════════════════════
const GOOD_LUCK_FOR_STRONG = new Set(['食神','傷官','偏財','正財','七殺','正官']);
const GOOD_LUCK_FOR_WEAK   = new Set(['正印','偏印','比肩','劫財']);

export function get_year_ganzhi(target_year) {
  // use 6/15 noon to avoid 立春 edge
  return lunar_eightchar(target_year, 6, 15, 12).year;
}

function build_time_card(gz, day_stem, base_ss, is_strong, extra) {
  const stem = gz[0], branch = gz[1];
  const ss = get_shishen(day_stem, stem);
  const base_combos = get_special_combos(base_ss);
  const base_names = new Set(base_combos.map(c => c.name));
  const all_combos = get_special_combos([...base_ss, ss]);
  const new_combos = all_combos.filter(c => !base_names.has(c.name));
  const good_set = is_strong ? GOOD_LUCK_FOR_STRONG : GOOD_LUCK_FOR_WEAK;
  return { gz, stem, branch, shishen: ss, new_combos, is_good_luck: good_set.has(ss), ...extra };
}

export function get_liunian(target_year, day_stem, base_ss, is_strong) {
  const gz = get_year_ganzhi(target_year);
  return build_time_card(gz, day_stem, base_ss, is_strong, { year: target_year });
}

export function get_liuyue(year, month, day_stem, base_ss, is_strong) {
  const gz = lunar_eightchar(year, month, 15, 12).month;
  return build_time_card(gz, day_stem, base_ss, is_strong, { year, month });
}

export function get_liuri(year, month, day, day_stem, base_ss, is_strong) {
  const gz = lunar_eightchar(year, month, day, 12).day;
  return build_time_card(gz, day_stem, base_ss, is_strong, { year, month, day });
}
