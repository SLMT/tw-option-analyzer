# 台灣選擇權分析器 - 系統設計

## 系統概覽（System Overview）

本專案在技術上主要是建立一個計算選擇權策略結果的計算程式，並利用網頁的方式做視覺化的呈現。 系統以前端為主，不包含任何後端結構，所有計算以前端 JS 引擎進行

## 功能設計 (Function Design)

本專案預計提供一個針對台灣加權指數的選擇權策略計算平台。

### 預期使用情境

預計使用者的使用流程如下：

1. 打開網頁
2. 從上方選單中選擇一個要評估選擇權策略
3. 選擇後網頁更新到該策略的頁面
4. 使用者輸入以下參數：
   1. 當下的**近月台指期指數**
      - 這邊選用台指期而非台指是因為夜盤沒有台指能觀察，所以設定一率以台指期為準以避免歧義。 
   2. 該策略的參數，可能包括以下參數，實際狀況視策略不同而定：
      1. 權利金價格
      2. 履約價
      3. 到期日
   3. 每次交易的手續費
5. 網頁根據輸入的數值**即時顯示** (停止輸入 500 ms 後計算，可調整) 以下計算結果：
   1. P&L 分析圖
   2. 所需資本（包括入場時的交易稅與手續費）
   3. 最大收益
   4. 最大損失
   5. 損益平衡點
   6. 最大報酬率 (= 最大收益 / 所需資本)
   7. 風險係數，包括：
      1. Delta
      2. Gamma
      3. Theta
      4. Vega

### P&L 分析圖

P&L 分析圖應以互動式的圖形界面顯示，並展示以下資訊：

- 直線：
  - 當下近月台指期點數
  - 損益平衡點位置
- 線圖：
  - 目前（距離到期日 X 天）的 P&L 線圖
  - 到期當下的 P&L 線圖

介面應提供 slider 讓使用者調整：

- 距離到期剩餘日
- X 軸上下界範圍

使用者在調整 slider 時即時更新 P&L 圖。

### 提供策略

- Long Call
- Long Put
- Covered Call
- Bull Call Spread
- Bull Put Spread
- Call Calendar Spread

註：這邊不詳細定義每一個策略的 UI 內容，這塊讓 LLM 去發揮。

## 技術決策（Technical Decisions）

### JS 框架

**選擇： React**

原因：

- React 是目前最廣泛被運用的前端框架
- 有龐大的社群支持
- 彈性是上述三者中最高，最方便客製化
- 作者唯一學過，因此有能力進行審查的框架

### CSS 視覺框架

**選擇： Tailwind CSS**

選擇 Tailwind 而非常見的 MUI 的原因：

- 之前寫的 Prototype 是以 Tailwind 實作
- Tailwind 的 utility-first 方式比 MUI theme override 更直接：`bg-slate-800 p-4 rounded-xl` 一行完成，MUI 需要 `createTheme` + `sx` 多層配置
- 不與 MUI 預設元件樣式打架，不需要大量 `styleOverrides` 還原預設值
- 圖表庫：**Recharts**
- 輸入元件：
  - 使用原生 `<input>` 搭配 Tailwind 樣式。
  - `NumberField` 元件自行實作 validation 邏輯。

視覺規範（顏色、字型、元件結構）定義於 `docs/ui-spec.md`。

### 語言與型別策略

- 語言：TypeScript
  - 有強型別，相較於 JS 可以在編譯期間就抓出更多錯誤
- Lint： ESLint
- 命名規則： TypeScript naming convention

### 狀態管理策略

- 狀態長期儲存： local storage
  - 任何狀態只存在使用者端的瀏覽器中 (local storage)
  - 僅用來保存上次使用者關閉網頁前的使用狀態
  - Key Namespace： `tw-option-analyzer:<strategy>`
- 欄位 blur 時或停止輸入 1000 ms 後儲存狀態
- 是否需要全域狀態： 依開發狀況決定

### 數值計算

- 數值使用 [decimal.js](https://www.npmjs.com/package/decimal.js?activeTab=readme)，四捨五入（`ROUND_HALF_UP`）到小數點 2 位。
- 選擇權定價以 [Black-76 模型](https://en.wikipedia.org/wiki/Black_model) 為準。
  - Underlying: 近月台指期
  - `r`: 0
  - `q`: 不使用
  - `T`: calendar days / 365
  - IV: 由使用者輸入的市場權利金價格推算，固定
    - 如果算不出來需報錯通知使用者
- 計算 P&L 時，會先以使用者輸入的市場價格推算 IV，然後再固定 IV 以推算不同到期日或 underlying 價格時的理論權利金價格。
  

### 測試策略

- 測試目標：避免選擇權結果計算錯誤
- 測試層級：Unit Test
- 最低要求：
  - build 必須成功
  - 所有計算必須要有搭配的 unit test 並通過測試
  - 每策略至少要有幾個 golden test case，且：
    - 到期 payoff 對得上手算
    - Greeks 對得上第三方計算器 (Theta 以外誤差不得超過 `0.0001`，theta 則在 `0.001` 內)

### 部署策略

- 部署平台選擇： GitHub pages
  - 因為不需要後端，所以可以以 GitHub pages 顯示
  - 不需要自行管理
  - GitHub pages 背後有強大的 CDN 支持，因此可以保證載入速度
- build 命令： `npm run build`
- CI 持續檢查 main branch 是否通過 validation
- 版本策略：
  - 版本號依照 [Semantic Versioning 2.0.0](https://semver.org/) 策略命名
    - 本設計文件是 `1.0.0` 版的目標。
    - 一開始的最小可用版本會先從 `0.1.0` 開始命名，直到完成本設計文件的所有功能後會進到 `1.0.0`。
  - 以 `git` 管理，並有以下 branch：
    - `main`： 開發 branch，所有開發功能應該都要合併到這裡
    - `release`： 定版 branch，每次預備要發佈一個版本應該合併到這裡，然後使用 GitHub action 監聽此 branch 自動發布。
      - 同時應該以 `git tag` 在要發布的 commit 上標註發佈版本號。

## 專案架構 (Project Architecture)

### 專案資料夾結構

資料夾結構預計如下：

```
src/
  app/                # router / providers / app shell
  assets/
  components/         # shared UI components
  config/
  features/           # 針對不同的選擇權策略的 UI
  hooks/
  lib/                # 可重用、已預先配置的 libs
  stores/             # (可選) 全域狀態
  testing/
  types/
  utils/
```

`features` 內部依照策略分開，並且每個策略都有類似以下的結構：

```
src/features/bull-call-spread/
  components/
  hooks/
  routes.tsx (or page.tsx)
  schema.ts        # input schema + defaults
  compute.ts       # glue: UI input -> options-engine call
  __tests__/
```

計算功能會存放在 `lib/options-engine/` 中：

```
src/lib/options-engine/
  pricing/
  greeks/
  payoff/
  strategies/         # 每種策略的純計算（無 React）
  types/
```

### 開發限制

- 模組邊界原則：
  - `src/app` 可以 import `features` 與 shared
  - `src/features` 只能 import shared 與 `lib/options-engine`
  - `lib/options-engine` 不得 import React / browser API
- 模組存取流向： shared/lib -> features -> app
- 禁止 features 互相 import (用 ESLint 限制)

## 非功能需求（Non-Functional Requirements）

- 未來應該要保留擴展更多策略的空間，因此計算的功能要盡可能模組化來方便以後重複使用。
- 輸入完數字後的計算延遲 < 1 秒
- UI 不可卡頓

## 驗收方式（Validation）

### 手動驗收清單

- [ ] 能依照本設計文件的預期流程完成任務
- [ ] 無 console error
- [ ] 更新頁面後資料仍存在
- [ ] 每一項策略數值符合預期
- [ ] 連續輸入時 UI 不會明顯卡頓

### Pre-Commit Gate

- [ ] lint
- [ ] typecheck
- [ ] unit test
- [ ] build test
