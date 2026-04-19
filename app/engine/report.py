import datetime
from app.engine.paipan import paipan, paipan_simple, get_shishen, ELEM_RELATIONS, STEM_ELEM, get_liunian, get_liuyue, get_liuri
from app.knowledge.base import (
    DAYMASTER_DESC, MONTH_BRANCH_DESC,
    KU_DESC, MA_DESC, HUA_DESC,
    SHISHEN_DESC, LIUNIAN_BASE_SCORE, LIUNIAN_DESC, LIUNIAN_DIM_SCORE,
    LOVE_LABEL_FOR_ME, LOVE_LABEL_FOR_HIM,
    FRIEND_LABEL_FOR_ME, FAMILY_LABEL_FOR_ME,
    LIUHE_DESC, LIUCHONG_DESC, LIUHAI_DESC,
    SANHE_JU_DESC, ZIXING_DESC,
    PILLAR_COMBOS, calc_star_rating,
    SHISHEN_FRIENDLY, BRANCH_RELATION_FRIENDLY,
    STRONG_WEAK_FRIENDLY,
)

# 柱位順序
PILLAR_ORDER = ['年支', '月支', '日支', '時支']
PILLAR_BRANCH_KEY = {
    '年支': '年柱', '月支': '月柱', '日支': '日柱', '時支': '時柱'
}

# 柱位配對 → 影響面向 + 情境說明
PILLAR_PAIR_CONTEXT = {
    ('年支', '月支'): {'dims': ['家庭'], 'story': '你的長輩與你自身'},
    ('年支', '日支'): {'dims': ['家庭', '感情'], 'story': '你的長輩與你的另一半'},
    ('年支', '時支'): {'dims': ['家庭', '人際'], 'story': '你的長輩與你的友人'},
    ('月支', '日支'): {'dims': ['感情'], 'story': '你自身與你的另一半'},
    ('月支', '時支'): {'dims': ['人際'], 'story': '你自身與你的友人'},
    ('日支', '時支'): {'dims': ['感情', '人際'], 'story': '你的另一半與你的友人'},
}

def generate_report(year, month, day, shichen, gender, name=''):
    """生成完整命盤報告"""
    data = paipan(year, month, day, shichen, gender, name)

    today = datetime.date.today()
    life_scores = _life_scores(data)
    report = {
        'basic': _basic_info(data),
        'life_scores': life_scores,
        'summary': _summary(data),
        'personality': _personality(data),
        'elements': _elements(data),
        'ku_ma_hua': _ku_ma_hua(data),
        'shishen': _shishen(data),
        'branch_relations': _branch_relations(data),
        'special_combos': data['特殊組合'],
        'health': _health(data),
        'liunian': {
            'current': _liunian(data, today.year, life_scores),
            'preview': _liunian_preview(data, today.year, 5, life_scores),
        },
        'liuyue': _liuyue_card(data, today.year, today.month, life_scores),
        'liuri': _liuri_card(data, today.year, today.month, today.day, life_scores),
        'raw': data,
    }
    return report


# ══════════════════════════════════════
# 流年運勢組裝（PRD §4.4, §5.4）
# ══════════════════════════════════════
def _liunian(data, target_year, life_scores=None):
    """組裝指定年的流年完整卡片資料"""
    day_stem = data['日主']
    is_strong = (data['身強身弱'] == '身強')
    base_ss = [s for s in [
        data['十神'].get('年柱'),
        data['十神'].get('月柱'),
        data['十神'].get('時柱'),
    ] if s]

    if life_scores is None:
        life_scores = _life_scores(data)

    ln = get_liunian(target_year, day_stem, base_ss, is_strong)
    ss = ln['shishen']
    desc = LIUNIAN_DESC.get(ss, {})
    rating = calc_star_rating(
        ss,
        is_strong,
        [c['name'] for c in ln['new_combos']],
        ln['is_good_luck'],
    )

    dim_scores = _fortune_dim_scores(ss, ln['is_good_luck'], life_scores, 1.0)

    return {
        'year': ln['year'],
        'gz': ln['gz'],
        'shishen': ss,
        'friendly_label': SHISHEN_FRIENDLY.get(ss, ''),
        'stars': rating['stars'],
        'score': rating['score'],
        'star_desc': rating['desc'],
        'overall': desc.get('overall', ''),
        'love':    desc.get('love', ''),
        'career':  desc.get('career', ''),
        'health':  desc.get('health', ''),
        'money':   desc.get('money', ''),
        'family':  desc.get('family', ''),
        'dim_scores': dim_scores,
        'new_combos': [
            {'friendly_name': c.get('friendly_name', ''), 'warning': c.get('warning', '')}
            for c in ln['new_combos']
        ],
    }


def _liunian_preview(data, start_year, count=5, life_scores=None):
    """近 count 年完整資料（前端 preview + 點擊展開共用同一份）"""
    if life_scores is None:
        life_scores = _life_scores(data)
    return [_liunian(data, y, life_scores) for y in range(start_year, start_year + count)]


def _fortune_dim_scores(ss, is_good_luck, life_scores, scale=1.0):
    """計算流年/流月/流日的六面向分數"""
    deltas = LIUNIAN_DIM_SCORE.get(ss, {})
    luck_bonus = 5 * scale if is_good_luck else 0
    dims = ['感情', '事業', '金錢', '健康', '人際', '家庭']
    return {
        d: max(15, min(95, int(life_scores.get(d, 50) + deltas.get(d, 0) * scale + luck_bonus)))
        for d in dims
    }


def _liuyue_card(data, year, month, life_scores=None):
    """組裝當月流月卡片資料"""
    day_stem = data['日主']
    is_strong = (data['身強身弱'] == '身強')
    base_ss = [s for s in [
        data['十神'].get('年柱'),
        data['十神'].get('月柱'),
        data['十神'].get('時柱'),
    ] if s]

    if life_scores is None:
        life_scores = _life_scores(data)

    ln = get_liuyue(year, month, day_stem, base_ss, is_strong)
    ss = ln['shishen']
    desc = LIUNIAN_DESC.get(ss, {})
    rating = calc_star_rating(
        ss, is_strong,
        [c['name'] for c in ln['new_combos']],
        ln['is_good_luck'],
    )

    return {
        'year': year,
        'month': month,
        'gz': ln['gz'],
        'shishen': ss,
        'friendly_label': SHISHEN_FRIENDLY.get(ss, ''),
        'stars': rating['stars'],
        'score': rating['score'],
        'star_desc': rating['desc'],
        'overall': desc.get('overall', ''),
        'love':    desc.get('love', ''),
        'career':  desc.get('career', ''),
        'health':  desc.get('health', ''),
        'money':   desc.get('money', ''),
        'family':  desc.get('family', ''),
        'dim_scores': _fortune_dim_scores(ss, ln['is_good_luck'], life_scores, 0.5),
        'new_combos': [
            {'friendly_name': c.get('friendly_name', ''), 'warning': c.get('warning', '')}
            for c in ln['new_combos']
        ],
    }


def _liuri_card(data, year, month, day, life_scores=None):
    """組裝當日流日卡片資料"""
    day_stem = data['日主']
    is_strong = (data['身強身弱'] == '身強')
    base_ss = [s for s in [
        data['十神'].get('年柱'),
        data['十神'].get('月柱'),
        data['十神'].get('時柱'),
    ] if s]

    if life_scores is None:
        life_scores = _life_scores(data)

    ln = get_liuri(year, month, day, day_stem, base_ss, is_strong)
    ss = ln['shishen']
    desc = LIUNIAN_DESC.get(ss, {})
    rating = calc_star_rating(
        ss, is_strong,
        [c['name'] for c in ln['new_combos']],
        ln['is_good_luck'],
    )

    return {
        'year': year,
        'month': month,
        'day': day,
        'gz': ln['gz'],
        'shishen': ss,
        'friendly_label': SHISHEN_FRIENDLY.get(ss, ''),
        'stars': rating['stars'],
        'score': rating['score'],
        'star_desc': rating['desc'],
        'overall': desc.get('overall', ''),
        'love':    desc.get('love', ''),
        'career':  desc.get('career', ''),
        'health':  desc.get('health', ''),
        'money':   desc.get('money', ''),
        'family':  desc.get('family', ''),
        'dim_scores': _fortune_dim_scores(ss, ln['is_good_luck'], life_scores, 0.25),
        'new_combos': [
            {'friendly_name': c.get('friendly_name', ''), 'warning': c.get('warning', '')}
            for c in ln['new_combos']
        ],
    }


def _life_scores(data):
    """計算六個人生面向的先天能量分數 (0-100)"""
    is_strong = (data['身強身弱'] == '身強')
    kmh = data['庫馬花']
    shishen = data['十神']
    branch_rels = data['地支關係']
    special_combos = [c['name'] for c in data['特殊組合']]
    elements_pct = data['五行']['percent']
    pillars = data['四柱']

    year_ss  = shishen.get('年柱', '')
    month_ss = shishen.get('月柱', '')
    hour_ss  = shishen.get('時柱', '')
    all_ss   = [s for s in [year_ss, month_ss, hour_ss] if s]

    ma  = kmh['馬']
    hua = kmh['花']
    ku  = kmh['庫']

    rel_types = [r['type'] for r in branch_rels]
    has_liuhe   = '六合' in rel_types
    has_liuchong = '六衝' in rel_types
    has_liuhai  = '六害' in rel_types
    has_sanhe   = '三合' in rel_types
    has_zixing  = '自刑' in rel_types

    # 財庫是否被衝（辰戌衝 / 丑未衝）
    cai_ku_chong = any(
        r['type'] == '六衝' and set(r.get('branches', [])) in [{'辰','戌'}, {'丑','未'}]
        for r in branch_rels
    )

    MA_BONUS  = [0, 15, 22, 15,  8]
    HUA_BONUS = [0, 18, 28, 22, 12]
    KU_BONUS  = [0, 22, 32, 18,  8]

    def clamp(v): return max(25, min(92, int(v)))

    # ── 感情 ──
    ganqing = 50
    ganqing += HUA_BONUS[hua]
    if month_ss in ('正財', '正官', '食神'): ganqing += 15
    elif month_ss in ('偏財',):             ganqing += 8
    elif month_ss in ('七殺', '傷官'):      ganqing -= 8
    elif month_ss in ('劫財',):            ganqing -= 5
    if has_liuhe:  ganqing += 8
    if has_liuchong: ganqing -= 6
    if has_liuhai: ganqing -= 6
    if '劫財奪正財' in special_combos: ganqing -= 10

    # ── 事業 ──
    shiye = 52
    shiye += MA_BONUS[ma]
    if month_ss in ('正官', '七殺'):         shiye += 16
    elif month_ss in ('偏財', '食神'):       shiye += 12
    elif month_ss in ('正財',):             shiye += 8
    elif month_ss in ('傷官',):             shiye += 5
    elif month_ss in ('劫財',):            shiye -= 5
    if is_strong: shiye += 8
    if hour_ss in ('正官', '食神', '偏財'):  shiye += 8
    elif hour_ss in ('七殺',):              shiye += 5
    if '傷官見官' in special_combos: shiye -= 12

    # ── 金錢 ──
    jinqian = 48
    jinqian += KU_BONUS[ku]
    if '正財' in all_ss: jinqian += 12
    if '偏財' in all_ss: jinqian += 8
    if cai_ku_chong: jinqian -= 14
    if '比肩奪偏財' in special_combos: jinqian -= 8
    if '劫財奪正財' in special_combos: jinqian -= 8

    # ── 健康 ──
    jiankang = 68
    if not is_strong: jiankang -= 10
    max_elem_pct = max(elements_pct.values()) if elements_pct else 0
    if max_elem_pct >= 50:   jiankang -= 12
    elif max_elem_pct >= 38: jiankang -= 6
    if sum(1 for v in elements_pct.values() if v == 0) >= 2: jiankang -= 6
    if '梟印奪食' in special_combos: jiankang -= 10
    if has_zixing: jiankang -= 8

    # ── 人際 ──
    renji = 50
    renji += HUA_BONUS[hua]
    if month_ss in ('比肩', '劫財'):   renji += 12
    elif month_ss in ('食神', '傷官'): renji += 8
    elif month_ss in ('七殺',):        renji -= 8
    if has_sanhe:  renji += 6
    if has_liuhe:  renji += 5
    if has_liuhai: renji -= 8
    if has_zixing: renji -= 8

    # ── 家庭 ──
    jiating = 58
    if year_ss in ('正印', '偏印', '食神', '正官'): jiating += 15
    elif year_ss in ('比肩', '劫財'):               jiating += 6
    elif year_ss in ('七殺', '傷官'):               jiating -= 10
    if is_strong: jiating += 5
    if has_zixing: jiating -= 10
    year_branch = pillars.get('年柱', {}).get('地支', '')
    for r in branch_rels:
        if year_branch in r.get('branches', ()):
            if r['type'] == '六衝': jiating -= 8
            elif r['type'] == '六合': jiating += 6

    return {
        '感情': clamp(ganqing),
        '事業': clamp(shiye),
        '金錢': clamp(jinqian),
        '健康': clamp(jiankang),
        '人際': clamp(renji),
        '家庭': clamp(jiating),
    }

def _basic_info(data):
    dm = data['日主']
    dm_symbol = DAYMASTER_DESC.get(dm, {}).get('symbol', '')
    sw = data['身強身弱']
    return {
        'name': data['name'],
        'gender': data['gender'],
        'birthday': data['birthday'],
        'shichen': data['shichen'],
        'day_stem': dm,
        'strong_weak': sw,
        # ── 友善顯示欄位（前端用；不含八字術語）──
        'day_stem_label': f"{dm_symbol}系 · 核心能量" if dm_symbol else '核心能量',
        'strong_weak_label': STRONG_WEAK_FRIENDLY.get(sw, sw),
        'pillars': data['四柱'],
    }

def _summary(data):
    """綜合總覽（白話化，不出現八字術語）"""
    dm = data['日主']
    dm_info = DAYMASTER_DESC.get(dm, {})
    mb = data['四柱']['月柱']['地支']
    mb_info = MONTH_BRANCH_DESC.get(mb, {})
    sw = data['身強身弱']
    sw_label = STRONG_WEAK_FRIENDLY.get(sw, sw)
    kmh = data['庫馬花']

    text = (
        f"你的核心能量像「{dm_info.get('symbol', '')}」，{dm_info.get('desc', '')} "
        f"內在個性則像「{mb_info.get('symbol', '')}」，{mb_info.get('desc', '')} "
        f"在行動力上，你的頻率有 {kmh['馬']} 段波動，{MA_DESC.get(kmh['馬'], '')}；"
        f"人際緣分上，有 {kmh['花']} 段共鳴，{HUA_DESC.get(kmh['花'], '')}；"
        f"理財能力上，有 {kmh['庫']} 段沉澱，{KU_DESC.get(kmh['庫'], '')}。"
        f"整體能量狀態為「{sw_label}」。"
    )
    return text

def _personality(data):
    """性格分析"""
    dm = data['日主']
    mb = data['四柱']['月柱']['地支']
    dm_info = DAYMASTER_DESC.get(dm, {})
    mb_info = MONTH_BRANCH_DESC.get(mb, {})
    sw = data['身強身弱']

    return {
        'outer': {
            'title': f"{dm_info.get('symbol', '')}型人格（外在）",
            'traits': dm_info.get('traits', ''),
            'strength': dm_info.get('strength', ''),
            'challenge': dm_info.get('challenge', ''),
            'advice': dm_info.get('advice', ''),
            'desc': dm_info.get('desc', ''),
        },
        'inner': {
            'title': f"{mb_info.get('symbol', '')}型人格（內在）",
            'traits': mb_info.get('traits', ''),
            'strength': mb_info.get('strength', ''),
            'challenge': mb_info.get('challenge', ''),
            'desc': mb_info.get('desc', ''),
        },
        'strong_weak': sw,
        'strong_weak_label': STRONG_WEAK_FRIENDLY.get(sw, sw),
        'strong_weak_note': '你的能量場較強勢，做事自帶氣場，但要注意不要讓貴人溜走' if sw == '身強' else '你的能量場較柔韌，更容易得到貴人幫助，善用這個優勢',
    }

def _elements(data):
    """五行分析"""
    wuxing = data['五行']
    count = wuxing['count']
    pct = wuxing['percent']

    strongest = max(count, key=count.get)
    weakest = min(count, key=count.get)

    notes = []
    for elem, cnt in count.items():
        total = sum(count.values())
        p = cnt / total * 100
        if p >= 35:
            notes.append(f"{elem}行偏強（{pct[elem]}%），能量過旺需要平衡")
        elif p <= 10:
            notes.append(f"{elem}行偏弱（{pct[elem]}%），這個面向的能量需要補強")

    return {
        'count': count,
        'percent': pct,
        'strongest': strongest,
        'weakest': weakest,
        'notes': notes,
    }

def _ku_ma_hua(data):
    """庫馬花分析"""
    kmh = data['庫馬花']
    return {
        '馬': {'count': kmh['馬'], 'desc': MA_DESC.get(kmh['馬'], '')},
        '花': {'count': kmh['花'], 'desc': HUA_DESC.get(kmh['花'], '')},
        '庫': {'count': kmh['庫'], 'desc': KU_DESC.get(kmh['庫'], '')},
    }

def _shishen(data):
    """十神分析"""
    ss = data['十神']
    dm = data['日主']
    sw = data['身強身弱']
    is_strong = (sw == '身強')
    result = {}

    pillar_names = {'年柱': '原生家庭時期（1-16歲）', '月柱': '求學成長時期（17-32歲）', '時柱': '創業老年時期（49歲後）'}

    for pillar, shishen in ss.items():
        if not shishen:
            continue
        desc = SHISHEN_DESC.get(shishen, {})
        result[pillar] = {
            'shishen': shishen,
            'friendly_label': SHISHEN_FRIENDLY.get(shishen, ''),
            'period': pillar_names.get(pillar, ''),
            'core': desc.get('core', ''),
            'money': desc.get('money', ''),
            'love': desc.get('love', ''),
            'career': desc.get('career', ''),
            'health': desc.get('health', ''),
            'interpersonal': desc.get('interpersonal', ''),
            'advice': desc.get('advice', ''),
        }

        # 能量強弱交叉影響（白話化，不出現「身強/身弱/十神名」）
        cross_note = ''
        if shishen == '正財':
            cross_note = '能量強勢的你很會賺錢，進帳穩定' if is_strong else '注意賺了錢卻花不到，要提早規劃'
        elif shishen == '正印':
            cross_note = '能量強勢的你容易把貴人推開，要學會接受幫助' if is_strong else '能量柔韌的你貴人運很好，想做什麼都有人幫'
        elif shishen == '偏印':
            cross_note = '能量強勢的你一定會有小人，要多留意' if is_strong else '能量柔韌的你小人跟貴人各半，要懂得分辨'
        elif shishen == '七殺':
            cross_note = '' if is_strong else '能量柔韌又遇到規範挑戰，容易犯小人，要特別注意'
        elif shishen == '正官':
            cross_note = '能量強勢的你能撐起規範場合的氣場，事業運強' if is_strong else '能量柔韌的你較難撐起正式場合的氣場，身體也要注意'

        if cross_note:
            result[pillar]['cross_note'] = cross_note

    return result

def _branch_relations(data):
    """地支關係分析"""
    relations = data['地支關係']
    pillars = data['四柱']

    branch_to_pillar = {
        pillars['年柱']['地支']: '年支',
        pillars['月柱']['地支']: '月支',
        pillars['日柱']['地支']: '日支',
        pillars['時柱']['地支']: '時支',
    }

    results = []
    for rel in relations:
        rel_type = rel['type']
        branches = rel['branches']

        if rel_type == '自刑':
            results.append({
                'type': '自刑',
                'friendly_type': BRANCH_RELATION_FRIENDLY.get('自刑', '內耗警訊'),
                'dims': ['健康', '人際'],
                'story': '',
                'desc': ZIXING_DESC,
                'summary': ZIXING_DESC,
            })
            continue

        b1, b2 = branches[0], branches[1]
        p1 = branch_to_pillar.get(b1, '')
        p2 = branch_to_pillar.get(b2, '')

        # 找對應人物
        combo_key = tuple(sorted([p1, p2], key=lambda x: PILLAR_ORDER.index(x) if x in PILLAR_ORDER else 99))
        people = PILLAR_COMBOS.get(combo_key, ('', ''))

        # 取關係描述
        pair = frozenset([b1, b2])
        if rel_type == '六合':
            rel_desc = LIUHE_DESC.get(pair, '')
        elif rel_type == '六衝':
            rel_desc = LIUCHONG_DESC.get(pair, '')
        elif rel_type == '六害':
            rel_desc = LIUHAI_DESC.get(pair, '')
        elif rel_type in ('三合', '半合'):
            ju = rel.get('ju', '')
            rel_desc = SANHE_JU_DESC.get(ju, {}).get(rel_type, '')
        else:
            rel_desc = ''

        pair_ctx = PILLAR_PAIR_CONTEXT.get(combo_key, {})
        dims = pair_ctx.get('dims', [])
        story = pair_ctx.get('story', '')

        # 根據關係類型組情境句
        rel_qualifier = {
            '六合': '天生有緣，',
            '六衝': '能量對沖，',
            '六害': '能量消耗，',
            '三合': '頻率共鳴，',
            '半合': '半途共鳴，',
        }.get(rel_type, '')

        summary = f"{story}：{rel_qualifier}{rel_desc}" if story else rel_desc

        results.append({
            'type': rel_type,
            'friendly_type': BRANCH_RELATION_FRIENDLY.get(rel_type, rel_type),
            'branches': branches,
            'pillars': (p1, p2),
            'people': people,
            'dims': dims,
            'story': story,
            'desc': rel_desc,
            'summary': summary,
        })

    return results

def _health(data):
    """健康分析"""
    dm = data['日主']
    mb = data['四柱']['月柱']['地支']
    sw = data['身強身弱']
    dm_info = DAYMASTER_DESC.get(dm, {})
    mb_info = MONTH_BRANCH_DESC.get(mb, {})

    return {
        'congenital_organ': dm_info.get('organ', ''),
        'congenital_body': dm_info.get('body', ''),
        'acquired_organ': mb_info.get('organ', ''),
        'strong_weak': sw,
        'strong_weak_label': STRONG_WEAK_FRIENDLY.get(sw, sw),
        'desc': (
            f"先天需要注意「{dm_info.get('organ', '')}」與「{dm_info.get('body', '')}」部位，"
            f"後天需要留意「{mb_info.get('organ', '')}」的保養。"
            f"{'能量強勢的你體力較好，但不代表可以過度消耗。' if sw == '身強' else '能量柔韌的你體力較弱，更需要注意作息與保養。'}"
        )
    }

# ── 人物清單：關係標籤 ──────────────────────────
def get_relationship_label(my_day_stem, other_day_stem, scene='love'):
    """
    計算兩個人之間的關係標籤
    my_day_stem: 我的日主
    other_day_stem: 對方的日主
    scene: 'love' / 'friend' / 'family'
    """
    # 他對我的十神
    ss_for_me = get_shishen(my_day_stem, other_day_stem)
    # 我對他的十神
    ss_for_him = get_shishen(other_day_stem, my_day_stem)

    if scene == 'love':
        label_for_me = LOVE_LABEL_FOR_ME.get(ss_for_me, {})
        label_for_him = LOVE_LABEL_FOR_HIM.get(ss_for_him, {})
    elif scene == 'friend':
        label_for_me = FRIEND_LABEL_FOR_ME.get(ss_for_me, {})
        label_for_him = FRIEND_LABEL_FOR_ME.get(ss_for_him, {})
    elif scene == 'family':
        label_for_me = FAMILY_LABEL_FOR_ME.get(ss_for_me, {})
        label_for_him = FAMILY_LABEL_FOR_ME.get(ss_for_him, {})
    else:
        label_for_me = {}
        label_for_him = {}

    return {
        'my_day_stem': my_day_stem,
        'other_day_stem': other_day_stem,
        'he_to_me': {
            'shishen': ss_for_me,
            'label': label_for_me.get('label', ''),
            'core': label_for_me.get('core', ''),
            'desc': label_for_me.get('desc', ''),
        },
        'me_to_him': {
            'shishen': ss_for_him,
            'label': label_for_him.get('label', ''),
            'core': label_for_him.get('core', ''),
            'desc': label_for_him.get('desc', ''),
        },
    }