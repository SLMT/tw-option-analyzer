# UI 設計規範

本文件定義「台灣選擇權分析器」的 UI 規則。

目標風格：**現代深色金融終端介面（trading terminal / risk desk）**

UI 重點：

- 深色優先，無 Light Mode
- 圖表為主，右欄最大面積給 P&L 圖表
- 所有數值使用等寬字體（font-mono）
- 語意顏色只表達資料語意，不作裝飾
- 背景層疊代替邊框產生層次

---

# 1. 整體版面

所有策略頁面使用**雙欄布局**。

```
<header>  sticky，App 標題 + 策略切換 Tab
<main>    max-w-7xl，px-4，py-8
  ├── 左欄（col-span-4）  → 輸入面板
  └── 右欄（col-span-8）  → 分析區
```

右欄由上而下順序：

```
右欄
├── KPI 指標卡片列
├── P&L 圖表（視覺主角）
└── Greeks 面板
```

注意：**圖表在 KPI 下方、Greeks 上方**，不是最底部。

---

# 2. Spacing 規則

Spacing 基準：8px

常用值：8 / 16 / 24 / 32

| 場景           | 值                                               |
| -------------- | ------------------------------------------------ |
| 卡片 padding   | 16px（p-4）主卡片；24px（p-6）圖表與 Greeks 外框 |
| KPI 卡片間距   | 16px（gap-4）                                    |
| 右欄各區塊間距 | 24px（space-y-6）                                |
| 左右欄間距     | 32px（gap-8）                                    |
| 輸入欄位間距   | 16px（space-y-4）                                |
| 子區塊間距     | 24px（space-y-6）                                |

禁止任意 spacing。

---

# 3. 顏色系統

背景採三層結構，靠色階深淺區隔層次：

| 層級       | 用途                            | Hex       |
| ---------- | ------------------------------- | --------- |
| L0（最深） | 頁面根背景、input 背景          | `#020617` |
| L1         | Header、左側面板外層            | `#0f172a` |
| L2         | KPI 卡片、圖表容器、Greeks 外框 | `#1e293b` |
| 邊框       | 卡片邊框、分隔線                | `#334155` |
| 深邊框     | 內嵌子區塊邊框                  | `#1e293b` |

左側輸入面板採**兩層嵌套**：外層 L1，內層子區塊 L0（更深）。以背景色深淺產生層次，不靠大陰影。

---

# 4. 語意顏色

| 語意         | Hex                      | 用途                   |
| ------------ | ------------------------ | ---------------------- |
| 獲利 / Long  | `#34d399`（emerald-400） | 正值、買方、漲方、長倉 |
| 虧損 / Short | `#f87171`（rose-400）    | 負值、賣方、跌方、短倉 |
| 平衡 / 警示  | `#fbbf24`（amber-400）   | 損益平衡線、重要警告   |
| 市場資訊     | `#60a5fa`（blue-400）    | Spot 現價線、中性資訊  |
| 次要強調     | `#818cf8`（indigo-400）  | 圖表 Scale 控制、輔助  |

規則：

- 顏色只用於資料語意，不可作裝飾
- 策略腳色統一：Long / 買方 → emerald；Short / 賣方 → rose；中性 → blue
- 唯讀計算值（推算 IV）→ emerald-400

---

# 5. 字體

主字體：Noto Sans TC，variable weight（`wght@100..900`）

fallback：system-ui, sans-serif

規則：

- **所有數值一律使用 `font-mono`（等寬字體）**
- 數值使用千分位分隔（`toLocaleString`）
- font-feature-settings: "tnum"（確保數字等寬對齊）

---

# 6. 字級規則

| 角色           | 規格                                                         |
| -------------- | ------------------------------------------------------------ |
| App 標題       | 20px、font-bold                                              |
| 策略面板主標題 | 20px、font-semibold、語意色                                  |
| 子區塊標題     | 14px、font-semibold、語意色                                  |
| KPI 指標標籤   | **10px**、font-bold、uppercase、tracking-widest              |
| KPI 指標數值   | **20px**（text-xl）、font-bold、font-mono、text-white        |
| Greek 指標標籤 | 12px、font-black、text-slate-500、uppercase、tracking-widest |
| Greek 指標數值 | **24–30px**（text-2xl/3xl）、font-mono、font-black           |
| Input 欄位標籤 | 10px、text-slate-500、uppercase、font-bold                   |
| Input 欄位值   | 14px、text-sm、text-white、font-mono                         |
| 附注小字       | 10px、text-slate-500、font-medium                            |

規則：

- KPI 標籤刻意 10px 極小，但以 uppercase + tracking-widest 保持結構感
- Greek 數值比 KPI 數值更大（24–30px vs 20px），搭配描述文字補充語意
- label 必須比數值小

---

# 7. 策略切換 Tab

視覺上為**分段控制器（segmented control）**，非底線式 Tab。

```
外容器：bg #1e293b，padding 4px，rounded-lg，border #334155
每個 Tab：px-4 py-1.5，rounded-md，14px，font-medium
  active：  bg #334155，text-white，shadow-sm
  inactive：text #94a3b8（slate-400），hover → text-white
```

不使用 indicator 底線。Tabs 緊湊，高度約 36px（含 padding）。

---

# 8. KPI 指標卡片

4 張橫排，`grid-cols-2`（mobile）→ `grid-cols-4`（sm+），`gap-4`。

```
每張卡片：bg #1e293b，p-4，rounded-xl（12px），border #334155，shadow-lg
  ├── header row：flex items-center gap-2 mb-2，顏色 = 語意色
  │     Icon（16×16px）
  │     標籤：10px font-bold tracking-widest uppercase
  └── 數值：20px font-bold text-white font-mono
```

每張卡片的 Icon 與標籤顏色依語意指派：

| KPI        | Icon 語意色 |
| ---------- | ----------- |
| 所需資本   | blue-400    |
| 最大損失   | rose-400    |
| 最大收益   | emerald-400 |
| 損益平衡點 | amber-400   |

---

# 9. P&L 圖表區

P&L 圖表是畫面主角，位於 KPI 卡片下方。

```
容器：bg #1e293b，p-6，rounded-xl（12px），border #334155，min-height 500px，flex-col
  ├── 上方列（flex，space-between）
  │     左：標題（18px font-semibold text-white）
  │     右：Slider 控制群
  │           每個 Slider 外框：bg #0f172a/50，p-2 px-4，rounded-lg，border #334155
  │             Icon（語意色）+ label（10px uppercase）+ input[range] + 數值
  │             Scale slider：accent indigo（#818cf8）
  │             Time slider：accent emerald（#34d399）
  └── 圖表區：flex-grow，height 350px
        CartesianGrid：stroke #334155，strokeDasharray "3 3"，vertical=false
        XAxis/YAxis：stroke #94a3b8，fontSize 10
        ReferenceLine 損益平衡：stroke #fbbf24，strokeDasharray "3 3"，label "B/E"
        ReferenceLine Spot：stroke #3b82f6，strokeDasharray "5 5"，strokeWidth 2，label "SPOT"
        ReferenceLine y=0：stroke #475569，無標籤
        Area（到期曲線）：stroke slate，灰色漸層 fill
        Line（當前曲線）：stroke #10b981（emerald-500），strokeWidth 3
```

---

# 10. Greeks 面板

置於 P&L 圖表**下方**，獨立外框包覆 4 格。

```
外框：bg #1e293b，p-6，rounded-xl（12px），border #334155，shadow-xl
  ├── 標題列（flex，space-between）
  │     左：Icon（indigo-400）+ 標題（18px font-bold text-slate-200）
  │     右：推算 IV badge（bg #0f172a/50，px-3 py-1.5，rounded-lg，border #334155）
  │           amber Icon + "INFERRED IV:" + IV 值（font-mono text-white）
  └── 4 欄 grid（1欄 mobile → 2欄 md → 4欄 lg），gap-4
        每格：bg #0f172a/60，p-4，rounded-xl，border #334155/80，shadow-inner
          ├── Icon（16px text-slate-400）+ 標籤（12px font-black text-slate-500 uppercase）
          ├── 數值：24–30px font-mono font-black（正值 emerald-400 / 負值 rose-400）
          └── 描述：10px text-slate-500（說明該 Greek 意義）
```

---

# 11. 輸入面板（左欄）

輸入區像**交易控制面板**，不像行政表單。

```
外容器：bg #0f172a，p-6，rounded-xl（12px），border #334155，shadow-lg
  ├── 面板主標題：Icon（20px，語意色）+ 標題（20px font-semibold，語意色）
  └── 子區塊群（space-y-6）
        子區塊容器：bg #020617（更深），p-4，rounded-lg（8px），border #1e293b
          ├── 子標題：Icon（16px，語意色）+ span（14px font-semibold，語意色）
          └── 輸入欄位群（space-y-4）
                label：10px text-slate-500 uppercase font-bold
                input：bg #0f172a，border #334155，rounded-md，py-1.5 px-3
                       14px text-white font-mono，focus:border-{color}-500
```

唯讀計算欄位（如推算 IV）：

- 背景 `#1e293b`（比一般 input 淺，作視覺區隔）
- 文字 emerald-400 font-bold font-mono
- 明確表示不可輸入

---

# 12. Card 規則

| 類型               | radius | padding | shadow                |
| ------------------ | ------ | ------- | --------------------- |
| KPI 卡片           | 12px   | 16px    | shadow-lg             |
| 圖表 / Greeks 外框 | 12px   | 24px    | shadow-lg / shadow-xl |
| 左側面板           | 12px   | 24px    | shadow-lg             |
| 內嵌子區塊         | 8px    | 16px    | —                     |
| Greeks 內格        | 12px   | 16px    | shadow-inner          |

卡片標題規則：

- **所有卡片、面板、子區塊的標題列都必須搭配 Icon**（來自 `lucide-react`）
- Icon 放在標題文字左側，尺寸 16×16px（`w-4 h-4`）或 20×20px（`w-5 h-5`）
- Icon 顏色與標題文字同色，均為該區塊對應的語意色
- Icon + 標題文字以 `flex items-center gap-2` 排列
- 唯一例外：純數值 KPI 卡片內部的數值行（非標題行）不加 Icon

避免：

- 粗邊框
- 大陰影（只用 shadow-lg 以內）
- 漸層背景

使用：

- 背景層級 + 細邊框（1px `#334155`）

---

# 13. 數據格式

規則：

- 所有數值使用 font-mono
- 使用千分位（例：`6,181.15`）
- Greeks 正負號明確（正值加 `+` 前綴）
- 小數位數一致（TWD 值 2 位；Greeks 依精度 2–4 位）
- 無限大以 `∞` 顯示

---

# 14. Tailwind 實作

CSS framework：**Tailwind CSS v3**。禁止引入其他 UI component library（MUI、Chakra 等）。

### 設定

`tailwind.config.js` 需加入：

```js
theme: {
  extend: {
    fontFamily: {
      sans: ['"Noto Sans TC"', 'system-ui', 'sans-serif'],
    },
  },
},
plugins: [
  require('@tailwindcss/forms'),  // input / range 基礎樣式正規化
],
```

`index.html` 載入 Noto Sans TC variable font：

```html
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@100..900&display=swap" rel="stylesheet" />
```

### 顏色對應（均為 Tailwind 內建，無需自訂）

| 設計規範           | Tailwind class     |
| ------------------ | ------------------ |
| L0 `#020617`       | `bg-slate-950`     |
| L1 `#0f172a`       | `bg-slate-900`     |
| L2 `#1e293b`       | `bg-slate-800`     |
| 邊框 `#334155`     | `border-slate-700` |
| 深邊框 `#1e293b`   | `border-slate-800` |
| 獲利 `#34d399`     | `text-emerald-400` |
| 虧損 `#f87171`     | `text-rose-400`    |
| 平衡 `#fbbf24`     | `text-amber-400`   |
| 市場資訊 `#60a5fa` | `text-blue-400`    |
| 次要強調 `#818cf8` | `text-indigo-400`  |
| 次要文字 `#94a3b8` | `text-slate-400`   |
| 暗淡文字 `#64748b` | `text-slate-500`   |

### 元件對應

| 設計模式               | Tailwind 實作                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 卡片容器               | `bg-slate-800 rounded-xl border border-slate-700 shadow-lg`                                                                      |
| 內嵌子區塊             | `bg-slate-950 rounded-lg border border-slate-800`                                                                                |
| Greeks 內格            | `bg-slate-900/60 rounded-xl border border-slate-700/80 shadow-inner`                                                             |
| KPI 標籤               | `text-[10px] font-bold tracking-widest uppercase`                                                                                |
| KPI 數值               | `text-xl font-bold text-white font-mono`                                                                                         |
| Greek 數值             | `text-2xl md:text-3xl font-mono font-black`                                                                                      |
| Segmented Tab active   | `bg-slate-700 text-white shadow-sm rounded-md`                                                                                   |
| Segmented Tab inactive | `text-slate-400 hover:text-white rounded-md`                                                                                     |
| Input 欄位             | `bg-slate-900 border border-slate-700 rounded-md py-1.5 px-3 text-sm text-white font-mono focus:border-{color}-500 outline-none` |
| 唯讀計算欄位           | `bg-slate-800 border border-slate-700 rounded text-emerald-400 font-bold font-mono`                                              |
| 等寬數值（inline）     | `font-mono`                                                                                                                      |
| Range slider track     | `h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer`                                                                   |
| Range slider accent    | `accent-emerald-500`（Time）/ `accent-indigo-500`（Scale）                                                                       |

### 深色模式

整個 App 固定深色，**不使用 `dark:` prefix**。所有 class 直接對應深色設計。`index.html` 的 `<html>` 加上 `class="dark"` 僅作備用，實際樣式不依賴它。

---

# 15. 優先順序

UI 衝突時：

1. 數據可讀性
2. 圖表優先
3. 與參考原型（`ref/taiwan-mtx_txo-analyzer`）的一致性
4. 版面一致
5. 美觀
