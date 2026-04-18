// ══════════════════════════════════════
// 狀態
// ══════════════════════════════════════
let STATE = {
  gender: '男',
  reportData: null,
  myDayStem: null,
  scene: 'love',
};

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
  // 更新 nav active 狀態
  el.closest('.bottom-nav').querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  el.classList.add('active');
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
}

function setGender(g) {
  STATE.gender = g;
  document.getElementById('gb-m').classList.toggle('active', g === '男');
  document.getElementById('gb-f').classList.toggle('active', g === '女');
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

  goTo('page-loading');

  try {
    const res = await fetch('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year, month, day, shichen, gender: STATE.gender, name }),
    });
    const json = await res.json();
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
  return `
    <div class="relation-block">
      <div class="relation-type" style="color:${color}">${r.friendly_type || ''}${r.story ? ' · ' + r.story : ''}</div>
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
      + block('感情能量',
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
      + block('事業能量 · 求學成長期',
          text(ss_m ? ss_m.career : '—') + crossNote(ss_m?.cross_note))
      + (ss_h ? block('事業能量 · 創業老年期',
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
      + (ss_m ? block('財運特質',
          text(ss_m.money) + advice(ss_m.advice)) : '')
      + (money_combos.length ? block('⚠ 注意事項',
          money_combos.map(c =>
            `<p class="analysis-text" style="margin-bottom:6px">
              <strong style="color:var(--coral)">${c.friendly_name || ''}</strong> — ${c.warning}
            </p>`).join(''), 'var(--coral)') : '');
  }

  // ── 健康 ──
  if (dim === '健康') {
    const warn_combos = special_combos.filter(c => c.name === '梟印奪食');
    const health_rels = branch_relations.filter(r => r.dims && r.dims.includes('健康'));
    return scoreBadge
      + block('健康能量分析', text(health.desc))
      + (warn_combos.length ? block('⚠ 特別注意',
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
      + (ss_m ? block('人際互動', text(ss_m.interpersonal)) : '')
      + (rels.length ? block('人際面向的柱位能量',
          rels.map(r => relBlock(r)).join('')) : '');
  }

  // ── 家庭 ──
  if (dim === '家庭') {
    const ss_y = shishen['年柱'];
    const fam_rels = branch_relations.filter(r => r.dims && r.dims.includes('家庭'));
    return scoreBadge
      + (ss_y ? block('原生家庭能量 · 0–16 歲',
          text(ss_y.core) + crossNote(ss_y?.cross_note)) : '')
      + (ss_y ? block('與長輩的互動', text(ss_y.interpersonal)) : '')
      + (fam_rels.length ? block('家庭面向的柱位能量',
          fam_rels.map(r => relBlock(r)).join('')) : '');
  }

  return scoreBadge;
}

// ══════════════════════════════════════
// 渲染報告
// ══════════════════════════════════════
function renderReport(data) {
  const { basic, life_scores, summary, personality, elements, ku_ma_hua, shishen, branch_relations, special_combos, health } = data;

  // ── 基本資訊 ──
  const name = basic.name || '匿名使用者';
  document.getElementById('r-avatar').textContent = name[0] || '元';
  document.getElementById('r-name').textContent = name + '　的能量命盤';

  const pillars = basic.pillars;
  const code = ['年柱','月柱','日柱','時柱'].map(p => pillars[p]['干支']).join(' ');
  document.getElementById('r-code').textContent = basic.birthday + '　' + code;
  document.getElementById('r-daymaster').textContent = basic.day_stem_label || '核心能量';
  document.getElementById('r-sw').textContent = basic.strong_weak_label || '—';

  // ── 四柱 ──
  const pillarLabels = { '年柱':'兒童時代', '月柱':'求學時代', '日柱':'創業時代', '時柱':'老人時代' };
  document.getElementById('four-pillars').innerHTML = ['年柱','月柱','日柱','時柱'].map(p => {
    const pl = pillars[p];
    const stemColor = ELEM_COLOR[pl['五行干']] || '#3a3560';
    const branchColor = ELEM_COLOR[pl['五行支']] || '#ff7fb0';
    return `<div class="pillar-card">
      <div class="pillar-type">${p}</div>
      <div class="pillar-stem" style="color:${stemColor}">${pl['天干']}</div>
      <div class="pillar-branch" style="color:${branchColor}">${pl['地支']}</div>
      <div class="pillar-sub">${pillarLabels[p]}</div>
    </div>`;
  }).join('');

  // ── 雷達圖 ──
  document.getElementById('radar-chart').innerHTML = renderRadar(life_scores);

  // ── 性格解析 ──
  document.getElementById('summary-text').textContent = summary;
  const p = personality;
  document.getElementById('personality-section').innerHTML = `
    <div class="personality-block" style="margin-top:16px">
      <span class="personality-tag">外在人格</span>
      <p style="font-family:var(--serif);font-size:15px;color:var(--text);margin:6px 0">${p.outer.title}</p>
      <p class="analysis-text">${p.outer.desc}</p>
      <p style="font-size:12px;color:var(--gold);margin-top:8px">✦ ${p.outer.advice}</p>
    </div>
    <div class="personality-block">
      <span class="personality-tag">內在人格</span>
      <p style="font-family:var(--serif);font-size:15px;color:var(--text);margin:6px 0">${p.inner.title}</p>
      <p class="analysis-text">${p.inner.desc}</p>
    </div>
    <div class="personality-block" style="border-bottom:none;margin-bottom:0;padding-bottom:0">
      <span class="personality-tag">能量狀態</span>
      <p class="analysis-text" style="margin-top:6px">${p.strong_weak_note}</p>
    </div>
  `;

  // ── 六面向：預設顯示「感情」，設定按鈕樣式 ──
  const defaultDim = '感情';
  const defaultBtn = document.querySelector(`.dim-btn[data-dim="${defaultDim}"]`);
  if (defaultBtn) switchDim(defaultDim, defaultBtn);

  // ── 五行 Pills ──
  const elems = ['木','火','土','金','水'];
  document.getElementById('elem-pills').innerHTML =
    `<div class="elem-pills-row">` +
    elems.map(e => {
      const pct = elements.percent[e] || 0;
      const color = ELEM_COLOR[e];
      return `<div class="elem-pill" style="border-color:${color}33;background:${color}11">
        <span class="elem-pill-char" style="color:${color}">${e}</span>
        <span class="elem-pill-pct">${pct}%</span>
      </div>`;
    }).join('') +
    `</div>`;
  document.getElementById('elem-notes').innerHTML = (elements.notes || []).map(n =>
    `<p class="elem-note">${n}</p>`
  ).join('');

  // ── 流日 / 流月 / 流年運勢 ──
  if (data.liuri) renderLiuri(data.liuri);
  if (data.liuyue) renderLiuyue(data.liuyue);
  if (data.liunian) renderLiunian(data.liunian);

  // ── Profile ──
  document.getElementById('pr-avatar').textContent = name[0] || '元';
  document.getElementById('pr-name').textContent = name;
  document.getElementById('pr-bazi').textContent = code;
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
// 流年運勢（今年能量 + 近 5 年走勢）
// ══════════════════════════════════════
function renderLiunian(liunian) {
  const cur = liunian.current;
  const curEl = document.getElementById('liunian-current');
  if (cur && curEl) {
    const fields = [
      ['整體', cur.overall],
      ['感情', cur.love],
      ['事業', cur.career],
      ['金錢', cur.money],
      ['健康', cur.health],
      ['家庭', cur.family],
    ].filter(([_, v]) => v);

    const fieldsHtml = fields.map(([k, v]) =>
      `<div class="liunian-field">
        <span class="liunian-field-label">${k}</span>
        <span class="liunian-field-text">${v}</span>
      </div>`
    ).join('');

    const combosHtml = (cur.new_combos || []).map(c =>
      `<div class="liunian-combo-warning">
        <strong>${c.friendly_name}</strong>
        <span>${c.warning}</span>
      </div>`
    ).join('');

    const radarHtml = (cur.dim_scores && STATE.reportData?.life_scores)
      ? renderLiunianRadar(STATE.reportData.life_scores, cur.dim_scores, String(cur.year))
      : '';

    curEl.innerHTML = `
      <div class="liunian-hero">
        <div class="liunian-hero-top">
          <span class="liunian-year">${cur.year}</span>
          <span class="liunian-gz">${cur.gz}</span>
        </div>
        <div class="liunian-stars">${cur.stars} <span class="liunian-star-desc">${cur.star_desc}</span></div>
        <div class="liunian-label">${cur.friendly_label}</div>
      </div>
      ${radarHtml}
      <div class="liunian-fields">${fieldsHtml}</div>
      ${combosHtml ? `<div class="liunian-combos">${combosHtml}</div>` : ''}
    `;
  }

  const previewEl = document.getElementById('liunian-preview');
  if (previewEl && liunian.preview) {
    previewEl.innerHTML = `<div class="liunian-preview-row">` +
      liunian.preview.map((p, idx) => `
        <div class="liunian-preview-item" onclick="expandLiunianYear(${idx})" data-year-idx="${idx}">
          <div class="liunian-preview-year">${p.year}</div>
          <div class="liunian-preview-gz">${p.gz}</div>
          <div class="liunian-preview-stars">${p.stars}</div>
          <div class="liunian-preview-label">${p.friendly_label}</div>
          <div class="liunian-preview-overall">${p.overall}</div>
        </div>
      `).join('') +
      `</div>`;
  }

}

let _liunianExpandedIdx = -1;

function expandLiunianYear(idx) {
  const preview = STATE.reportData?.liunian?.preview;
  if (!preview || !preview[idx]) return;

  const detailEl = document.getElementById('liunian-year-detail');
  if (!detailEl) return;

  // 若點同一格則收合
  if (_liunianExpandedIdx === idx) {
    _liunianExpandedIdx = -1;
    detailEl.classList.remove('liunian-year-detail-open');
    document.querySelectorAll('.liunian-preview-item').forEach(el => el.classList.remove('active'));
    setTimeout(() => { detailEl.innerHTML = ''; }, 280);
    return;
  }
  _liunianExpandedIdx = idx;

  // 更新 active 樣式
  document.querySelectorAll('.liunian-preview-item').forEach((el, i) => {
    el.classList.toggle('active', i === idx);
  });

  const p = preview[idx];
  const fields = [
    ['整體', p.overall],
    ['感情', p.love],
    ['事業', p.career],
    ['金錢', p.money],
    ['健康', p.health],
    ['家庭', p.family],
  ].filter(([_, v]) => v);

  const combosHtml = (p.new_combos || []).map(c =>
    `<div class="liunian-combo-warning">
      <strong>${c.friendly_name}</strong>
      <span>${c.warning}</span>
    </div>`
  ).join('');

  const radarHtml = (p.dim_scores && STATE.reportData?.life_scores)
    ? renderLiunianRadar(STATE.reportData.life_scores, p.dim_scores, 'expand-' + p.year)
    : '';

  detailEl.innerHTML = `
    <div class="liunian-year-detail-inner">
      <div class="liunian-year-detail-header">
        <span class="liunian-year">${p.year}</span>
        <span class="liunian-gz" style="font-size:16px;margin-left:8px">${p.gz}</span>
        <span style="flex:1"></span>
        <span class="liunian-stars" style="font-size:14px">${p.stars}</span>
        <span class="liunian-star-desc">${p.star_desc}</span>
      </div>
      <div class="liunian-label" style="margin-bottom:12px;align-self:flex-start">${p.friendly_label}</div>
      ${radarHtml}
      <div class="liunian-fields">
        ${fields.map(([k, v]) =>
          `<div class="liunian-field">
            <span class="liunian-field-label">${k}</span>
            <span class="liunian-field-text">${v}</span>
          </div>`
        ).join('')}
      </div>
      ${combosHtml ? `<div class="liunian-combos" style="margin-top:12px">${combosHtml}</div>` : ''}
    </div>`;

  requestAnimationFrame(() => detailEl.classList.add('liunian-year-detail-open'));
}

// ══════════════════════════════════════
// 流月能量
// ══════════════════════════════════════
function renderLiuyue(liuyue) {
  const el = document.getElementById('liuyue-current');
  if (!liuyue || !el) return;

  const fields = [
    ['整體', liuyue.overall],
    ['感情', liuyue.love],
    ['事業', liuyue.career],
    ['金錢', liuyue.money],
    ['健康', liuyue.health],
    ['家庭', liuyue.family],
  ].filter(([_, v]) => v);

  const fieldsHtml = fields.map(([k, v]) =>
    `<div class="liunian-field">
      <span class="liunian-field-label">${k}</span>
      <span class="liunian-field-text">${v}</span>
    </div>`
  ).join('');

  const combosHtml = (liuyue.new_combos || []).map(c =>
    `<div class="liunian-combo-warning">
      <strong>${c.friendly_name}</strong>
      <span>${c.warning}</span>
    </div>`
  ).join('');

  const radarHtml = (liuyue.dim_scores && STATE.reportData?.life_scores)
    ? renderLiunianRadar(STATE.reportData.life_scores, liuyue.dim_scores, 'month-' + liuyue.year + '-' + liuyue.month)
    : '';

  el.innerHTML = `
    <div class="liunian-hero">
      <div class="liunian-hero-top">
        <span class="liunian-year">${liuyue.year}/${String(liuyue.month).padStart(2,'0')}</span>
        <span class="liunian-gz">${liuyue.gz}</span>
      </div>
      <div class="liunian-stars">${liuyue.stars} <span class="liunian-star-desc">${liuyue.star_desc}</span></div>
      <div class="liunian-label">${liuyue.friendly_label}</div>
    </div>
    ${radarHtml}
    <div class="liunian-fields">${fieldsHtml}</div>
    ${combosHtml ? `<div class="liunian-combos">${combosHtml}</div>` : ''}
  `;
}

// ══════════════════════════════════════
// 流日能量
// ══════════════════════════════════════
function renderLiuri(liuri) {
  const el = document.getElementById('liuri-current');
  if (!liuri || !el) return;

  const fields = [
    ['整體', liuri.overall],
    ['感情', liuri.love],
    ['事業', liuri.career],
    ['金錢', liuri.money],
    ['健康', liuri.health],
    ['家庭', liuri.family],
  ].filter(([_, v]) => v);

  const fieldsHtml = fields.map(([k, v]) =>
    `<div class="liunian-field">
      <span class="liunian-field-label">${k}</span>
      <span class="liunian-field-text">${v}</span>
    </div>`
  ).join('');

  const combosHtml = (liuri.new_combos || []).map(c =>
    `<div class="liunian-combo-warning">
      <strong>${c.friendly_name}</strong>
      <span>${c.warning}</span>
    </div>`
  ).join('');

  const radarHtml = (liuri.dim_scores && STATE.reportData?.life_scores)
    ? renderLiunianRadar(STATE.reportData.life_scores, liuri.dim_scores, 'day-' + liuri.year + '-' + liuri.month + '-' + liuri.day)
    : '';

  const dateStr = `${liuri.year}/${String(liuri.month).padStart(2,'0')}/${String(liuri.day).padStart(2,'0')}`;
  el.innerHTML = `
    <div class="liunian-hero">
      <div class="liunian-hero-top">
        <span class="liunian-year" style="font-size:22px">${dateStr}</span>
        <span class="liunian-gz">${liuri.gz}</span>
      </div>
      <div class="liunian-stars">${liuri.stars} <span class="liunian-star-desc">${liuri.star_desc}</span></div>
      <div class="liunian-label">${liuri.friendly_label}</div>
    </div>
    ${radarHtml}
    <div class="liunian-fields">${fieldsHtml}</div>
    ${combosHtml ? `<div class="liunian-combos">${combosHtml}</div>` : ''}
  `;
}

// ══════════════════════════════════════
// 人物關係
// ══════════════════════════════════════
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
}

const SCENE_LABEL = { love: '感情', friend: '朋友', family: '家人' };

async function doRelationship() {
  if (!STATE.myDayStem) {
    alert('請先完成自己的能量分析');
    return;
  }

  const otherName = document.getElementById('inp-other-name').value.trim() || '對方';
  const year = parseInt(document.getElementById('inp-other-year').value);
  const month = parseInt(document.getElementById('inp-other-month').value);
  const day = parseInt(document.getElementById('inp-other-day').value);

  const resultEl = document.getElementById('people-result');
  resultEl.innerHTML = `<div style="text-align:center;padding:30px;color:var(--text2);font-size:13px">分析中...</div>`;

  try {
    const dmRes = await fetch('/api/daymaster', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year, month, day }),
    });
    const dmJson = await dmRes.json();
    if (!dmJson.success) throw new Error(dmJson.error);

    const otherDayStem = dmJson.data.day_stem;

    const relRes = await fetch('/api/relationship', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        my_day_stem: STATE.myDayStem,
        other_day_stem: otherDayStem,
        scene: STATE.scene,
      }),
    });
    const relJson = await relRes.json();
    if (!relJson.success) throw new Error(relJson.error);

    renderRelationship(relJson.data, otherName);
  } catch (e) {
    resultEl.innerHTML = `<div style="text-align:center;padding:30px;color:var(--coral);font-size:13px">分析失敗：${e.message}</div>`;
  }
}

function renderRelationship(data, otherName) {
  const myName = STATE.reportData?.basic?.name || '你';
  const he = data.he_to_me;
  const me = data.me_to_him;
  const sceneText = SCENE_LABEL[STATE.scene] || '';

  const card = (title, label, core, desc, color) => `
    <div class="rel-card" style="border-color:${color}44">
      <div class="rel-card-header">
        <span class="rel-card-title" style="color:${color}">${title}</span>
      </div>
      <div class="rel-card-label">${label}</div>
      <div class="rel-card-core">${core}</div>
      <div class="rel-card-desc">${desc}</div>
    </div>`;

  document.getElementById('people-result').innerHTML = `
    <div class="rel-result-wrap">
      <div class="rel-header">
        <span class="rel-header-name">${myName}</span>
        <span class="rel-header-x">×</span>
        <span class="rel-header-name">${otherName}</span>
      </div>
      ${card(`${otherName}在你眼中`, he.label, he.core, he.desc, '#ff7fb0')}
      ${card(`你在${otherName}眼中`, me.label, me.core, me.desc, '#6cc1ff')}
    </div>`;
}

// ══════════════════════════════════════
// 初始化
// ══════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  initForm();
  initPeopleForm();
});