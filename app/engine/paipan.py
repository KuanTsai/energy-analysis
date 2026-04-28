import datetime
import cnlunar

# ══════════════════════════════════════
# 天干地支基礎資料
# ══════════════════════════════════════
STEMS = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸']
BRANCHES = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']

STEM_ELEM = {
    '甲':'木','乙':'木','丙':'火','丁':'火','戊':'土',
    '己':'土','庚':'金','辛':'金','壬':'水','癸':'水'
}

BRANCH_ELEM = {
    '子':'水','丑':'土','寅':'木','卯':'木','辰':'土',
    '巳':'火','午':'火','未':'土','申':'金','酉':'金','戌':'土','亥':'水'
}

# 季節對應（身強身弱用）
BRANCH_SEASON = {
    '寅':'春','卯':'春','辰':'春',
    '巳':'夏','午':'夏','未':'夏',
    '申':'秋','酉':'秋','戌':'秋',
    '亥':'冬','子':'冬','丑':'冬'
}

# 時辰對應小時
HOUR_TO_BRANCH = {
    23:'子', 0:'子', 1:'丑', 2:'丑', 3:'寅', 4:'寅',
    5:'卯', 6:'卯', 7:'辰', 8:'辰', 9:'巳', 10:'巳',
    11:'午', 12:'午', 13:'未', 14:'未', 15:'申', 16:'申',
    17:'酉', 18:'酉', 19:'戌', 20:'戌', 21:'亥', 22:'亥'
}

SHICHEN_TO_HOUR = {
    '子':23, '丑':1, '寅':3, '卯':5, '辰':7, '巳':9,
    '午':11, '未':13, '申':15, '酉':17, '戌':19, '亥':21
}

# ══════════════════════════════════════
# 十神計算
# ══════════════════════════════════════
# 五行生剋關係
ELEM_RELATIONS = {
    '木': {'同我':'木', '我生':'火', '我剋':'土', '剋我':'金', '生我':'水'},
    '火': {'同我':'火', '我生':'土', '我剋':'金', '剋我':'水', '生我':'木'},
    '土': {'同我':'土', '我生':'金', '我剋':'水', '剋我':'木', '生我':'火'},
    '金': {'同我':'金', '我生':'水', '我剋':'木', '剋我':'火', '生我':'土'},
    '水': {'同我':'水', '我生':'木', '我剋':'火', '剋我':'土', '生我':'金'},
}

# 陰陽
STEM_YIN_YANG = {
    '甲':'陽','乙':'陰','丙':'陽','丁':'陰','戊':'陽',
    '己':'陰','庚':'陽','辛':'陰','壬':'陽','癸':'陰'
}

def get_shishen(day_stem, other_stem):
    """計算兩個天干之間的十神關係（以day_stem為日主）"""
    day_elem = STEM_ELEM[day_stem]
    other_elem = STEM_ELEM[other_stem]
    day_yy = STEM_YIN_YANG[day_stem]
    other_yy = STEM_YIN_YANG[other_stem]
    same_yy = (day_yy == other_yy)

    relations = ELEM_RELATIONS[day_elem]

    if other_elem == relations['同我']:
        return '比肩' if same_yy else '劫財'
    elif other_elem == relations['我生']:
        return '食神' if same_yy else '傷官'
    elif other_elem == relations['我剋']:
        return '偏財' if same_yy else '正財'
    elif other_elem == relations['剋我']:
        return '七殺' if same_yy else '正官'
    elif other_elem == relations['生我']:
        return '偏印' if same_yy else '正印'
    return None

# ══════════════════════════════════════
# 身強身弱判斷
# ══════════════════════════════════════
# 各日主在各季節的強弱（True=身強, False=身弱）
# 依據：生我、同我為身強；我生、我剋、剋我為身弱
STRONG_WEAK_TABLE = {
    # ○生我/同我→身強(True)  ●我生/我剋/剋我→身弱(False)
    # 地支無土論：土無本季，戊己僅夏強、庚辛僅秋強
    '甲': {'春':True,  '夏':False, '秋':False, '冬':True},   # 木: 春同我, 冬生我
    '乙': {'春':True,  '夏':False, '秋':False, '冬':True},
    '丙': {'春':True,  '夏':True,  '秋':False, '冬':False},  # 火: 春生我, 夏同我
    '丁': {'春':True,  '夏':True,  '秋':False, '冬':False},
    '戊': {'春':False, '夏':True,  '秋':False, '冬':False},  # 土: 夏生我; 秋=我生→弱
    '己': {'春':False, '夏':True,  '秋':False, '冬':False},
    '庚': {'春':False, '夏':False, '秋':True,  '冬':False},  # 金: 秋同我; 冬=我生→弱
    '辛': {'春':False, '夏':False, '秋':True,  '冬':False},
    '壬': {'春':False, '夏':False, '秋':True,  '冬':True},   # 水: 秋生我, 冬同我
    '癸': {'春':False, '夏':False, '秋':True,  '冬':True},
}

def get_strong_weak(day_stem, month_branch):
    """判斷身強身弱"""
    season = BRANCH_SEASON.get(month_branch)
    if not season:
        return None
    return STRONG_WEAK_TABLE[day_stem][season]

# ══════════════════════════════════════
# 庫馬花計算
# ══════════════════════════════════════
MA_BRANCHES = {'寅', '申', '巳', '亥'}
HUA_BRANCHES = {'子', '午', '卯', '酉'}
KU_BRANCHES  = {'辰', '戌', '丑', '未'}

def get_ku_ma_hua(branches):
    """計算四柱地支的庫馬花數量"""
    ma  = sum(1 for b in branches if b in MA_BRANCHES)
    hua = sum(1 for b in branches if b in HUA_BRANCHES)
    ku  = sum(1 for b in branches if b in KU_BRANCHES)
    return {'馬': ma, '花': hua, '庫': ku}

# ══════════════════════════════════════
# 地支關係判斷
# ══════════════════════════════════════
LIUHE = {frozenset(['子','丑']), frozenset(['寅','亥']), frozenset(['卯','戌']),
          frozenset(['辰','酉']), frozenset(['巳','申']), frozenset(['午','未'])}

LIUCHONG = {frozenset(['子','午']), frozenset(['丑','未']), frozenset(['寅','申']),
            frozenset(['卯','酉']), frozenset(['辰','戌']), frozenset(['巳','亥'])}

LIUHAI = {frozenset(['子','未']), frozenset(['丑','午']), frozenset(['寅','巳']),
          frozenset(['卯','辰']), frozenset(['申','亥']), frozenset(['酉','戌'])}

SANHEJUS = [
    ({'申','子','辰'}, '水局'),
    ({'寅','午','戌'}, '火局'),
    ({'巳','酉','丑'}, '金局'),
    ({'亥','卯','未'}, '木局'),
]

ZIXING = {'辰', '午', '酉', '亥'}  # 自刑

def get_branch_relations(branches):
    """分析四柱地支之間的所有關係"""
    results = []
    branch_list = list(branches)
    n = len(branch_list)

    for i in range(n):
        for j in range(i+1, n):
            b1, b2 = branch_list[i], branch_list[j]
            pair = frozenset([b1, b2])

            if pair in LIUHE:
                results.append({'type':'六合', 'branches':(b1,b2)})
            if pair in LIUCHONG:
                results.append({'type':'六衝', 'branches':(b1,b2)})
            if pair in LIUHAI:
                results.append({'type':'六害', 'branches':(b1,b2)})

    # 三合／半合
    branch_set = set(branch_list)
    for ju_set, ju_name in SANHEJUS:
        matched = branch_set & ju_set
        if len(matched) == 3:
            results.append({'type':'三合', 'ju':ju_name, 'branches':tuple(matched)})
        elif len(matched) == 2:
            results.append({'type':'半合', 'ju':ju_name, 'branches':tuple(matched)})

    # 自刑
    seen_zixing = set()
    for b in branch_list:
        if b in ZIXING and branch_list.count(b) >= 2 and b not in seen_zixing:
            seen_zixing.add(b)
            results.append({'type':'自刑', 'branches':(b, b)})

    return results

# ══════════════════════════════════════
# 五行統計
# ══════════════════════════════════════
def get_wuxing(stems, branches):
    """統計八字的五行分佈"""
    count = {'木':0, '火':0, '土':0, '金':0, '水':0}
    for s in stems:
        if s:
            count[STEM_ELEM[s]] += 1
    for b in branches:
        if b:
            count[BRANCH_ELEM[b]] += 1
    total = sum(count.values())
    pct = {k: round(v/total*100) for k,v in count.items()} if total else {}
    return {'count': count, 'percent': pct}

# ══════════════════════════════════════
# 特殊組合判斷
# ══════════════════════════════════════
def get_special_combos(shishen_list):
    """判斷命盤中有沒有特殊十神組合

    name 為內部代號（保留術語以利計算），friendly_name 是前端顯示用的白話名。
    """
    from app.knowledge.base import SPECIAL_COMBO_FRIENDLY

    combos = []
    ss_set = set(shishen_list)

    if '傷官' in ss_set and '正官' in ss_set:
        combos.append({
            'name': '傷官見官',
            'warning': '行事要低調，不要做出頭鳥，升遷機會不一定是好事，小心無妄之災'
        })
    if '比肩' in ss_set and '偏財' in ss_set:
        combos.append({
            'name': '比肩奪偏財',
            'warning': '注意大筆錢財流失、父親或家中男性長輩的健康，男性要小心感情上被算計'
        })
    if '劫財' in ss_set and '正財' in ss_set:
        combos.append({
            'name': '劫財奪正財',
            'warning': '工作上要低調行事，客戶資源容易被搶，男女都要注意感情不順與身體健康'
        })
    if '偏印' in ss_set and '食神' in ss_set:
        combos.append({
            'name': '梟印奪食',
            'warning': '小心小人出動、意外血光，人生容易大起大落，凡事三思而後行'
        })

    # 幫每個 combo 掛上友善名（前端顯示用）
    for c in combos:
        c['friendly_name'] = SPECIAL_COMBO_FRIENDLY.get(c['name'], c['name'])
    return combos

# ══════════════════════════════════════
# 主要排盤函式
# ══════════════════════════════════════
def paipan(year, month, day, shichen, gender, name=''):
    """
    主要排盤函式
    輸入: year, month, day (int), shichen (str, 如'子'), gender ('男'/'女'), name (str)
    輸出: 完整命盤資料 dict
    """
    hour = SHICHEN_TO_HOUR.get(shichen, 11)
    dt = datetime.datetime(year, month, day, hour, 0)

    # 用 cnlunar 取得四柱
    lunar = cnlunar.Lunar(dt, godType='8char')
    year_gz  = lunar.year8Char   # e.g. '甲子'
    month_gz = lunar.month8Char  # e.g. '丙寅'
    day_gz   = lunar.day8Char    # e.g. '壬午'
    hour_gz  = lunar.twohour8Char # e.g. '甲子'

    # 拆出天干地支
    year_stem,  year_branch  = year_gz[0],  year_gz[1]
    month_stem, month_branch = month_gz[0], month_gz[1]
    day_stem,   day_branch   = day_gz[0],   day_gz[1]
    hour_stem,  hour_branch  = hour_gz[0],  hour_gz[1]

    stems    = [year_stem, month_stem, day_stem, hour_stem]
    branches = [year_branch, month_branch, day_branch, hour_branch]

    # 十神（日主對其他三柱天干）
    year_ss  = get_shishen(day_stem, year_stem)
    month_ss = get_shishen(day_stem, month_stem)
    hour_ss  = get_shishen(day_stem, hour_stem)

    # 身強身弱
    is_strong = get_strong_weak(day_stem, month_branch)

    # 庫馬花
    kmh = get_ku_ma_hua(branches)

    # 五行
    wuxing = get_wuxing(stems, branches)

    # 地支關係
    branch_relations = get_branch_relations(branches)

    # 特殊組合
    all_ss = [year_ss, month_ss, hour_ss]
    special_combos = get_special_combos([s for s in all_ss if s])

    return {
        'name': name,
        'gender': gender,
        'birthday': f'{year}/{month:02d}/{day:02d}',
        'shichen': shichen,
        '四柱': {
            '年柱': {'天干': year_stem,  '地支': year_branch,  '干支': year_gz,  '五行干': STEM_ELEM[year_stem],  '五行支': BRANCH_ELEM[year_branch]},
            '月柱': {'天干': month_stem, '地支': month_branch, '干支': month_gz, '五行干': STEM_ELEM[month_stem], '五行支': BRANCH_ELEM[month_branch]},
            '日柱': {'天干': day_stem,   '地支': day_branch,   '干支': day_gz,   '五行干': STEM_ELEM[day_stem],   '五行支': BRANCH_ELEM[day_branch]},
            '時柱': {'天干': hour_stem,  '地支': hour_branch,  '干支': hour_gz,  '五行干': STEM_ELEM[hour_stem],  '五行支': BRANCH_ELEM[hour_branch]},
        },
        '日主': day_stem,
        '十神': {
            '年柱': year_ss,
            '月柱': month_ss,
            '時柱': hour_ss,
        },
        '身強身弱': '身強' if is_strong else '身弱',
        '庫馬花': kmh,
        '五行': wuxing,
        '地支關係': branch_relations,
        '特殊組合': special_combos,
    }

# ══════════════════════════════════════
# 簡化排盤（只取日主，給人物清單用）
# ══════════════════════════════════════
def paipan_simple(year, month, day):
    """
    簡化排盤，只需年月日，回傳日主
    給人物清單功能使用（不需要時辰）
    """
    dt = datetime.datetime(year, month, day, 12, 0)
    lunar = cnlunar.Lunar(dt, godType='8char')
    day_gz = lunar.day8Char
    day_stem = day_gz[0]
    return {
        'day_stem': day_stem,
        'day_elem': STEM_ELEM[day_stem],
        'day_gz': day_gz,
    }

# ══════════════════════════════════════
# 流年運勢 helpers（PRD §4.4, §5.4）
# ══════════════════════════════════════
# 走運判斷集合（§5.4 第二層）
GOOD_LUCK_FOR_STRONG = {'食神', '傷官', '偏財', '正財', '七殺', '正官'}
GOOD_LUCK_FOR_WEAK   = {'正印', '偏印', '比肩', '劫財'}

def get_year_ganzhi(target_year):
    """回傳指定西元年的年柱干支（用 6/15 12:00 取值避開立春邊界）"""
    dt = datetime.datetime(target_year, 6, 15, 12, 0)
    lunar = cnlunar.Lunar(dt, godType='8char')
    return lunar.year8Char  # e.g. '丙午'

def get_liunian(target_year, day_stem, base_shishen_list, is_strong):
    """
    計算指定年的流年基本資料（不含星號／文字，由 report 層組合）
    base_shishen_list: 本命三柱十神（年/月/時，已過濾 None）
    """
    year_gz = get_year_ganzhi(target_year)
    y_stem, y_branch = year_gz[0], year_gz[1]
    ln_ss = get_shishen(day_stem, y_stem)

    # 取本命原有 combos
    base_combos = get_special_combos(base_shishen_list)
    base_names = {c['name'] for c in base_combos}
    # 加上流年十神後再算一次，差集＝新觸發
    all_combos = get_special_combos(base_shishen_list + [ln_ss])
    new_combos = [c for c in all_combos if c['name'] not in base_names]

    # 走運判斷
    good_set = GOOD_LUCK_FOR_STRONG if is_strong else GOOD_LUCK_FOR_WEAK
    is_good_luck = ln_ss in good_set

    return {
        'year': target_year,
        'gz': year_gz,
        'stem': y_stem,
        'branch': y_branch,
        'shishen': ln_ss,
        'new_combos': new_combos,
        'is_good_luck': is_good_luck,
    }


def get_month_ganzhi(year, month):
    """回傳指定年月的月柱干支（用該月 15 日 12:00 避開節氣邊界）"""
    dt = datetime.datetime(year, month, 15, 12, 0)
    lunar = cnlunar.Lunar(dt, godType='8char')
    return lunar.month8Char


def get_day_ganzhi(year, month, day):
    """回傳指定日期的日柱干支"""
    dt = datetime.datetime(year, month, day, 12, 0)
    lunar = cnlunar.Lunar(dt, godType='8char')
    return lunar.day8Char


def get_liuyue(year, month, day_stem, base_shishen_list, is_strong):
    """計算指定月的流月基本資料"""
    month_gz = get_month_ganzhi(year, month)
    m_stem = month_gz[0]
    ln_ss = get_shishen(day_stem, m_stem)

    base_combos = get_special_combos(base_shishen_list)
    base_names = {c['name'] for c in base_combos}
    all_combos = get_special_combos(base_shishen_list + [ln_ss])
    new_combos = [c for c in all_combos if c['name'] not in base_names]

    good_set = GOOD_LUCK_FOR_STRONG if is_strong else GOOD_LUCK_FOR_WEAK
    is_good_luck = ln_ss in good_set

    return {
        'year': year,
        'month': month,
        'gz': month_gz,
        'stem': m_stem,
        'branch': month_gz[1],
        'shishen': ln_ss,
        'new_combos': new_combos,
        'is_good_luck': is_good_luck,
    }


def get_liuri(year, month, day, day_stem, base_shishen_list, is_strong):
    """計算指定日的流日基本資料"""
    day_gz = get_day_ganzhi(year, month, day)
    d_stem = day_gz[0]
    ln_ss = get_shishen(day_stem, d_stem)

    base_combos = get_special_combos(base_shishen_list)
    base_names = {c['name'] for c in base_combos}
    all_combos = get_special_combos(base_shishen_list + [ln_ss])
    new_combos = [c for c in all_combos if c['name'] not in base_names]

    good_set = GOOD_LUCK_FOR_STRONG if is_strong else GOOD_LUCK_FOR_WEAK
    is_good_luck = ln_ss in good_set

    return {
        'year': year,
        'month': month,
        'day': day,
        'gz': day_gz,
        'stem': d_stem,
        'branch': day_gz[1],
        'shishen': ln_ss,
        'new_combos': new_combos,
        'is_good_luck': is_good_luck,
    }