# 元氣頻譜

個人能量頻率分析（八字命理白話化應用）

## 線上部署

純前端版本（無後端、無冷啟動、秒開）：**`docs/` 目錄**

### GitHub Pages 設定
1. 推到 GitHub
2. Repo → **Settings** → **Pages**
3. Source：**Deploy from a branch**
4. Branch：`main` + `/docs`
5. Save，等 1 分鐘，網址會像 `https://<user>.github.io/<repo>/`

### Cloudflare Pages 設定（推薦，速度更快）
1. Cloudflare Dashboard → **Pages** → Create project → Connect to Git
2. Build settings：
   - Framework preset：`None`
   - Build command：空
   - Build output directory：`docs`
3. Save and Deploy

## 專案架構

```
docs/                       # 純前端版（線上用）
├── index.html
├── favicon.svg
├── css/style.css
├── js/
│   ├── main.js             # UI 邏輯
│   ├── engine/
│   │   ├── paipan.js       # 排盤計算
│   │   └── report.js       # 報告生成
│   ├── knowledge/base.js   # 知識庫（由 py2js_knowledge.py 生成）
│   └── lib/lunar.js        # lunar-javascript（取代 cnlunar）
└── scripts/
    └── py2js_knowledge.py  # knowledge base 轉換腳本

app/                        # 原 Flask 版（開發參考用，留著做 ground truth 比對）
├── engine/paipan.py
├── engine/report.py
├── knowledge/base.py
├── routes/api.py
├── templates/index.html
└── static/
```

## 開發

### 本機測試純前端版
```bash
cd docs && python3 -m http.server 8080
# 開 http://127.0.0.1:8080/
```

### 本機跑 Flask 版（開發用）
```bash
pip install -r requirements.txt
python3 app.py
# 開 http://127.0.0.1:5000/
```

### 知識庫更新流程
修改 `app/knowledge/base.py` → 執行 `python3 docs/scripts/py2js_knowledge.py` 自動更新 `docs/js/knowledge/base.js`

### 計算正確性驗證
`docs/js/engine/` 的實作有用隨機 100+ 組生日對比 Flask 版本，在非節氣邊界日期上 100% 吻合。少數節氣邊界日期（如立春當日）lunar-javascript 比 cnlunar 更準確。

## 功能
- 完整命盤報告（日主、十神、五行、庫馬花、地支關係、特殊組合）
- 六面向雷達圖（感情/事業/金錢/健康/人際/家庭）
- 運勢（今日 / 本月 / 今年 + 近 5 年走勢）
- 人物關係（感情/朋友/家人 三種場景標籤 + 對方運勢）
- 生辰 localStorage 自動登入
- 詞彙淨化（對使用者不出現任何八字術語）
