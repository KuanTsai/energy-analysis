from flask import Blueprint, request, jsonify
from app.engine.report import generate_report, get_relationship_label
from app.engine.paipan import paipan_simple

api = Blueprint('api', __name__)

# ── 健康檢查 ──────────────────────────
@api.route('/ping', methods=['GET'])
def ping():
    return jsonify({'status': 'ok', 'message': '元氣頻譜 API 運作中'})

# ── 完整命盤報告 ──────────────────────────
@api.route('/report', methods=['POST'])
def report():
    """
    輸入生辰資料，回傳完整命盤報告
    Body: {
        "year": 1990,
        "month": 5,
        "day": 15,
        "shichen": "午",
        "gender": "男",
        "name": "測試"
    }
    """
    data = request.get_json()
    if not data:
        return jsonify({'error': '請提供生辰資料'}), 400

    required = ['year', 'month', 'day', 'shichen', 'gender']
    for field in required:
        if field not in data:
            return jsonify({'error': f'缺少欄位：{field}'}), 400

    try:
        result = generate_report(
            year=int(data['year']),
            month=int(data['month']),
            day=int(data['day']),
            shichen=data['shichen'],
            gender=data['gender'],
            name=data.get('name', ''),
        )
        # 移除 raw data 避免回傳過多資料
        result.pop('raw', None)
        return jsonify({'success': True, 'data': result})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ── 簡化排盤（只取日主，給人物清單用）──────────────────────────
@api.route('/daymaster', methods=['POST'])
def daymaster():
    """
    只需年月日，回傳日主
    Body: {
        "year": 1990,
        "month": 5,
        "day": 15
    }
    """
    data = request.get_json()
    if not data:
        return jsonify({'error': '請提供生辰資料'}), 400

    required = ['year', 'month', 'day']
    for field in required:
        if field not in data:
            return jsonify({'error': f'缺少欄位：{field}'}), 400

    try:
        result = paipan_simple(
            year=int(data['year']),
            month=int(data['month']),
            day=int(data['day']),
        )
        return jsonify({'success': True, 'data': result})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ── 關係標籤 ──────────────────────────
@api.route('/relationship', methods=['POST'])
def relationship():
    """
    輸入兩人日主，回傳關係標籤
    Body: {
        "my_day_stem": "庚",
        "other_day_stem": "甲",
        "scene": "love"  // love / friend / family
    }
    """
    data = request.get_json()
    if not data:
        return jsonify({'error': '請提供資料'}), 400

    required = ['my_day_stem', 'other_day_stem', 'scene']
    for field in required:
        if field not in data:
            return jsonify({'error': f'缺少欄位：{field}'}), 400

    try:
        result = get_relationship_label(
            my_day_stem=data['my_day_stem'],
            other_day_stem=data['other_day_stem'],
            scene=data['scene'],
        )
        return jsonify({'success': True, 'data': result})
    except Exception as e:
        return jsonify({'error': str(e)}), 500