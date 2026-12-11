"""
Convert app/knowledge/base.py to docs/js/knowledge/base.js
One-shot migration helper. Run from repo root.
"""
import sys
import os
import json

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))
from app.knowledge import base


def js(v):
    """Convert a Python value to a JS literal."""
    if isinstance(v, str):
        return json.dumps(v, ensure_ascii=False)
    if isinstance(v, (int, float)):
        return json.dumps(v)
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, dict):
        parts = []
        for k, val in v.items():
            parts.append(f"{js(k)}: {js(val)}")
        return "{" + ", ".join(parts) + "}"
    if isinstance(v, (list, tuple)):
        return "[" + ", ".join(js(x) for x in v) + "]"
    if isinstance(v, frozenset):
        return "[" + ", ".join(js(x) for x in sorted(v)) + "]"
    raise TypeError(f"unknown type: {type(v)}")


def obj(name, d, comment=None):
    out = []
    if comment:
        out.append(f"// {comment}")
    out.append(f"export const {name} = {{")
    for k, v in d.items():
        out.append(f"  {js(str(k))}: {js(v)},")
    out.append("};\n")
    return "\n".join(out)


BRANCHES_ORDER = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']

def pair_dict(name, d, comment=None):
    """For frozenset-keyed dicts of two branches: key by BRANCHES order."""
    out = []
    if comment:
        out.append(f"// {comment}")
    out.append(f"export const {name} = {{")
    for k, v in d.items():
        items = list(k)
        items.sort(key=lambda x: BRANCHES_ORDER.index(x))
        key = "-".join(items)
        out.append(f"  {js(key)}: {js(v)},")
    out.append("};\n")
    return "\n".join(out)


def tuple_dict(name, d, comment=None):
    """For tuple-keyed dicts: serialize as a map keyed by joined tuple."""
    out = []
    if comment:
        out.append(f"// {comment}")
    out.append(f"export const {name} = {{")
    for k, v in d.items():
        if isinstance(k, tuple):
            key = "|".join(str(x) for x in k)
        else:
            key = str(k)
        out.append(f"  {js(key)}: {js(v)},")
    out.append("};\n")
    return "\n".join(out)


def strong_weak_score(name, d, comment=None):
    """For ('比肩', True) keyed dicts."""
    out = []
    if comment:
        out.append(f"// {comment}")
    out.append(f"export const {name} = {{")
    for k, v in d.items():
        ss, strong = k
        key = f"{ss}|{'strong' if strong else 'weak'}"
        out.append(f"  {js(key)}: {js(v)},")
    out.append("};\n")
    return "\n".join(out)


chunks = []
chunks.append("// Auto-generated from app/knowledge/base.py — do not edit by hand.\n")

chunks.append(obj("DAYMASTER_DESC", base.DAYMASTER_DESC, "日主描述"))
chunks.append(obj("MONTH_BRANCH_DESC", base.MONTH_BRANCH_DESC, "月地支描述"))
chunks.append(obj("KU_DESC", base.KU_DESC, "庫描述"))
chunks.append(obj("MA_DESC", base.MA_DESC, "馬描述"))
chunks.append(obj("HUA_DESC", base.HUA_DESC, "花描述"))
chunks.append(obj("SHISHEN_DESC", base.SHISHEN_DESC, "十神描述"))
chunks.append(obj("PILLAR_PEOPLE", base.PILLAR_PEOPLE, "柱位代表人物"))

chunks.append(pair_dict("LIUHE_DESC", base.LIUHE_DESC, "六合"))
chunks.append(pair_dict("LIUCHONG_DESC", base.LIUCHONG_DESC, "六衝"))
chunks.append(pair_dict("LIUHAI_DESC", base.LIUHAI_DESC, "六害"))

chunks.append(obj("SANHE_JU_DESC", base.SANHE_JU_DESC, "三合局"))
chunks.append(f'export const ZIXING_DESC = {js(base.ZIXING_DESC)};\n')

chunks.append(tuple_dict("PILLAR_COMBOS", base.PILLAR_COMBOS, "柱位組合→人物"))

chunks.append(obj("LOVE_LABEL_FOR_ME", base.LOVE_LABEL_FOR_ME, "情侶：他對我"))
chunks.append(obj("LOVE_LABEL_FOR_HIM", base.LOVE_LABEL_FOR_HIM, "情侶：我對他"))
chunks.append(obj("FRIEND_LABEL_FOR_ME", base.FRIEND_LABEL_FOR_ME, "朋友標籤"))
chunks.append(obj("FAMILY_LABEL_FOR_ME", base.FAMILY_LABEL_FOR_ME, "家人標籤"))

chunks.append(strong_weak_score("LIUNIAN_BASE_SCORE", base.LIUNIAN_BASE_SCORE, "流年基礎分"))
chunks.append(obj("SPECIAL_COMBO_SCORE", base.SPECIAL_COMBO_SCORE, "特殊組合扣分"))
chunks.append(obj("LIUNIAN_DIM_SCORE", base.LIUNIAN_DIM_SCORE, "流年六面向 delta"))

chunks.append(obj("SHISHEN_FRIENDLY", base.SHISHEN_FRIENDLY, "十神→白話"))
chunks.append(obj("BRANCH_RELATION_FRIENDLY", base.BRANCH_RELATION_FRIENDLY, "地支關係→白話"))
chunks.append(obj("SPECIAL_COMBO_FRIENDLY", base.SPECIAL_COMBO_FRIENDLY, "特殊組合→白話"))
chunks.append(obj("STRONG_WEAK_FRIENDLY", base.STRONG_WEAK_FRIENDLY, "身強身弱→白話"))

chunks.append(obj("LIUNIAN_DESC", base.LIUNIAN_DESC, "流年六面向文字"))

chunks.append("""
// 流年星號評級
export function calc_star_rating(day_shishen, is_strong, special_combos, is_good_luck) {
  const key = `${day_shishen}|${is_strong ? 'strong' : 'weak'}`;
  const base_score = LIUNIAN_BASE_SCORE[key] ?? 2;
  const bonus = is_good_luck ? 2 : 0;
  const penalty = (special_combos || []).reduce(
    (s, c) => s + (SPECIAL_COMBO_SCORE[c] ?? 0), 0
  );
  let total = base_score + bonus + penalty;
  total = Math.max(1, Math.min(5, Math.round(total)));
  const stars = '⭐'.repeat(total);
  const desc_map = {5:'非常順遂', 4:'整體不錯', 3:'平穩普通', 2:'需要注意', 1:'辛苦的一年'};
  return { score: total, stars, desc: desc_map[total] };
}
""")

out_path = os.path.join(os.path.dirname(__file__), '..', 'js', 'knowledge', 'base.js')
with open(out_path, 'w', encoding='utf-8') as f:
    f.write("\n".join(chunks))
print(f"Wrote {out_path}")
