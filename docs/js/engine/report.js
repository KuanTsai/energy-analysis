// 報告生成器 — ported from app/engine/report.py
import {
  paipan, paipan_simple, get_shishen, STEM_ELEM, BRANCHES,
  get_liunian, get_liuyue, get_liuri,
} from './paipan.js';
import {
  DAYMASTER_DESC, MONTH_BRANCH_DESC,
  KU_DESC, MA_DESC, HUA_DESC,
  SHISHEN_DESC, LIUNIAN_DESC, LIUNIAN_DIM_SCORE,
  LOVE_LABEL_FOR_ME, LOVE_LABEL_FOR_HIM,
  FRIEND_LABEL_FOR_ME, FAMILY_LABEL_FOR_ME,
  LIUHE_DESC, LIUCHONG_DESC, LIUHAI_DESC,
  SANHE_JU_DESC, ZIXING_DESC,
  PILLAR_COMBOS, calc_star_rating,
  SHISHEN_FRIENDLY, BRANCH_RELATION_FRIENDLY,
  STRONG_WEAK_FRIENDLY,
} from '../knowledge/base.js';

const PILLAR_ORDER = ['年支','月支','日支','時支'];

const PILLAR_PAIR_CONTEXT = {
  '年支|月支': { dims:['家庭'], story:'你的長輩與你自身' },
  '年支|日支': { dims:['家庭','感情'], story:'你的長輩與你的另一半' },
  '年支|時支': { dims:['家庭','人際'], story:'你的長輩與你的友人' },
  '月支|日支': { dims:['感情'], story:'你自身與你的另一半' },
  '月支|時支': { dims:['人際'], story:'你自身與你的友人' },
  '日支|時支': { dims:['感情','人際'], story:'你的另一半與你的友人' },
};

export function generate_report(year, month, day, shichen, gender, name = '') {
  const data = paipan(year, month, day, shichen, gender, name);
  const today = new Date();
  const todayY = today.getFullYear();
  const todayM = today.getMonth() + 1;
  const todayD = today.getDate();

  const life_scores = _life_scores(data);
  return {
    basic: _basic_info(data),
    life_scores,
    summary: _summary(data),
    personality: _personality(data),
    elements: _elements(data),
    ku_ma_hua: _ku_ma_hua(data),
    shishen: _shishen(data),
    branch_relations: _branch_relations(data),
    special_combos: data['特殊組合'],
    health: _health(data),
    liunian: {
      current: _liunian(data, todayY, life_scores),
      preview: _liunian_preview(data, todayY, 5, life_scores),
    },
    liuyue: _liuyue_card(data, todayY, todayM, life_scores),
    liuri: _liuri_card(data, todayY, todayM, todayD, life_scores),
  };
}

// ══════════════════════════════════════
// 流年 / 流月 / 流日
// ══════════════════════════════════════
function _fortune_card(ln, base_life_scores, scale) {
  const ss = ln.shishen;
  const desc = LIUNIAN_DESC[ss] || {};
  const rating = calc_star_rating(
    ss,
    ln._is_strong,
    ln.new_combos.map(c => c.name),
    ln.is_good_luck,
  );
  const dim_scores = _fortune_dim_scores(ss, ln.is_good_luck, base_life_scores, scale);
  return {
    gz: ln.gz,
    shishen: ss,
    friendly_label: SHISHEN_FRIENDLY[ss] || '',
    stars: rating.stars,
    score: rating.score,
    star_desc: rating.desc,
    overall: desc.overall || '',
    love:    desc.love    || '',
    career:  desc.career  || '',
    health:  desc.health  || '',
    money:   desc.money   || '',
    family:  desc.family  || '',
    dim_scores,
    new_combos: ln.new_combos.map(c => ({ friendly_name: c.friendly_name || '', warning: c.warning || '' })),
  };
}

function _base_shishen(data) {
  return ['年柱','月柱','時柱'].map(p => data['十神'][p]).filter(s => s);
}

function _liunian(data, target_year, life_scores) {
  const day_stem = data['日主'];
  const is_strong = data['身強身弱'] === '身強';
  const base_ss = _base_shishen(data);
  const ln = get_liunian(target_year, day_stem, base_ss, is_strong);
  ln._is_strong = is_strong;
  const card = _fortune_card(ln, life_scores, 1.0);
  return { year: target_year, ...card };
}

function _liunian_preview(data, start_year, count, life_scores) {
  const arr = [];
  for (let y = start_year; y < start_year + count; y++) arr.push(_liunian(data, y, life_scores));
  return arr;
}

function _liuyue_card(data, year, month, life_scores) {
  const day_stem = data['日主'];
  const is_strong = data['身強身弱'] === '身強';
  const base_ss = _base_shishen(data);
  const ln = get_liuyue(year, month, day_stem, base_ss, is_strong);
  ln._is_strong = is_strong;
  const card = _fortune_card(ln, life_scores, 0.5);
  return { year, month, ...card };
}

function _liuri_card(data, year, month, day, life_scores) {
  const day_stem = data['日主'];
  const is_strong = data['身強身弱'] === '身強';
  const base_ss = _base_shishen(data);
  const ln = get_liuri(year, month, day, day_stem, base_ss, is_strong);
  ln._is_strong = is_strong;
  const card = _fortune_card(ln, life_scores, 0.25);
  return { year, month, day, ...card };
}

function _fortune_dim_scores(ss, is_good_luck, life_scores, scale = 1.0) {
  const deltas = LIUNIAN_DIM_SCORE[ss] || {};
  const bonus = is_good_luck ? 5 * scale : 0;
  const dims = ['感情','事業','金錢','健康','人際','家庭'];
  const out = {};
  for (const d of dims) {
    const base = life_scores[d] ?? 50;
    const delta = (deltas[d] ?? 0) * scale;
    out[d] = Math.max(15, Math.min(95, Math.round(base + delta + bonus)));
  }
  return out;
}

// ══════════════════════════════════════
// 先天六面向分數
// ══════════════════════════════════════
function _life_scores(data) {
  const is_strong = data['身強身弱'] === '身強';
  const kmh = data['庫馬花'];
  const shishen = data['十神'];
  const branch_rels = data['地支關係'];
  const special_combos = data['特殊組合'].map(c => c.name);
  const elements_pct = data['五行'].percent;
  const pillars = data['四柱'];

  const year_ss = shishen['年柱'] || '';
  const month_ss = shishen['月柱'] || '';
  const hour_ss = shishen['時柱'] || '';
  const all_ss = [year_ss, month_ss, hour_ss].filter(s => s);

  const ma = kmh['馬'], hua = kmh['花'], ku = kmh['庫'];

  const rel_types = branch_rels.map(r => r.type);
  const has = t => rel_types.includes(t);
  const has_liuhe = has('六合'), has_liuchong = has('六衝'),
        has_liuhai = has('六害'), has_sanhe = has('三合'),
        has_zixing = has('自刑');

  const cai_ku_chong = branch_rels.some(r => {
    if (r.type !== '六衝' || !r.branches) return false;
    const s = new Set(r.branches);
    return (s.has('辰') && s.has('戌')) || (s.has('丑') && s.has('未'));
  });

  const MA_BONUS  = [0, 15, 22, 15,  8];
  const HUA_BONUS = [0, 18, 28, 22, 12];
  const KU_BONUS  = [0, 22, 32, 18,  8];

  const clamp = v => Math.max(25, Math.min(92, Math.round(v)));

  // 感情
  let ganqing = 50;
  ganqing += HUA_BONUS[hua];
  if (['正財','正官','食神'].includes(month_ss)) ganqing += 15;
  else if (['偏財'].includes(month_ss)) ganqing += 8;
  else if (['七殺','傷官'].includes(month_ss)) ganqing -= 8;
  else if (['劫財'].includes(month_ss)) ganqing -= 5;
  if (has_liuhe) ganqing += 8;
  if (has_liuchong) ganqing -= 6;
  if (has_liuhai) ganqing -= 6;
  if (special_combos.includes('劫財奪正財')) ganqing -= 10;

  // 事業
  let shiye = 52;
  shiye += MA_BONUS[ma];
  if (['正官','七殺'].includes(month_ss)) shiye += 16;
  else if (['偏財','食神'].includes(month_ss)) shiye += 12;
  else if (['正財'].includes(month_ss)) shiye += 8;
  else if (['傷官'].includes(month_ss)) shiye += 5;
  else if (['劫財'].includes(month_ss)) shiye -= 5;
  if (is_strong) shiye += 8;
  if (['正官','食神','偏財'].includes(hour_ss)) shiye += 8;
  else if (['七殺'].includes(hour_ss)) shiye += 5;
  if (special_combos.includes('傷官見官')) shiye -= 12;

  // 金錢
  let jinqian = 48;
  jinqian += KU_BONUS[ku];
  if (all_ss.includes('正財')) jinqian += 12;
  if (all_ss.includes('偏財')) jinqian += 8;
  if (cai_ku_chong) jinqian -= 14;
  if (special_combos.includes('比肩奪偏財')) jinqian -= 8;
  if (special_combos.includes('劫財奪正財')) jinqian -= 8;

  // 健康
  let jiankang = 68;
  if (!is_strong) jiankang -= 10;
  const max_elem_pct = Math.max(...Object.values(elements_pct), 0);
  if (max_elem_pct >= 50) jiankang -= 12;
  else if (max_elem_pct >= 38) jiankang -= 6;
  if (Object.values(elements_pct).filter(v => v === 0).length >= 2) jiankang -= 6;
  if (special_combos.includes('梟印奪食')) jiankang -= 10;
  if (has_zixing) jiankang -= 8;

  // 人際
  let renji = 50;
  renji += HUA_BONUS[hua];
  if (['比肩','劫財'].includes(month_ss)) renji += 12;
  else if (['食神','傷官'].includes(month_ss)) renji += 8;
  else if (['七殺'].includes(month_ss)) renji -= 8;
  if (has_sanhe) renji += 6;
  if (has_liuhe) renji += 5;
  if (has_liuhai) renji -= 8;
  if (has_zixing) renji -= 8;

  // 家庭
  let jiating = 58;
  if (['正印','偏印','食神','正官'].includes(year_ss)) jiating += 15;
  else if (['比肩','劫財'].includes(year_ss)) jiating += 6;
  else if (['七殺','傷官'].includes(year_ss)) jiating -= 10;
  if (is_strong) jiating += 5;
  if (has_zixing) jiating -= 10;
  const year_branch = pillars['年柱']['地支'];
  for (const r of branch_rels) {
    if (r.branches && r.branches.includes(year_branch)) {
      if (r.type === '六衝') jiating -= 8;
      else if (r.type === '六合') jiating += 6;
    }
  }

  return {
    '感情': clamp(ganqing),
    '事業': clamp(shiye),
    '金錢': clamp(jinqian),
    '健康': clamp(jiankang),
    '人際': clamp(renji),
    '家庭': clamp(jiating),
  };
}

// ══════════════════════════════════════
// 基本資訊 / 綜合總覽
// ══════════════════════════════════════
function _basic_info(data) {
  const dm = data['日主'];
  const dm_symbol = DAYMASTER_DESC[dm]?.symbol || '';
  const sw = data['身強身弱'];
  return {
    name: data.name, gender: data.gender,
    birthday: data.birthday, shichen: data.shichen,
    day_stem: dm, strong_weak: sw,
    day_stem_label: dm_symbol ? `${dm_symbol}系 · 核心能量` : '核心能量',
    strong_weak_label: STRONG_WEAK_FRIENDLY[sw] || sw,
    pillars: data['四柱'],
  };
}

function _summary(data) {
  const dm = data['日主'];
  const dm_info = DAYMASTER_DESC[dm] || {};
  const mb = data['四柱']['月柱']['地支'];
  const mb_info = MONTH_BRANCH_DESC[mb] || {};
  const sw = data['身強身弱'];
  const sw_label = STRONG_WEAK_FRIENDLY[sw] || sw;
  const kmh = data['庫馬花'];
  return (
    `你的核心能量像「${dm_info.symbol || ''}」，${dm_info.desc || ''} ` +
    `內在個性則像「${mb_info.symbol || ''}」，${mb_info.desc || ''} ` +
    `在行動力上，你的頻率有 ${kmh['馬']} 段波動，${MA_DESC[kmh['馬']] || ''}；` +
    `人際緣分上，有 ${kmh['花']} 段共鳴，${HUA_DESC[kmh['花']] || ''}；` +
    `理財能力上，有 ${kmh['庫']} 段沉澱，${KU_DESC[kmh['庫']] || ''}。` +
    `整體能量狀態為「${sw_label}」。`
  );
}

function _personality(data) {
  const dm = data['日主'];
  const mb = data['四柱']['月柱']['地支'];
  const dm_info = DAYMASTER_DESC[dm] || {};
  const mb_info = MONTH_BRANCH_DESC[mb] || {};
  const sw = data['身強身弱'];
  return {
    outer: {
      title: `${dm_info.symbol || ''}型人格（外在）`,
      traits: dm_info.traits || '',
      strength: dm_info.strength || '',
      challenge: dm_info.challenge || '',
      advice: dm_info.advice || '',
      desc: dm_info.desc || '',
    },
    inner: {
      title: `${mb_info.symbol || ''}型人格（內在）`,
      traits: mb_info.traits || '',
      strength: mb_info.strength || '',
      challenge: mb_info.challenge || '',
      desc: mb_info.desc || '',
    },
    strong_weak: sw,
    strong_weak_label: STRONG_WEAK_FRIENDLY[sw] || sw,
    strong_weak_note: sw === '身強'
      ? '你的能量場較強勢，做事自帶氣場，但要注意不要讓貴人溜走'
      : '你的能量場較柔韌，更容易得到貴人幫助，善用這個優勢',
  };
}

function _elements(data) {
  const wuxing = data['五行'];
  const count = wuxing.count, pct = wuxing.percent;
  const strongest = Object.entries(count).reduce((a,b) => b[1] > a[1] ? b : a)[0];
  const weakest = Object.entries(count).reduce((a,b) => b[1] < a[1] ? b : a)[0];
  const total = Object.values(count).reduce((a,b)=>a+b,0);
  const notes = [];
  for (const [elem, cnt] of Object.entries(count)) {
    const p = total ? cnt/total*100 : 0;
    if (p >= 35) notes.push(`${elem}行偏強（${pct[elem]}%），能量過旺需要平衡`);
    else if (p <= 10) notes.push(`${elem}行偏弱（${pct[elem]}%），這個面向的能量需要補強`);
  }
  return { count, percent: pct, strongest, weakest, notes };
}

function _ku_ma_hua(data) {
  const kmh = data['庫馬花'];
  return {
    '馬': { count: kmh['馬'], desc: MA_DESC[kmh['馬']] || '' },
    '花': { count: kmh['花'], desc: HUA_DESC[kmh['花']] || '' },
    '庫': { count: kmh['庫'], desc: KU_DESC[kmh['庫']] || '' },
  };
}

function _shishen(data) {
  const ss = data['十神'];
  const sw = data['身強身弱'];
  const is_strong = sw === '身強';
  const pillar_names = {
    '年柱': '原生家庭時期（1-16歲）',
    '月柱': '求學成長時期（17-32歲）',
    '時柱': '創業老年時期（49歲後）',
  };
  const result = {};
  for (const [pillar, shishen] of Object.entries(ss)) {
    if (!shishen) continue;
    const desc = SHISHEN_DESC[shishen] || {};
    result[pillar] = {
      shishen,
      friendly_label: SHISHEN_FRIENDLY[shishen] || '',
      period: pillar_names[pillar] || '',
      core: desc.core || '',
      money: desc.money || '',
      love: desc.love || '',
      career: desc.career || '',
      health: desc.health || '',
      interpersonal: desc.interpersonal || '',
      advice: desc.advice || '',
    };
    let cross_note = '';
    if (shishen === '正財') cross_note = is_strong ? '能量強勢的你很會賺錢，進帳穩定' : '注意賺了錢卻花不到，要提早規劃';
    else if (shishen === '正印') cross_note = is_strong ? '能量強勢的你容易把貴人推開，要學會接受幫助' : '能量柔韌的你貴人運很好，想做什麼都有人幫';
    else if (shishen === '偏印') cross_note = is_strong ? '能量強勢的你一定會有小人，要多留意' : '能量柔韌的你小人跟貴人各半，要懂得分辨';
    else if (shishen === '七殺') cross_note = is_strong ? '' : '能量柔韌又遇到規範挑戰，容易犯小人，要特別注意';
    else if (shishen === '正官') cross_note = is_strong ? '能量強勢的你能撐起規範場合的氣場，事業運強' : '能量柔韌的你較難撐起正式場合的氣場，身體也要注意';
    if (cross_note) result[pillar].cross_note = cross_note;
  }
  return result;
}

function _branch_relations(data) {
  const relations = data['地支關係'];
  const pillars = data['四柱'];
  const branch_to_pillar = {
    [pillars['年柱']['地支']]: '年支',
    [pillars['月柱']['地支']]: '月支',
    [pillars['日柱']['地支']]: '日支',
    [pillars['時柱']['地支']]: '時支',
  };
  const results = [];
  for (const rel of relations) {
    const rel_type = rel.type;
    const branches = rel.branches;
    if (rel_type === '自刑') {
      results.push({
        type: '自刑',
        friendly_type: BRANCH_RELATION_FRIENDLY['自刑'] || '內耗警訊',
        dims: ['健康','人際'], story: '',
        desc: ZIXING_DESC, summary: ZIXING_DESC,
      });
      continue;
    }
    const b1 = branches[0], b2 = branches[1];
    const p1 = branch_to_pillar[b1] || '', p2 = branch_to_pillar[b2] || '';
    const sorted_p = [p1, p2].sort((a,b) =>
      (PILLAR_ORDER.indexOf(a) === -1 ? 99 : PILLAR_ORDER.indexOf(a)) -
      (PILLAR_ORDER.indexOf(b) === -1 ? 99 : PILLAR_ORDER.indexOf(b)));
    const combo_key = sorted_p.join('|');
    const people = PILLAR_COMBOS[combo_key] || ['',''];
    const ia = BRANCHES.indexOf(b1), ib = BRANCHES.indexOf(b2);
    const pair = ia <= ib ? `${b1}-${b2}` : `${b2}-${b1}`;

    let rel_desc = '';
    if (rel_type === '六合') rel_desc = LIUHE_DESC[pair] || '';
    else if (rel_type === '六衝') rel_desc = LIUCHONG_DESC[pair] || '';
    else if (rel_type === '六害') rel_desc = LIUHAI_DESC[pair] || '';
    else if (rel_type === '三合' || rel_type === '半合') {
      rel_desc = SANHE_JU_DESC[rel.ju || '']?.[rel_type] || '';
    }

    const ctx = PILLAR_PAIR_CONTEXT[combo_key] || {};
    const dims = ctx.dims || [], story = ctx.story || '';
    const q = { '六合':'天生有緣，','六衝':'能量對沖，','六害':'能量消耗，','三合':'頻率共鳴，','半合':'半途共鳴，' }[rel_type] || '';
    const summary = story ? `${story}：${q}${rel_desc}` : rel_desc;

    results.push({
      type: rel_type,
      friendly_type: BRANCH_RELATION_FRIENDLY[rel_type] || rel_type,
      branches, pillars: [p1, p2],
      people, dims, story, desc: rel_desc, summary,
    });
  }
  return results;
}

function _health(data) {
  const dm = data['日主'];
  const mb = data['四柱']['月柱']['地支'];
  const sw = data['身強身弱'];
  const dm_info = DAYMASTER_DESC[dm] || {};
  const mb_info = MONTH_BRANCH_DESC[mb] || {};
  return {
    congenital_organ: dm_info.organ || '',
    congenital_body: dm_info.body || '',
    acquired_organ: mb_info.organ || '',
    strong_weak: sw,
    strong_weak_label: STRONG_WEAK_FRIENDLY[sw] || sw,
    desc: (
      `先天需要注意「${dm_info.organ || ''}」與「${dm_info.body || ''}」部位，` +
      `後天需要留意「${mb_info.organ || ''}」的保養。` +
      (sw === '身強'
        ? '能量強勢的你體力較好，但不代表可以過度消耗。'
        : '能量柔韌的你體力較弱，更需要注意作息與保養。')
    ),
  };
}

// ══════════════════════════════════════
// 人物關係
// ══════════════════════════════════════
export function get_relationship_label(my_day_stem, other_day_stem, scene = 'love') {
  const ss_for_me = get_shishen(my_day_stem, other_day_stem);
  const ss_for_him = get_shishen(other_day_stem, my_day_stem);

  let label_for_me = {}, label_for_him = {};
  if (scene === 'love') {
    label_for_me = LOVE_LABEL_FOR_ME[ss_for_me] || {};
    label_for_him = LOVE_LABEL_FOR_HIM[ss_for_him] || {};
  } else if (scene === 'friend') {
    label_for_me = FRIEND_LABEL_FOR_ME[ss_for_me] || {};
    label_for_him = FRIEND_LABEL_FOR_ME[ss_for_him] || {};
  } else if (scene === 'family') {
    label_for_me = FAMILY_LABEL_FOR_ME[ss_for_me] || {};
    label_for_him = FAMILY_LABEL_FOR_ME[ss_for_him] || {};
  }

  return {
    my_day_stem, other_day_stem,
    he_to_me: {
      shishen: ss_for_me,
      label: label_for_me.label || '',
      core: label_for_me.core || '',
      desc: label_for_me.desc || '',
    },
    me_to_him: {
      shishen: ss_for_him,
      label: label_for_him.label || '',
      core: label_for_him.core || '',
      desc: label_for_him.desc || '',
    },
  };
}

export { paipan_simple };
