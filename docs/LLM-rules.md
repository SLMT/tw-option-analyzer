# LLM 開發規則

你正在本機實作此專案。

## 核心原則

- 所有文件（README、docs/*.md、TODO.md 等）以繁體中文撰寫，術語使用台灣慣用語；若無對應台灣慣用語，則直接使用英文。Git commit message 使用英文。
- 只完成要求的 task 範圍。
- 完成時應將 `docs/TODO.md` 中的對應 task 標記為完成。
- 禁止未被要求的重構或優化。
- 禁止修改無關檔案。
- 若發現設計問題，請立即提出，不要自行修改。

## 模組邊界

- 計算層不可依賴 React 或 browser API。
- features 不可互相 import。
- UI 與計算必須分離。

## 測試與驗收

- 所有變更必須通過：lint / typecheck / test / build。
- 新增計算邏輯必須新增 unit test。
- 策略必須包含至少一個到期 payoff golden case。

## Git 提交規則

- **禁止自行執行 git commit。** 所有變更由使用者審查後手動提交。
- Task 完成後，將 commit message 寫入專案根目錄的 `.commit_msg` 檔案（已加入 `.gitignore`，不納入版控）。
- Commit message 格式如下：
  ```
  [{{LLM}}][Task {{TODO ID}}/Bugfix] {{Summary}}

  {{Bullet-point summary}}
  ```
  - `{{LLM}}`: LLM 服務名稱，例如 `Claude`
  - `{{TODO ID}}`: `TODO.md` 內對應的 Task ID
  - `{{Summary}}`: 一句話總結
  - `{{Bullet-point summary}}`: 條列式總結，不要超過 8 點

## 每個 task 交付格式

- Commit message（寫入 `.commit_msg`）
- 新增/修改檔案列表
- 怎麼驗收（要跑哪些指令；新增了哪些測試）
- 若新增計算：列出假設與誤差門檻（greeks/IV）
