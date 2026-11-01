# 翠綠之谷 (Verdant Valley)

> 一款適合家庭與各年齡層的自然拓荒擲寫桌遊（Roll-and-Write Board Game）。

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

---

## 🌟 核心特色 (Features)

1. **零門檻實體印製 (Print & Play Ready)**
   - 專為家用彩色/黑白印表機設計，1 張 A4 或 US Letter 紙張即可沿虛線剪開為 2 位玩家的計分紙。
   - 低耗墨、線條明晰、手繪符號超簡便（`T` 樹、`~` 河、`*` 花、`▲` 山）。
2. **完整線上互動版 (Interactive Web Version)**
   - 內建 Procedural Web Audio 擬真擲骰音效、合法正交相鄰格子動態高亮、鬼影預覽、即時計分板與 AI 最佳步提示。
3. **官方遊戲說明手冊 (Official Illustrated Rulebook)**
   - 包含詳細規則步驟、圖解計分範例、初學/進階擴充變體與常見 FAQ。
4. **雙語一鍵切換 (Bilingual Toggle)**
   - 繁體中文 (Traditional Chinese) 與 English 雙語完整在地化支援。

---

## 📂 專案檔案結構 (Project Structure)

- `index.html` — 線上互動可遊玩版本（含虛擬骰子、動態驗證、音效與計分板）
- `print_sheet.html` — 實體紙本計分紙（A4 / US Letter 雙人配置，防擠、零溢出優化）
- `manual.html` — 官方遊戲說明書與詳細圖解手冊
- `vercel.json` — Vercel 靜態網站部署配置
- `test_game_engine.js` — 遊戲核心規則自動化測試套件（42 項檢查）
- `verify_paper_gameplay.js` — 紙本手算與數位引擎 100% 一致性審計驗證

---

## 🚀 本地執行與測試 (Local Run & Testing)

直接在瀏覽器雙擊打開任何 `.html` 檔案即可執行，無須安裝額外依賴！

如需執行規則與平衡測試：
```bash
npm test
```
