# 台灣選擇權分析器 - 開發工作清單

## 0. Repo 初始化與品質護欄

- [x] 0.1 初始化專案骨架（React + TypeScript + Vite）
  - 交付：可 `npm run dev`、基本頁面可看到 app shell
  - 驗收：build 成功

- [x] 0.2 加入 ESLint + TS naming convention（最小可用規則）
  - 交付：lint 指令、基礎規則、必要 ignore
  - 驗收：lint 通過

- [x] 0.3 加入測試框架（Vitest + Testing Library）與基本測試範例
  - 交付：`npm test` 可跑；1 個示範測試
  - 驗收：test 通過

- [x] 0.4 加入 typecheck 指令（tsc --noEmit）
  - 交付：`npm run typecheck`
  - 驗收：typecheck 通過

- [x] 0.5 加入 MUI 與基礎 Theme（light mode 即可）
  - 交付：ThemeProvider、基本 typography/spacing
  - 驗收：build 通過

- [x] 0.6 新增 README 簡介專案
  - 交付：`README.md`（專案簡介、Tech Stack、執行指令）
  - 驗收：README 存在且內容正確

- [x] 0.7 建立 Pre-Commit Gate 腳本（package.json scripts + 一鍵跑完）
  - 交付：`npm run gate`（或等效）依序跑 lint/typecheck/test/build
  - 驗收：`npm run gate` 通過

## 1. 共用型別、數值與錯誤處理基礎

- [x] 1.1 引入 decimal.js 與統一 rounding helper
  - 交付：`src/lib/decimal/`（或 `src/utils/decimal.ts`）提供：
    - `toDecimal(x)`、`round2(d)`、`fmt2(d)`（顯示用）
  - 測試：rounding 行為（ROUND_HALF_UP）與基本轉型

- [x] 1.2 定義 options-engine 核心 types
  - 交付：`src/lib/options-engine/types/`
    - OptionType (CALL/PUT)、PositionSide (LONG/SHORT)
    - MarketInputs（F、daysToExpiry、premium、strike、fee、contracts... 的雛形）
    - ResultMetrics（capital/maxProfit/maxLoss/breakeven/greeks...）
  - 測試：型別不需測，但要被策略引用不痛苦

- [x] 1.3 定義統一的 error model（可用 discriminated union）
  - 交付：`EngineError`（如 `IMPLIED_VOL_NOT_FOUND`、`INVALID_INPUT`）
  - 測試：至少 1 個單元測試驗證錯誤建構

## 2. Black-76 定價與 implied volatility（核心引擎）

> 先做「單一 option」的 pricing / IV / greeks，後面策略只是組合。

- [x] 2.1 Black-76 pricing：call/put price（Decimal 全程）
  - 交付：`src/lib/options-engine/pricing/black76.ts`
    - `priceBlack76({F, K, T, sigma, type, r=0}) -> Decimal`
  - 測試：至少 3 組已知輸入（可用第三方計算器對照數值）允許極小誤差

- [x] 2.2 implied volatility solver（以市場 premium 反推 sigma）
  - 交付：`src/lib/options-engine/pricing/impliedVol.ts`
    - `impliedVolBlack76({F,K,T,type,premium}) -> {ok: true, sigma} | {ok:false, error}`
    - 迭代法：bisection/NR 擇一；要有收斂上限與失敗回傳
  - 測試：用 2.1 的 price 生成 premium，再反推 sigma 應回到原 sigma（容許誤差）

- [x] 2.3 greeks（先做單一 option 的 Delta/Gamma/Vega/Theta）
  - 交付：`src/lib/options-engine/greeks/black76.ts`
    - `greeksBlack76(...) -> {delta,gamma,vega,theta}`
  - 測試：對照第三方計算器：
    - Theta 誤差 <= 0.001；其餘誤差 <= 0.0001（以你設計為準）

- [x] 2.4 P&L 曲線生成器（固定 IV，掃 underlying 與 daysToExpiry）
  - 交付：`src/lib/options-engine/strategies/common/pnlCurve.ts`
    - input：base market（F, days, ...）、range（min,max,step）、targetsDays（current & expiry）
    - output：兩條曲線資料 + breakeven（若可定義）
  - 測試：至少 1 組小 range 的 deterministic 結果（不求很大，但要穩）

## 3. 策略純計算（無 React）：先從 Long Call / Long Put

- [x] 3.1 payoff 模組：到期 payoff（單一 option）
  - 交付：`src/lib/options-engine/payoff/optionPayoff.ts`
  - 測試：手算 golden case（ITM/ATM/OTM）

- [x] 3.2 Long Call 策略計算（純計算）
  - 交付：`src/lib/options-engine/strategies/long-call.ts`
    - input：F, K, premium(market), daysToExpiry, fee
    - 行為：先反推 IV -> 固定 IV -> 輸出 metrics + current/expiry P&L 曲線 + greeks
  - 測試：至少 2 個 golden case（到期 payoff 對手算；greeks/price 對第三方）

- [x] 3.3 Long Put 策略計算（純計算）
  - 交付：`src/lib/options-engine/strategies/long-put.ts`
  - 測試：至少 2 個 golden case

## 4. UI 基礎：App Shell、路由、共用元件、狀態保存

- [x] 4.1 App Shell：Top bar + strategy 選單（placeholder）
  - 交付：`src/app/` 基本 layout；選單列出策略（Long Call/Put/Covered Call/Bull Spreads/Calendar）
  - 驗收：無 console error；build 通過

- [x] 4.2 Router：策略頁面 routing（每策略先放 placeholder page）
  - 交付：`src/features/<strategy>/routes.tsx`（或 page.tsx）＋ app route wiring
  - 驗收：能切換頁面

- [x] 4.3 shared UI：數字輸入元件（Decimal-aware）+ 基礎 validation（最小）
  - 交付：`src/components/NumberField.tsx`（或等效）
  - 驗收：輸入空值/非數字時不爆炸（可顯示錯誤）

- [x] 4.4 localStorage persistence helper（namespace：`tw-option-analyzer:<strategy>`）
  - 交付：`src/lib/storage/strategyStorage.ts`
    - `loadStrategyState(strategyKey)` / `saveStrategyState(strategyKey, state)`
  - 測試：storage helper 單測（可用 jsdom localStorage）

- [x] 4.5 表單狀態保存規則
  - 交付：欄位 blur 或停止輸入 1000ms 後寫入 localStorage（以 hook 實作）
  - 驗收：refresh 後資料仍存在（手動驗收項）

## 5. P&L 圖表元件（互動需求）

- [x] 5.1 選定圖表庫並建立 Line chart 元件（先能畫兩條線）
  - 交付：`src/components/PnlChart.tsx`
    - 能畫 current/expiry 兩條線
  - 測試：可省略 UI 單測，但要型別正確且不噴 error

- [x] 5.2 圖上垂直線：當下近月台指期點數、損益平衡點
  - 交付：在圖表上加 markers/annotations（依圖表庫能力）
  - 驗收：能顯示兩條直線

- [x] 5.3 slider 互動：剩餘日數 + X 軸範圍
  - 交付：兩個 slider
    - 拖曳時即時更新 P&L 圖
  - 驗收：符合互動規格

- [x] 5.4 計算 debounce：停止輸入 500ms 後計算（可調整）
  - 交付：`useDebouncedValue` 或 `useDebouncedEffect`
  - 驗收：連續輸入不會卡；輸入後 <1s 出結果

## 6. Long Call 頁面（端到端串接：schema -> compute -> render）

- [x] 6.1 Long Call feature schema（input defaults + validation）
  - 交付：`src/features/long-call/schema.ts`
    - 欄位：F, K, premium, daysToExpiry, fee（最小）
  - 測試：schema default 值測試（可選）

- [x] 6.2 Long Call compute glue（UI input -> options-engine）
  - 交付：`src/features/long-call/compute.ts`
    - 轉 Decimal、呼叫 engine、轉成 view model（含 fmt）
  - 測試：compute 單測（至少 1 組）

- [x] 6.3 Long Call page：表單 + 結果卡片 + P&L 圖
  - 交付：顯示：
    - 所需資本 / 最大收益 / 最大損失 / 損益平衡 / 最大報酬率 / greeks
    - P&L chart（current vs expiry）
  - 驗收：無 console error；refresh 保留狀態

- [x] 6.4 implied vol 失敗 UI：顯示 error banner/alert 且不畫錯誤圖
  - 交付：錯誤狀態顯示（MUI Alert）
  - 驗收：輸入極端值能看到錯誤提示

## 7. Long Put 頁面（同樣模式快速複製，但禁止抽象化過頭）

- [x] 7.1 Long Put schema
- [x] 7.2 Long Put compute
- [x] 7.3 Long Put page（表單 + metrics + chart）
- [x] 7.4 Long Put 錯誤 UI（與 Long Call 一致）

---

## 8. Spread 與其他策略（先 engine，再 UI；每策略獨立 commit 序列）

> 每個策略建議固定拆成 4 個 commits：schema / engine strategy / compute glue / page。

### Bull Call Spread
- [x] 8.1 schema（買低賣高：K1,K2,premium1,premium2,days,fee,F）
- [x] 8.2 engine：`strategies/bull-call-spread.ts`（含 golden tests）
- [x] 8.3 compute glue
- [x] 8.4 page UI（含 chart/metrics/errors/persistence）

### Bull Put Spread
- [x] 8.5 schema
- [x] 8.6 engine：`strategies/bull-put-spread.ts`（含 golden tests）
- [x] 8.7 compute glue
- [x] 8.8 page UI

### Covered Call
- [x] 8.9 schema（現貨/期貨部位 + short call）
- [x] 8.10 engine：`strategies/covered-call.ts`（含 golden tests）
- [ ] 8.11 compute glue
- [ ] 8.12 page UI

### Call Calendar Spread
- [ ] 8.13 schema（近月/遠月：不同 daysToExpiry、同 strike 或可調）
- [ ] 8.14 engine：`strategies/call-calendar-spread.ts`（含 golden tests）
- [ ] 8.15 compute glue
- [ ] 8.16 page UI

### Bear Call Spread
- [ ] 8.17 schema（賣低買高 call：K1,K2,premium1,premium2,days,fee,F）
- [ ] 8.18 engine：`strategies/bear-call-spread.ts`（含 golden tests）
- [ ] 8.19 compute glue
- [ ] 8.20 page UI（含 chart/metrics/errors/persistence）

### Bear Put Spread
- [ ] 8.21 schema（買高賣低 put：K1,K2,premium1,premium2,days,fee,F）
- [ ] 8.22 engine：`strategies/bear-put-spread.ts`（含 golden tests）
- [ ] 8.23 compute glue
- [ ] 8.24 page UI（含 chart/metrics/errors/persistence）

### Iron Condor
- [ ] 8.25 schema（四腳：兩 put + 兩 call，K1<K2<K3<K4，各自 premium/fee/F）
- [ ] 8.26 engine：`strategies/iron-condor.ts`（含 golden tests）
- [ ] 8.27 compute glue
- [ ] 8.28 page UI（含 chart/metrics/errors/persistence）

## 9. 跨頁一致性與驗收收尾

- [ ] 9.1 全站「無 console error」掃描修正（只修 bug，不重構）
- [ ] 9.2 ESLint boundary rule：禁止 features 互相 import（若尚未做）
- [ ] 9.3 統一數值顯示格式（所有頁面使用 fmt2/round2）
- [ ] 9.4 手動驗收清單寫進 `docs/validation.md`（對齊設計文件）
- [ ] 9.5 GitHub Pages 部署 workflow（release branch build & deploy）
  - 驗收：Actions 可跑；artifact 可產出（不必現在就上線也行）
