# 台灣選擇權分析器

[![CI](https://github.com/SLMT/tw-option-analyzer/actions/workflows/ci.yml/badge.svg)](https://github.com/SLMT/tw-option-analyzer/actions/workflows/ci.yml)

針對台灣加權指數選擇權的策略分析網站。使用者可輸入當下市場參數，即時查看各種選擇權策略的 P&L 圖、所需資本、最大獲利／損失、損益平衡點與風險係數（Greeks）。

純前端架構，無後端、無帳號系統，所有計算在瀏覽器中執行。

## 支援策略

- Long Call / Long Put
- Bull Call Spread / Bull Put Spread
- Covered Call
- Call Calendar Spread

## Tech Stack

| 項目      | 技術                     |
| --------- | ------------------------ |
| 框架      | React + TypeScript       |
| 建置工具  | Vite                     |
| UI 元件庫 | MUI (Material UI)        |
| 數值計算  | decimal.js               |
| 定價模型  | Black-76                 |
| 測試      | Vitest + Testing Library |
| 部署      | GitHub Pages             |

## 執行指令

```bash
npm install        # 安裝相依套件
npm run dev        # 啟動開發伺服器
npm run build      # 產生 production build
npm run lint       # ESLint 檢查
npm run typecheck  # TypeScript 型別檢查
npm run test       # 執行單元測試
npm run gate       # Pre-commit 驗證（lint → typecheck → test → build）
```

## 相關文件

- [`docs/PRD.md`](docs/PRD.md) — 產品需求
- [`docs/design.md`](docs/design.md) — 技術設計決策
- [`docs/TODO.md`](docs/TODO.md) — 開發進度清單
