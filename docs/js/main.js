// ══════════════════════════════════════
// 本機引擎 (取代 Flask API)
// ══════════════════════════════════════
import { generate_report, get_relationship_label } from './engine/report.js';
import { paipan_simple } from './engine/paipan.js';

// 模擬 fetch('/api/...') 介面 → 純前端呼叫
async function callLocal(path, body) {
  try {
    if (path === '/api/report') {
      const r = generate_report(
        parseInt(body.year), parseInt(body.month), parseInt(body.day),
        body.shichen, body.gender, body.name || '',
      );
      return { success: true, data: r };
    }
    if (path === '/api/daymaster') {
      return { success: true, data: paipan_simple(
        parseInt(body.year), parseInt(body.month), parseInt(body.day),
      ) };
    }
    if (path === '/api/relationship') {
      return { success: true, data: get_relationship_label(
        body.my_day_stem, body.other_day_stem, body.scene,
      ) };
    }
    return { success: false, error: 'unknown path ' + path };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// ══════════════════════════════════════
// 狀態
// ══════════════════════════════════════
let STATE = {
  gender: '男',
  reportData: null,
  myDayStem: null,
  scene: 'love',
};

function dbg(text) {
  return `<span class="dbg">[${text}]</span>`;
}

// ══════════════════════════════════════
// 頁面導航
// ══════════════════════════════════════
let currentPage = 'page-splash';

function goTo(id) {
  document.getElementById(currentPage).classList.remove('active');
  document.getElementById(id).classList.add('active');
  currentPage = id;
}

function goBack(id) {
  document.getElementById(currentPage).classList.remove('active');
  document.getElementById(id).classList.add('active');
  currentPage = id;
}

function switchTab(id, el) {
  document.getElementById(currentPage).classList.remove('active');
  document.getElementById(id).classList.add('active');
  currentPage = id;
  // 更新所有頁面的 bottom-nav active 狀態
  document.querySelectorAll('.bottom-nav').forEach(nav => {
    nav.querySelectorAll('.nav-item').forEach(n => {
      const target = n.getAttribute('onclick')?.match(/switchTab\('([^']+)'/)?.[1];
      n.classList.toggle('active', target === id);
    });
  });
}

// ══════════════════════════════════════
// 表單初始化
// ══════════════════════════════════════
function initForm() {
  const y = document.getElementById('inp-year');
  for (let i = 2010; i >= 1940; i--) {
    const o = new Option(i + ' 年', i);
    if (i === 1990) o.selected = true;
    y.appendChild(o);
  }
  const mo = document.getElementById('inp-month');
  for (let i = 1; i <= 12; i++) {
    const o = new Option(i + ' 月', i);
    if (i === 5) o.selected = true;
    mo.appendChild(o);
  }
  const da = document.getElementById('inp-day');
  for (let i = 1; i <= 31; i++) {
    const o = new Option(i + ' 日', i);
    if (i === 15) o.selected = true;
    da.appendChild(o);
  }
  restoreSavedInput();
}

function setGender(g) {
  STATE.gender = g;
  document.getElementById('gb-m').classList.toggle('active', g === '男');
  document.getElementById('gb-f').classList.toggle('active', g === '女');
}

// ══════════════════════════════════════
// 記住生辰（localStorage）
// ══════════════════════════════════════
const LS_KEY = 'energy_input';

function saveInput(obj) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(obj)); } catch {}
}

function restoreSavedInput() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (s.name)    document.getElementById('inp-name').value = s.name;
    if (s.year)    document.getElementById('inp-year').value = s.year;
    if (s.month)   document.getElementById('inp-month').value = s.month;
    if (s.day)     document.getElementById('inp-day').value = s.day;
    if (s.shichen) document.getElementById('inp-hour').value = s.shichen;
    if (s.gender)  setGender(s.gender);
  } catch {}
}

// ══════════════════════════════════════
// 分析
// ══════════════════════════════════════
async function doAnalyze() {
  const name = document.getElementById('inp-name').value.trim();
  const year = parseInt(document.getElementById('inp-year').value);
  const month = parseInt(document.getElementById('inp-month').value);
  const day = parseInt(document.getElementById('inp-day').value);
  const shichen = document.getElementById('inp-hour').value;

  saveInput({ name, year, month, day, shichen, gender: STATE.gender });

  goTo('page-loading');

  try {
    const json = await callLocal('/api/report', { year, month, day, shichen, gender: STATE.gender, name });
    if (!json.success) throw new Error(json.error);

    STATE.reportData = json.data;
    STATE.myDayStem = json.data.basic.day_stem;
    renderReport(json.data);
    goTo('page-report');
  } catch (e) {
    alert('解析失敗：' + e.message);
    goBack('page-input');
  }
}

// ══════════════════════════════════════
// 五行顏色（多巴胺粉彩系）
// ══════════════════════════════════════
const ELEM_COLOR = {
  '木': '#7ddbb0',  // 薄荷
  '火': '#ff9578',  // 粉橘
  '土': '#ffcd70',  // 暖黃
  '金': '#ffe7a0',  // 奶油
  '水': '#8acaff',  // 粉藍
};

// ══════════════════════════════════════
// 人生面向雷達圖（6 軸）
// ══════════════════════════════════════
const LIFE_DIM_COLOR = {
  '感情': '#ff7fb0',  // 粉紅
  '事業': '#6cc1ff',  // 粉藍
  '金錢': '#ffcd56',  // 粉黃
  '健康': '#79dfa9',  // 薄荷
  '人際': '#c4adf8',  // 粉紫
  '家庭': '#ffa682',  // 粉橘
};

function renderRadar(lifeScores) {
  const dims = ['感情', '事業', '金錢', '健康', '人際', '家庭'];
  const W = 250, H = 240;
  const cx = 125, cy = 120, r = 80;
  // 從頂點順時針，每 60°
  const angles = dims.map((_, i) => (i * 60 - 90) * Math.PI / 180);

  const pt = (a, radius) => [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
  const poly = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');

  // 背景網格
  const grids = [0.33, 0.66, 1.0].map((level, li) => {
    const pts = angles.map(a => pt(a, r * level));
    const opacity = [0.18, 0.28, 0.45][li];
    return `<polygon points="${poly(pts)}" fill="none" stroke="rgba(255,158,199,${opacity})" stroke-width="1.2"/>`;
  }).join('');

  // 軸線
  const axes = angles.map(a => {
    const [x2, y2] = pt(a, r);
    return `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="rgba(196,173,248,0.3)" stroke-width="1"/>`;
  }).join('');

  // 資料多邊形（粉紅→粉藍漸層）
  const vals = dims.map(d => Math.max((lifeScores[d] || 50) / 100, 0.06));
  const dataPts = angles.map((a, i) => pt(a, r * vals[i]));
  const dataArea = `
    <defs>
      <linearGradient id="radar-grad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ff7fb0" stop-opacity="0.4"/>
        <stop offset="50%" stop-color="#ffcd56" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#6cc1ff" stop-opacity="0.4"/>
      </linearGradient>
    </defs>
    <polygon points="${poly(dataPts)}"
      fill="url(#radar-grad)" stroke="#ff7fb0"
      stroke-width="2" stroke-linejoin="round"/>`;

  // 節點（各面向顏色）
  const dots = dataPts.map((p, i) =>
    `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="${LIFE_DIM_COLOR[dims[i]]}"/>`
  ).join('');

  // 評級文字
  const rating = v => v >= 80 ? '優' : v >= 62 ? '良' : v >= 45 ? '中' : '↑';

  // 標籤：面向名 + 評級
  const labelR = r + 22;
  const labels = dims.map((d, i) => {
    const [lx, ly] = pt(angles[i], labelR);
    const score = lifeScores[d] || 50;
    const color = LIFE_DIM_COLOR[d];
    return `
      <text x="${lx.toFixed(1)}" y="${(ly - 5).toFixed(1)}" text-anchor="middle"
        font-family="Noto Serif TC,serif" font-size="13" fill="${color}">${d}</text>
      <text x="${lx.toFixed(1)}" y="${(ly + 9).toFixed(1)}" text-anchor="middle"
        font-family="DM Mono,monospace" font-size="9" fill="${color}" opacity="0.7">${rating(score)}</text>
    `;
  }).join('');

  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block;margin:0 auto;overflow:visible">
    ${grids}${axes}${dataArea}${dots}${labels}
  </svg>`;
}

// ══════════════════════════════════════
// 六面向 Tab 切換
// ══════════════════════════════════════
function switchDim(dim, btnEl) {
  const color = LIFE_DIM_COLOR[dim];
  document.querySelectorAll('.dim-btn').forEach(b => {
    b.classList.remove('active');
    b.style.borderColor = '';
    b.style.background = '';
    b.style.color = '';
  });
  btnEl.classList.add('active');
  btnEl.style.borderColor = color + '99';
  btnEl.style.background  = color + '18';
  btnEl.style.color = color;

  const titleEl = document.getElementById('dim-detail-title');
  if (titleEl) titleEl.textContent = dim;

  document.getElementById('dim-detail').innerHTML =
    renderDimContent(dim, STATE.reportData);
}

function relBlock(r) {
  const typeColors = {
    '六合': 'var(--jade)', '三合': 'var(--jade)', '半合': 'var(--teal)',
    '六衝': 'var(--coral)', '六害': 'var(--yellow)', '自刑': 'var(--coral)',
  };
  const color = typeColors[r.type] || 'var(--text2)';
  const brStr = Array.isArray(r.branches) ? r.branches.join('–') : '';
  const pillStr = r.pillars ? `${r.pillars[0]}↔${r.pillars[1]}` : '';
  return `
    <div class="relation-block">
      <div class="relation-type" style="color:${color}">${r.friendly_type || ''}${r.story ? ' · ' + r.story : ''} ${dbg(r.type + ' ' + brStr + ' ' + pillStr)}</div>
      <div class="relation-desc">${r.summary || r.desc}</div>
    </div>`;
}

function renderDimContent(dim, data) {
  const { life_scores, shishen, ku_ma_hua, health, branch_relations, special_combos } = data;
  const score = life_scores[dim] || 50;
  const color = LIFE_DIM_COLOR[dim];
  const ratingLabel = score >= 80 ? '優' : score >= 62 ? '良' : score >= 45 ? '中' : '需加強';

  const scoreBadge = `
    <div class="dim-score-row">
      <span class="dim-score-label">先天能量</span>
      <span class="dim-score-badge" style="color:${color};border-color:${color}55;background:${color}11">
        ${ratingLabel} · ${score} 分
      </span>
    </div>`;

  const block = (label, content, labelColor) =>
    `<div class="dim-block">
      <div class="dim-block-label"${labelColor ? ` style="color:${labelColor}"` : ''}>${label}</div>
      ${content}
    </div>`;

  const text = t => `<p class="analysis-text">${t}</p>`;
  const crossNote = n => n ? `<p class="cross-note">${n}</p>` : '';
  const advice = a => a ? `<p style="font-size:12px;color:var(--gold);margin-top:8px">✦ ${a}</p>` : '';

  // ── 感情 ──
  if (dim === '感情') {
    const ss = shishen['月柱'];
    const hua = ku_ma_hua['花'];
    const rels = branch_relations.filter(r => r.dims && r.dims.includes('感情'));
    return scoreBadge
      + block('感情能量 ' + dbg('月柱十神:' + (ss?.shishen || '無')),
          text(ss ? ss.love : '—') + crossNote(ss?.cross_note))
      + block(`人緣桃花 · 花 ${hua.count} 個`,
          text(hua.desc))
      + (rels.length ? block('感情面向的柱位能量',
          rels.map(r => relBlock(r)).join(''), null) : '');
  }

  // ── 事業 ──
  if (dim === '事業') {
    const ss_m = shishen['月柱'];
    const ss_h = shishen['時柱'];
    const ma = ku_ma_hua['馬'];
    return scoreBadge
      + block('事業能量 · 求學成長期 ' + dbg('月柱十神:' + (ss_m?.shishen || '無')),
          text(ss_m ? ss_m.career : '—') + crossNote(ss_m?.cross_note))
      + (ss_h ? block('事業能量 · 創業老年期 ' + dbg('時柱十神:' + ss_h.shishen),
          text(ss_h.career) + crossNote(ss_h?.cross_note) + advice(ss_h?.advice)) : '')
      + block(`行動力 · 馬 ${ma.count} 個`, text(ma.desc));
  }

  // ── 金錢 ──
  if (dim === '金錢') {
    const ku = ku_ma_hua['庫'];
    const ss_m = shishen['月柱'];
    const money_combos = special_combos.filter(c =>
      ['比肩奪偏財','劫財奪正財'].includes(c.name));
    return scoreBadge
      + block(`理財能力 · 庫 ${ku.count} 個`, text(ku.desc))
      + (ss_m ? block('財運特質 ' + dbg('月柱十神:' + ss_m.shishen),
          text(ss_m.money) + advice(ss_m.advice)) : '')
      + (money_combos.length ? block('⚠ 注意事項',
          money_combos.map(c =>
            `<p class="analysis-text" style="margin-bottom:6px">
              <strong style="color:var(--coral)">${c.friendly_name || ''}</strong> ${dbg(c.name)} — ${c.warning}
            </p>`).join(''), 'var(--coral)') : '');
  }

  // ── 健康 ──
  if (dim === '健康') {
    const warn_combos = special_combos.filter(c => c.name === '梟印奪食');
    const health_rels = branch_relations.filter(r => r.dims && r.dims.includes('健康'));
    const dm = data.basic?.day_stem || '';
    const mb = data.basic?.pillars?.['月柱']?.['地支'] || '';
    return scoreBadge
      + block('健康能量分析 ' + dbg('日主:' + dm + ' 月支:' + mb + ' ' + (data.basic?.strong_weak || '')),
          text(health.desc))
      + (warn_combos.length ? block('⚠ 特別注意 ' + dbg('梟印奪食'),
          warn_combos.map(c => text(c.warning)).join(''), 'var(--coral)') : '')
      + (health_rels.length ? block('健康面向的柱位能量',
          health_rels.map(r => relBlock(r)).join('')) : '');
  }

  // ── 人際 ──
  if (dim === '人際') {
    const hua = ku_ma_hua['花'];
    const ss_m = shishen['月柱'];
    const rels = branch_relations.filter(r => r.dims && r.dims.includes('人際'));
    return scoreBadge
      + block(`人緣特質 · 花 ${hua.count} 個`, text(hua.desc))
      + (ss_m ? block('人際互動 ' + dbg('月柱十神:' + ss_m.shishen),
          text(ss_m.interpersonal)) : '')
      + (rels.length ? block('人際面向的柱位能量',
          rels.map(r => relBlock(r)).join('')) : '');
  }

  // ── 家庭 ──
  if (dim === '家庭') {
    const ss_y = shishen['年柱'];
    const fam_rels = branch_relations.filter(r => r.dims && r.dims.includes('家庭'));
    return scoreBadge
      + (ss_y ? block('原生家庭能量 · 0–16 歲 ' + dbg('年柱十神:' + ss_y.shishen),
          text(ss_y.core) + crossNote(ss_y?.cross_note)) : '')
      + (ss_y ? block('與長輩的互動 ' + dbg('年柱十神:' + ss_y.shishen),
          text(ss_y.interpersonal)) : '')
      + (fam_rels.length ? block('家庭面向的柱位能量',
          fam_rels.map(r => relBlock(r)).join('')) : '');
  }

  return scoreBadge;
}

// ══════════════════════════════════════
// 渲染報告
// ══════════════════════════════════════
function renderReport(data) {
  const { basic, life_scores, summary, personality } = data;

  // ── 基本資訊 ──
  const name = basic.name || '匿名使用者';
  document.getElementById('r-avatar').textContent = name[0] || '元';
  document.getElementById('r-name').textContent = name + '　的能量命盤';

  const pillars = basic.pillars;
  const code = ['年柱','月柱','日柱','時柱'].map(p => pillars[p]['干支']).join(' ');
  STATE._debugCode = code;
  document.getElementById('r-code').textContent = basic.birthday;
  document.getElementById('r-daymaster').innerHTML =
    (basic.day_stem_label || '核心能量') + dbg('日主:' + basic.day_stem);
  document.getElementById('r-sw').innerHTML =
    (basic.strong_weak_label || '—') + dbg(basic.strong_weak);

  // ── 四柱（預設隱藏，點頭像 5 次可切換顯示）──
  const pillarLabels = { '年柱':'兒童時代', '月柱':'求學時代', '日柱':'創業時代', '時柱':'老人時代' };
  const ssData = data.shishen;
  const fpEl = document.getElementById('four-pillars');
  fpEl.classList.add('debug-hidden');
  fpEl.innerHTML = ['年柱','月柱','日柱','時柱'].map(p => {
    const pl = pillars[p];
    const stemColor = ELEM_COLOR[pl['五行干']] || '#3a3560';
    const branchColor = ELEM_COLOR[pl['五行支']] || '#ff7fb0';
    const ssLabel = p === '日柱' ? '（日主）' : (ssData[p]?.shishen || '');
    return `<div class="pillar-card">
      <div class="pillar-type">${p}</div>
      <div class="pillar-stem" style="color:${stemColor}">${pl['天干']}</div>
      <div class="pillar-branch" style="color:${branchColor}">${pl['地支']}</div>
      <div class="pillar-sub">${pillarLabels[p]}</div>
      <div style="font-size:9px;color:#ff6b6b;margin-top:4px;font-family:var(--mono)">${ssLabel}</div>
    </div>`;
  }).join('');

  // ── 雷達圖 ──
  document.getElementById('radar-chart').innerHTML = renderRadar(life_scores);

  // ── 性格解析 ──
  document.getElementById('summary-text').textContent = summary;
  const p = personality;
  const mbranch = basic.pillars['月柱']['地支'];
  document.getElementById('personality-section').innerHTML = `
    <div class="personality-block" style="margin-top:16px">
      <span class="personality-tag">外在人格</span> ${dbg('來源: DAYMASTER_DESC[' + basic.day_stem + ']')}
      <p style="font-family:var(--serif);font-size:15px;color:var(--text);margin:6px 0">${p.outer.title}</p>
      <p class="analysis-text">${p.outer.desc}</p>
      <p style="font-size:12px;color:var(--gold);margin-top:8px">✦ ${p.outer.advice}</p>
    </div>
    <div class="personality-block">
      <span class="personality-tag">內在人格</span> ${dbg('來源: MONTH_BRANCH_DESC[' + mbranch + ']')}
      <p style="font-family:var(--serif);font-size:15px;color:var(--text);margin:6px 0">${p.inner.title}</p>
      <p class="analysis-text">${p.inner.desc}</p>
    </div>
    <div class="personality-block" style="border-bottom:none;margin-bottom:0;padding-bottom:0">
      <span class="personality-tag">能量狀態</span> ${dbg(basic.strong_weak)}
      <p class="analysis-text" style="margin-top:6px">${p.strong_weak_note}</p>
    </div>
  `;

  // ── 六面向：預設顯示「感情」，設定按鈕樣式 ──
  const defaultDim = '感情';
  const defaultBtn = document.querySelector(`.dim-btn[data-dim="${defaultDim}"]`);
  if (defaultBtn) switchDim(defaultDim, defaultBtn);

  // ── 運勢頁渲染 ──
  renderFortunePage(data);


  // ── Profile ──
  document.getElementById('pr-avatar').textContent = name[0] || '元';
  document.getElementById('pr-name').textContent = name;
  document.getElementById('pr-bazi').textContent = basic.birthday;
}

// ══════════════════════════════════════
// 流年雷達圖（底層=先天，上層=流年）
// ══════════════════════════════════════
function renderLiunianRadar(baseScores, yearScores, idSuffix) {
  const gid = 'ln-radar-grad-' + (idSuffix || 'default');
  const dims = ['感情', '事業', '金錢', '健康', '人際', '家庭'];
  const W = 230, H = 220, cx = 115, cy = 110, r = 72;
  const angles = dims.map((_, i) => (i * 60 - 90) * Math.PI / 180);
  const pt = (a, radius) => [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
  const poly = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');

  // 背景網格
  const grids = [0.33, 0.66, 1.0].map((lv, li) => {
    const pts = angles.map(a => pt(a, r * lv));
    const op = [0.12, 0.2, 0.35][li];
    return `<polygon points="${poly(pts)}" fill="none" stroke="rgba(196,173,248,${op})" stroke-width="1"/>`;
  }).join('');

  // 軸線
  const axes = angles.map(a => {
    const [x2, y2] = pt(a, r);
    return `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="rgba(196,173,248,0.2)" stroke-width="1"/>`;
  }).join('');

  // 底層：先天分數（灰色輪廓）
  const baseVals = dims.map(d => Math.max((baseScores[d] || 50) / 100, 0.06));
  const basePts = angles.map((a, i) => pt(a, r * baseVals[i]));
  const baseArea = `<polygon points="${poly(basePts)}" fill="rgba(196,173,248,0.12)" stroke="rgba(196,173,248,0.5)" stroke-width="1.5" stroke-dasharray="4 3"/>`;

  // 上層：流年分數（粉→藍漸層）
  const yearVals = dims.map(d => Math.max((yearScores[d] || 50) / 100, 0.06));
  const yearPts = angles.map((a, i) => pt(a, r * yearVals[i]));
  const yearArea = `
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ff7fb0" stop-opacity="0.45"/>
        <stop offset="50%" stop-color="#ffcd56" stop-opacity="0.38"/>
        <stop offset="100%" stop-color="#6cc1ff" stop-opacity="0.45"/>
      </linearGradient>
    </defs>
    <polygon points="${poly(yearPts)}" fill="url(#${gid})" stroke="#ff7fb0" stroke-width="2" stroke-linejoin="round"/>`;

  // 流年節點
  const dots = yearPts.map((p, i) =>
    `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="${LIFE_DIM_COLOR[dims[i]]}"/>`
  ).join('');

  // 標籤
  const labelR = r + 20;
  const labels = dims.map((d, i) => {
    const [lx, ly] = pt(angles[i], labelR);
    const ys = yearScores[d] || 50;
    const bs = baseScores[d] || 50;
    const delta = ys - bs;
    const arrow = delta > 3 ? '↑' : delta < -3 ? '↓' : '—';
    const arrowColor = delta > 3 ? '#79dfa9' : delta < -3 ? '#ff8a7a' : '#c0bcd4';
    return `
      <text x="${lx.toFixed(1)}" y="${(ly - 4).toFixed(1)}" text-anchor="middle"
        font-family="Noto Serif TC,serif" font-size="11" fill="${LIFE_DIM_COLOR[d]}">${d}</text>
      <text x="${lx.toFixed(1)}" y="${(ly + 8).toFixed(1)}" text-anchor="middle"
        font-family="DM Mono,monospace" font-size="9" fill="${arrowColor}">${arrow}</text>`;
  }).join('');

  // 圖例
  const yearLabel = idSuffix || '今年';
  const legend = `
    <line x1="8" y1="${H - 14}" x2="22" y2="${H - 14}" stroke="rgba(196,173,248,0.6)" stroke-width="1.5" stroke-dasharray="4 3"/>
    <text x="26" y="${H - 10}" font-family="DM Mono,monospace" font-size="9" fill="rgba(196,173,248,0.8)">先天</text>
    <line x1="62" y1="${H - 14}" x2="76" y2="${H - 14}" stroke="#ff7fb0" stroke-width="2"/>
    <text x="80" y="${H - 10}" font-family="DM Mono,monospace" font-size="9" fill="#ff7fb0">${yearLabel}</text>`;

  return `<div class="liunian-radar-wrap">
    <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block;margin:0 auto;overflow:visible">
      ${grids}${axes}${baseArea}${yearArea}${dots}${labels}${legend}
    </svg>
  </div>`;
}

// ══════════════════════════════════════
// 運勢頁
// ══════════════════════════════════════
const DIM_ICONS = { '感情':'♡', '事業':'◆', '金錢':'$', '健康':'✦', '人際':'☆', '家庭':'⌂' };

function dimBar(label, baseScore, adjScore, uncertain) {
  const delta = (adjScore || 0) - (baseScore || 50);
  const arrow = uncertain ? '' : (delta > 3 ? '↑' : delta < -3 ? '↓' : '');
  const color = delta > 3 ? '#79dfa9' : delta < -3 ? '#ff8a7a' : 'var(--text3)';
  const pct = Math.max(8, Math.min(95, adjScore || 50));
  const cls = uncertain ? ' dim-bar-uncertain' : '';
  return `<div class="dim-bar-row${cls}">
    <span class="dim-bar-icon">${DIM_ICONS[label] || '·'}</span>
    <span class="dim-bar-label">${label}</span>
    <div class="dim-bar-track"><div class="dim-bar-fill" style="width:${pct}%"></div></div>
    <span class="dim-bar-arrow" style="color:${color}">${arrow}</span>
  </div>`;
}

function renderFortuneCompact(item, titleStr, uncertainDims, baseScoresOverride) {
  if (!item) return '';
  uncertainDims = uncertainDims || [];
  const baseScores = baseScoresOverride || STATE.reportData?.life_scores || {};
  const dims = ['感情','事業','金錢','健康','人際','家庭'];
  const barsHtml = dims.map(d =>
    dimBar(d, baseScores[d], item.dim_scores?.[d], uncertainDims.includes(d))
  ).join('');

  const combosHtml = (item.new_combos || []).map(c =>
    `<div class="liunian-combo-warning">
      <strong>${c.friendly_name}</strong><span>${c.warning}</span>
    </div>`).join('');

  return `
    <div class="card fortune-detail-card">
      <div class="fd-header">
        <span class="fd-title">${titleStr}</span>
        <span class="fd-stars">${item.stars}</span>
        <span class="fd-label">${item.friendly_label}</span>
        ${dbg('干支:' + (item.gz || '') + ' 十神:' + (item.shishen || ''))}
      </div>
      <p class="fd-overall">${item.overall || ''}</p>
      <div class="dim-bars">${barsHtml}</div>
      ${combosHtml ? `<div class="liunian-combos">${combosHtml}</div>` : ''}
    </div>`;
}

function renderFortuneDetail(item, titleStr, idSuffix) {
  if (!item) return '';
  const baseScores = STATE.reportData?.life_scores || {};
  const dims = ['感情','事業','金錢','健康','人際','家庭'];
  const barsHtml = dims.map(d =>
    dimBar(d, baseScores[d], item.dim_scores?.[d])
  ).join('');

  const combosHtml = (item.new_combos || []).map(c =>
    `<div class="liunian-combo-warning">
      <strong>${c.friendly_name}</strong><span>${c.warning}</span>
    </div>`).join('');

  const radarHtml = (item.dim_scores && baseScores)
    ? renderLiunianRadar(baseScores, item.dim_scores, idSuffix) : '';

  const comboDbg = (item.new_combos || []).map(c =>
    `<span class="dbg" style="display:block;margin-top:2px">[combo: ${c.friendly_name}]</span>`).join('');

  const fields = [
    ['整體', item.overall], ['感情', item.love], ['事業', item.career],
    ['金錢', item.money], ['健康', item.health], ['家庭', item.family],
  ].filter(([_, v]) => v);

  return `
    <div class="card fortune-detail-card">
      <div class="fd-header">
        <span class="fd-title">${titleStr}</span>
        <span class="fd-label">${item.friendly_label}</span>
        ${dbg('干支:' + (item.gz || '') + ' 十神:' + (item.shishen || ''))}
      </div>
      <div class="dbg-block">十神: ${item.shishen || '—'} ← get_shishen(日主, ${(item.gz||'')[0]||'?'}天干)<br>干支: ${item.gz || '—'}<br>星數: ${item.score ?? '—'}分 → ${item.stars}${comboDbg}</div>
      ${radarHtml}
      <div class="dim-bars">${barsHtml}</div>
      <details class="fd-aspects">
        <summary>六面向詳細解讀</summary>
        <div class="liunian-fields" style="margin-top:10px">
          ${fields.map(([k, v]) =>
            `<div class="liunian-field"><span class="liunian-field-label">${k}</span><span class="liunian-field-text">${v}</span></div>`
          ).join('')}
        </div>
      </details>
      ${combosHtml ? `<div class="liunian-combos">${combosHtml}</div>` : ''}
    </div>`;
}

function renderFortunePage(data) {
  // 1. 今日 banner
  const banner = document.getElementById('fortune-today-banner');
  if (banner && data.liuri) {
    const d = data.liuri;
    banner.innerHTML = `
      <div class="today-banner">
        <div class="today-banner-left">
          <span class="today-banner-stars">${d.stars}</span>
          <div>
            <div class="today-banner-title">今日能量</div>
            <div class="today-banner-desc">${d.overall || ''}</div>
          </div>
        </div>
        <span class="today-banner-label">${d.friendly_label}</span>
      </div>`;
  }

  // 2. 日/月精簡卡、年完整卡
  const dayEl = document.getElementById('fortune-sec-day');
  if (dayEl && data.liuri) {
    const d = data.liuri;
    dayEl.innerHTML = renderFortuneCompact(d, `今日 · ${d.year}/${String(d.month).padStart(2,'0')}/${String(d.day).padStart(2,'0')}`);
  }
  const monthEl = document.getElementById('fortune-sec-month');
  if (monthEl && data.liuyue) {
    const m = data.liuyue;
    monthEl.innerHTML = renderFortuneCompact(m, `本月 · ${m.year}/${String(m.month).padStart(2,'0')}`);
  }
  const yearEl = document.getElementById('fortune-sec-year');
  if (yearEl && data.liunian?.current) {
    const y = data.liunian.current;
    yearEl.innerHTML = renderFortuneDetail(y, `今年 · ${y.year}`, 'year');
  }

  // 3. 近 5 年時間軸
  const tlEl = document.getElementById('liunian-timeline');
  if (tlEl && data.liunian?.preview) {
    tlEl.innerHTML = data.liunian.preview.map((p, idx) => {
      const barWidth = Math.max(10, Math.min(100, (p.score || 50) * 20));
      return `
      <div class="tl-item" onclick="expandTimelineYear(${idx}, this)">
        <div class="tl-year">${p.year}</div>
        <div class="tl-bar-wrap">
          <div class="tl-bar" style="width:${barWidth}%"></div>
        </div>
        <div class="tl-stars">${p.stars}</div>
        <div class="tl-type">${p.friendly_label} ${dbg(p.gz + ' ' + (p.shishen || ''))}</div>
      </div>
      <div class="tl-expand" id="tl-expand-${idx}"></div>`;
    }).join('');
  }

  // 4. IntersectionObserver 自動 highlight tab
  initFortuneScrollObserver();
}

function scrollToFortuneSection(id, btnEl) {
  const el = document.getElementById(id);
  if (!el) return;
  const scrollContainer = el.closest('.scroll');
  if (scrollContainer) {
    const navHeight = 46;
    const top = el.offsetTop - scrollContainer.offsetTop - navHeight;
    scrollContainer.scrollTo({ top, behavior: 'smooth' });
  }
  document.querySelectorAll('.fortune-nav-btn').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
}

let _fortuneObserver = null;
function initFortuneScrollObserver() {
  if (_fortuneObserver) _fortuneObserver.disconnect();
  const sections = document.querySelectorAll('.fortune-section');
  if (!sections.length) return;

  const scrollContainer = sections[0].closest('.scroll');
  if (!scrollContainer) return;

  _fortuneObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        document.querySelectorAll('.fortune-nav-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.target === id);
        });
      }
    }
  }, { root: scrollContainer, rootMargin: '-48px 0px -60% 0px', threshold: 0.1 });

  sections.forEach(sec => _fortuneObserver.observe(sec));
}

let _tlExpandedIdx = -1;

function expandTimelineYear(idx, el) {
  const preview = STATE.reportData?.liunian?.preview;
  if (!preview || !preview[idx]) return;

  const expandEl = document.getElementById('tl-expand-' + idx);
  if (!expandEl) return;

  if (_tlExpandedIdx === idx) {
    _tlExpandedIdx = -1;
    expandEl.classList.remove('tl-expand-open');
    document.querySelectorAll('.tl-item').forEach(e => e.classList.remove('tl-item-active'));
    setTimeout(() => { expandEl.innerHTML = ''; }, 280);
    return;
  }

  // close previous
  if (_tlExpandedIdx >= 0) {
    const prevEl = document.getElementById('tl-expand-' + _tlExpandedIdx);
    if (prevEl) { prevEl.classList.remove('tl-expand-open'); prevEl.innerHTML = ''; }
  }
  _tlExpandedIdx = idx;

  document.querySelectorAll('.tl-item').forEach(e => e.classList.remove('tl-item-active'));
  el.classList.add('tl-item-active');

  const p = preview[idx];
  expandEl.innerHTML = renderFortuneDetail(p, String(p.year), 'tl-' + p.year);
  requestAnimationFrame(() => expandEl.classList.add('tl-expand-open'));
}

// ══════════════════════════════════════
// 人物關係
// ══════════════════════════════════════
const LS_PEOPLE = 'energy_people';
const SCENE_LABEL = { love: '感情', friend: '朋友', family: '家人' };
const SCENE_ICON  = { love: '♡', friend: '✦', family: '⌂' };

function setScene(scene, el) {
  STATE.scene = scene;
  document.querySelectorAll('.scene-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
}

function initPeopleForm() {
  const y = document.getElementById('inp-other-year');
  for (let i = 2010; i >= 1940; i--) {
    const o = new Option(i + ' 年', i);
    if (i === 1990) o.selected = true;
    y.appendChild(o);
  }
  const mo = document.getElementById('inp-other-month');
  for (let i = 1; i <= 12; i++) {
    const o = new Option(i + ' 月', i);
    if (i === 1) o.selected = true;
    mo.appendChild(o);
  }
  const da = document.getElementById('inp-other-day');
  for (let i = 1; i <= 31; i++) {
    const o = new Option(i + ' 日', i);
    da.appendChild(o);
  }
  renderPeopleList();
}

function togglePeopleForm() {
  const wrap = document.getElementById('people-form-wrap');
  wrap.classList.toggle('people-form-collapsed');
}

// ── 儲存/讀取 ──
function loadPeople() {
  try { return JSON.parse(localStorage.getItem(LS_PEOPLE) || '[]'); } catch { return []; }
}

function savePeople(list) {
  try { localStorage.setItem(LS_PEOPLE, JSON.stringify(list)); } catch {}
}

function addPerson(entry) {
  const list = loadPeople();
  list.unshift(entry);
  savePeople(list);
  renderPeopleList();
}

function deletePerson(idx) {
  const list = loadPeople();
  list.splice(idx, 1);
  savePeople(list);
  renderPeopleList();
  document.getElementById('people-result').innerHTML = '';
}

// ── 列表渲染 ──
function renderPeopleList() {
  const list = loadPeople();
  const el = document.getElementById('people-list');
  if (!el) return;
  if (!list.length) {
    el.innerHTML = '<p style="text-align:center;padding:20px 16px 4px;color:var(--text3);font-size:13px">還沒有人物，點下方新增</p>';
    return;
  }
  el.innerHTML = list.map((p, i) => `
    <div class="ppl-item" onclick="viewPerson(${i})">
      <div class="ppl-item-left">
        <span class="ppl-item-icon">${SCENE_ICON[p.scene] || '✦'}</span>
        <div>
          <div class="ppl-item-name">${p.name}</div>
          <div class="ppl-item-sub">${SCENE_LABEL[p.scene] || ''} · ${p.birthday}</div>
        </div>
      </div>
      <div class="ppl-item-right">
        <span class="ppl-item-label">${p.heLabel || ''}</span>
        <button class="ppl-item-del" onclick="event.stopPropagation();deletePerson(${i})">✕</button>
      </div>
    </div>
  `).join('');
}

async function viewPerson(idx) {
  const list = loadPeople();
  const p = list[idx];
  if (!p || !p.result) return;
  renderRelationship(p.result, p.name, p.scene);
  await loadPersonFortune(p);
}

// ── 分析 ──
async function doRelationship() {
  if (!STATE.myDayStem) {
    alert('請先完成自己的能量分析');
    return;
  }

  const otherName = document.getElementById('inp-other-name').value.trim() || '對方';
  const year = parseInt(document.getElementById('inp-other-year').value);
  const month = parseInt(document.getElementById('inp-other-month').value);
  const day = parseInt(document.getElementById('inp-other-day').value);
  const otherShichen = document.getElementById('inp-other-hour').value || null;
  const scene = STATE.scene;

  const resultEl = document.getElementById('people-result');
  resultEl.innerHTML = `<div style="text-align:center;padding:30px;color:var(--text2);font-size:13px">分析中...</div>`;

  try {
    const dmJson = await callLocal('/api/daymaster', { year, month, day });
    if (!dmJson.success) throw new Error(dmJson.error);

    const otherDayStem = dmJson.data.day_stem;

    const relJson = await callLocal('/api/relationship', {
      my_day_stem: STATE.myDayStem,
      other_day_stem: otherDayStem,
      scene,
    });
    if (!relJson.success) throw new Error(relJson.error);

    const personData = {
      name: otherName,
      birthday: `${year}/${String(month).padStart(2,'0')}/${String(day).padStart(2,'0')}`,
      shichen: otherShichen,
      scene,
      heLabel: relJson.data.he_to_me?.label || '',
      result: relJson.data,
    };
    addPerson(personData);

    renderRelationship(relJson.data, otherName, scene);
    await loadPersonFortune(personData);

    // 收合表單、清空輸入
    document.getElementById('people-form-wrap').classList.add('people-form-collapsed');
    document.getElementById('inp-other-name').value = '';
    document.getElementById('inp-other-hour').value = '';
  } catch (e) {
    resultEl.innerHTML = `<div style="text-align:center;padding:30px;color:var(--coral);font-size:13px">分析失敗：${e.message}</div>`;
  }
}

// ── 顯示結果 ──
function renderRelationship(data, otherName, scene) {
  const myName = STATE.reportData?.basic?.name || '你';
  const he = data.he_to_me;
  const me = data.me_to_him;
  const sceneText = SCENE_LABEL[scene || STATE.scene] || '';

  const card = (title, label, core, desc, color, ssDbg) => `
    <div class="rel-card" style="border-color:${color}44">
      <div class="rel-card-header">
        <span class="rel-card-title" style="color:${color}">${title}</span>
        ${dbg(ssDbg)}
      </div>
      <div class="rel-card-label">${label}</div>
      <div class="rel-card-core">${core}</div>
      <div class="rel-card-desc">${desc}</div>
    </div>`;

  const myDs = data.my_day_stem || STATE.myDayStem || '?';
  const otDs = data.other_day_stem || '?';

  document.getElementById('people-result').innerHTML = `
    <div class="rel-result-wrap">
      <div class="rel-header">
        <span class="rel-header-name">${myName}</span>
        <span class="rel-header-x">×</span>
        <span class="rel-header-name">${otherName}</span>
      </div>
      <div class="dbg-block">我的日主: ${myDs}　對方日主: ${otDs}</div>
      ${card(`${otherName}在你眼中`, he.label, he.core, he.desc, '#ff7fb0',
        '十神:' + (he.shishen || '?') + ' ← get_shishen(' + myDs + ',' + otDs + ')')}
      ${card(`你在${otherName}眼中`, me.label, me.core, me.desc, '#6cc1ff',
        '十神:' + (me.shishen || '?') + ' ← get_shishen(' + otDs + ',' + myDs + ')')}
      <div id="person-fortune"></div>
    </div>`;
}

async function loadPersonFortune(person) {
  const el = document.getElementById('person-fortune');
  if (!el) return;
  el.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text2);font-size:13px">載入運勢中...</div>';

  try {
    const [year, month, day] = person.birthday.split('/').map(Number);
    const shichen = person.shichen || '午';
    const hasShichen = !!person.shichen;

    const json = await callLocal('/api/report', { year, month, day, shichen, gender: '男', name: person.name });
    if (!json.success) throw new Error(json.error);

    const data = json.data;
    const uncertainDims = hasShichen ? [] : ['人際', '事業'];
    const baseScores = data.life_scores;
    const d = data.liuri;
    const m = data.liuyue;
    const y = data.liunian?.current;

    let html = `<div class="person-fortune-wrap">
      <p class="pf-title">${person.name}的運勢</p>`;
    if (!hasShichen) html += '<p class="pf-note">未提供時辰，人際與事業面向僅供參考</p>';
    if (d) html += renderFortuneCompact(d, '今日', uncertainDims, baseScores);
    if (m) html += renderFortuneCompact(m, '本月', uncertainDims, baseScores);
    if (y) html += renderFortuneCompact(y, '今年', uncertainDims, baseScores);
    html += '</div>';
    el.innerHTML = html;
  } catch (e) {
    el.innerHTML = '<div style="text-align:center;padding:20px;color:var(--coral);font-size:13px">運勢載入失敗</div>';
  }
}

// ══════════════════════════════════════
// 自動登入 / 清除資料
// ══════════════════════════════════════
async function autoLogin() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (!s.year || !s.month || !s.day) return;

    goTo('page-loading');
    const json = await callLocal('/api/report', {
      year: s.year, month: s.month, day: s.day,
      shichen: s.shichen || '午',
      gender: s.gender || '男',
      name: s.name || '',
    });
    if (!json.success) throw new Error(json.error);

    STATE.reportData = json.data;
    STATE.myDayStem = json.data.basic.day_stem;
    renderReport(json.data);
    goTo('page-report');
  } catch {
    goTo('page-splash');
  }
}

function doLogout() {
  localStorage.removeItem(LS_KEY);
  localStorage.removeItem(LS_PEOPLE);
  STATE.reportData = null;
  STATE.myDayStem = null;
  STATE._debugCode = null;
  goTo('page-splash');
}

// ══════════════════════════════════════
// 初始化
// ══════════════════════════════════════
// ══════════════════════════════════════
// 隱藏八字格 · 點頭像 5 次切換
// ══════════════════════════════════════
let _debugTaps = 0;
let _debugTimer = null;
let _debugVisible = false;

function onAvatarTap() {
  _debugTaps++;
  clearTimeout(_debugTimer);
  _debugTimer = setTimeout(() => { _debugTaps = 0; }, 2000);
  if (_debugTaps >= 5) {
    _debugTaps = 0;
    _debugVisible = !_debugVisible;
    const phone = document.querySelector('.phone');
    if (phone) phone.classList.toggle('debug-visible', _debugVisible);
    const fp = document.getElementById('four-pillars');
    if (fp) fp.classList.toggle('debug-hidden', !_debugVisible);
    // re-render active dim tab so dbg tags appear
    const activeBtn = document.querySelector('.dim-btn.active');
    if (activeBtn && STATE.reportData) switchDim(activeBtn.dataset.dim, activeBtn);
    // re-render fortune page so dbg tags appear
    if (STATE.reportData) renderFortunePage(STATE.reportData);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initForm();
  initPeopleForm();
  document.getElementById('r-avatar').addEventListener('click', onAvatarTap);
  autoLogin();
});

// ══════════════════════════════════════
// 匯出到全域（給 inline onclick 使用）
// ══════════════════════════════════════
Object.assign(window, {
  goTo, goBack, switchTab,
  doAnalyze, doLogout, setGender,
  switchDim, scrollToFortuneSection, expandTimelineYear,
  setScene, togglePeopleForm, doRelationship,
  viewPerson, deletePerson,
});