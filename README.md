# 翠綠之谷 (Verdant Valley 3D)

> 一款適合家庭與各年齡層的自然拓荒擲寫桌遊（Roll-and-Write Board Game）——現已升級為 Minecraft 風格 3D 立體方塊版！

---

## 🌟 核心特色 (Features)

1. **Minecraft 風格 3D 立體方塊視覺化 (3D Voxel Diorama)**
   - 海拔高度（1–6）化為真實方塊堆疊高度、河流順流傾瀉動態 3D 瀑布、相連森林融合成濃密樹冠、草甸依鄰居開出多彩花朵與蝴蝶、孤立雪峰亮起黃金皇冠光柱、滿行/列點亮黃金和諧軌道。
   - 支援滑鼠懸停 3D 虛影預覽、鄰居連動光弧、即時增減分提示、自由旋轉縮放與一鍵俯視切換。
2. **零門檻實體印製 (Print & Play Ready)**
   - 專為家用彩色/黑白印表機設計，1 張 A4 或 US Letter 紙張即可沿虛線剪開為 2 位玩家的計分紙。
   - 低耗墨、線條明晰、手繪符號超簡便（`T` 樹、`~` 河、`*` 花、`▲` 山）。
3. **官方遊戲說明手冊 (Official Illustrated Rulebook)**
   - 包含詳細規則步驟、圖解計分範例、初學/進階擴充變體與常見 FAQ。
4. **雙語一鍵切換 (Bilingual Toggle)**
   - 繁體中文 (Traditional Chinese) 與 English 雙語完整在地化支援。

---

## 📂 專案檔案結構 (Project Structure)

- `index.html` — 3D Minecraft 風格立體方塊互動主版本（含虛擬骰子、動態驗證、音效、教學、變體與計分板）
- `voxel3d.js` — Three.js 3D 立體方塊場景引擎與程式化 16×16 像素材質生成器
- `styles.css` — Minecraft 風格立體按鈕與 HUD 介面樣式
- `vendor/three.min.js` — 本地離線可用之 Three.js 函式庫
- `classic.html` — 原版 2D 經典互動版本
- `print_sheet.html` — 實體紙本計分紙（A4 / US Letter 雙人配置，防擠、零溢出優化）
- `manual.html` — 官方遊戲說明書與詳細圖解手冊
- `test_game_engine.js` — 遊戲核心規則自動化測試套件（57 項檢查）
- `verify_paper_gameplay.js` — 紙本手算與數位引擎 100% 一致性審計驗證

---

## 🚀 本地執行與測試 (Local Run & Testing)

直接在瀏覽器雙擊打開任何 `.html` 檔案即可執行，無須安裝額外依賴！

如需執行規則與平衡測試：
```bash
npm test
```
