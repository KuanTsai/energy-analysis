# 元氣頻譜 · 專案說明

## 專案概述
這是一個以八字命理為核心知識庫，包裝成「個人能量頻率分析」的 Web App。
不使用任何八字術語對外輸出，所有解讀以白話文呈現。
目標是讓使用者自助查詢基礎命盤，減少老師人工算命的負擔。

## 技術架構
- **後端**：Python + Flask
- **排盤引擎**：cnlunar 套件（處理節氣、天干地支計算）
- **前端**：純 HTML + CSS + JavaScript（手機優先設計）
- **風格**：深色系、金色主調、Noto Serif TC 字體

## 專案結構
```
energy-analysis/
├── app.py                  # Flask 入口
├── app/
│   ├── engine/
│   │   ├── paipan.py       # 排盤引擎（四柱、十神、身強身弱、庫馬花、地支關係）
│   │   └── report.py       # 報告生成器（整合排盤結果與知識庫）
│   ├── knowledge/
│   │   └── base.py         # 知識庫（日主、月地支、十神、標籤系統等所有解讀文字）
│   ├── routes/
│   │   └── api.py          # Flask API 路由
│   ├── templates/
│   │   └── index.html      # 前端主頁面
│   └── static/
│       ├── css/style.css   # 樣式
│       └── js/main.js      # 前端邏輯
├── PRD.md                  # 完整產品規格書
└── requirements.txt
```

## 啟動方式
```bash
venv\Scripts\activate
python app.py
# 瀏覽器開啟 http://127.0.0.1:5000
```

## API 端點
- `GET /api/ping` → 健康檢查
- `POST /api/report` → 完整命盤報告（需要 year, month, day, shichen, gender, name）
- `POST /api/daymaster` → 只取日主（需要 year, month, day，給人物清單用）
- `POST /api/relationship` → 關係標籤（需要 my_day_stem, other_day_stem, scene）

## 產品頁面流程
1. Splash 頁 → 品牌頁面
2. Input 頁 → 輸入生辰資料
3. Loading 頁 → 呼叫 API 中
4. Report 頁 → 顯示完整命盤報告（底部有命盤/我的 tab）
5. Profile 頁 → 個人資料與預約諮詢

## 設計風格
- 深色背景：#0d0d0f
- 金色主調：#c8a45a
- 字體：Noto Serif TC（標題）、Noto Sans TC（內文）、DM Mono（數字/標籤）
- 手機寬度：390px 置中
- 五行顏色：木#52c46a 火#ff6b6b 土#c8a45a 金#e8c87a 水#4ecdc4

## 目前已完成
- ✅ 排盤引擎（四柱計算已驗證正確）
- ✅ 知識庫（日主、月地支、庫馬花、十神、地支關係、標籤系統）
- ✅ 報告生成器
- ✅ Flask API
- ✅ 前端基礎 UI

## 待改善的 UI 問題
- 手機版寬度在桌面瀏覽器顯示時應該置中，目前可能跑版
- Splash 頁的動畫效果
- 報告頁的資訊層級可以更清晰
- 五行雷達圖還沒做（目前只有條狀圖）
- 流年運勢功能還沒做

## 重要規則
- 所有對使用者的輸出都不能出現八字術語（天干、地支、五行這些可以，但「劫財」「正官」等十神名稱不直接顯示）
- 報告文字要口語化、有溫度，像朋友在說話
- 所有計算邏輯在後端，前端只負責顯示

## 下一步優先項目
1. 改善前端 UI 視覺（對齊之前討論的設計稿風格）
2. 加入五行雷達圖
3. 加入流年運勢功能
4. 人物清單功能（輸入對方生日，顯示關係標籤）
