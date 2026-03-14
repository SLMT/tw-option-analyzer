# 發布紀錄 (Release Notes)

## v1.0.1（2026-03-14）

### 修正與改善

**響應式介面（RWD）**
- 導覽列在手機與平板（螢幕寬度 < 1024px）改為漢堡選單（☰），點選策略後自動收合
- 桌機（≥ 1024px）維持原有橫向導覽列
- P&L 圖表：標題與 Slider 在手機上改為垂直排列並置中；Slider 加寬以便拖曳
- 所有策略頁面：手機上縮減外側間距與面板內距
- KPI 卡片：手機上縮小標籤與數值字體
- 關於頁面：資訊格線在手機上改為單欄排列

---

## v1.0.0（2026-03-13）

首次正式發布。台灣加權指數選擇權策略分析器，所有計算在瀏覽器端執行，無需後端。

### 功能

**支援策略**
- Long Call（買進買權）
- Long Put（買進賣權）
- Bull Call Spread（多頭買權價差）
- Bull Put Spread（多頭賣權價差）
- Covered Call（備兌買權）
- Call Calendar Spread（買權日曆價差）

**定價引擎**
- Black-76 定價模型，標的為台指近月期貨，`r = 0`，`T = 日曆天數 / 365`
- 由市場權利金反推隱含波動率（二分法，`EngineResult<T>` 錯誤回傳）
- Delta、Gamma、Vega、Theta Greeks 計算
- P&L 曲線生成（固定 IV，掃 underlying 區間）

**UI**
- 所需資本、最大收益／損失、損益平衡點、最大報酬率、Greeks 顯示
- Current / Expiry 雙曲線 P&L 圖（Recharts）
- 剩餘日數與 X 軸範圍 Slider 互動
- 輸入停止 1000ms 後自動存入 localStorage；重新整理保留狀態
- 隱含波動率無解時顯示錯誤提示（MUI Alert）

**基礎建設**
- CI：GitHub Actions（lint → typecheck → test → build）
- 部署：GitHub Pages（`release` 分支自動部署，SPA 路由支援）
- `npm run gate`：一鍵執行 lint → typecheck → test → build
