# UltimateForm 驗收紀錄

2026-12-23 在 Windows、Node 24.16.0、npm 12.2.3、Chrome Headless 159 執行。原始 README 只有 CLI 指令，T01 依既有 App 及 USAGE.md 的舊 import、必填 inputs 和事件建立，遷移前已獨立通過。

| 階段 | 結果 |
| --- | --- |
| 原始基準 | production 800.27 kB，超出 500 kB 警告線。15 項測試中 6 項缺少 required input 而發生 NG0950，1 項期待已不存在的 Hello 標題 |
| P0 | Material/CDK 21.2.12。舊欄位及相容路徑保留。建置成功，初始 608.14 kB，15 項測試通過 |
| P1 | Reactive Forms、資料回填、條件驗證、外部控制與後端錯誤，34 項通過 |
| P2 | 日期、時間、備註和活動編輯示例。36 項通過 |
| P3 | 乾淨安裝後 41 項通過。Chrome 三種視窗寬度通過，產生 [390 px](activity-390.png) 和 [1440 px](activity-1440.png) 截圖 |

## 最後驗證

| 指令 | 執行結果 |
| --- | --- |
| `npm ci --prefer-offline --no-audit` | 成功，545 個套件。npm 提醒舊版 inflight、rimraf、glob 及未執行 @parcel/watcher、esbuild、lmdb、msgpackr-extract 安裝腳本。未修改 npm 腳本政策 |
| `npm run build -- --configuration production` | 成功。initial 421.21 kB，預估傳輸 108.57 kB。共用表單約 360.31 kB 會在首頁渲染後立即載入，活動編輯約 55.08 kB 按需載入。初始數字不代表完整頁面傳輸量 |
| `npm run test:ci` | Karma/Jasmine App 4/4、library 51/51 成功；使用非 watch、動態 port、單一 browser concurrency 與子程序清理 |
| `npm run test:browser -- --screenshots` | [正式建置測試](../scripts/check-demo.cjs) 以 390、768、1440 px 檢查水平溢出、Tab、Shift+Tab、Space、方向鍵、Enter、Escape、選單、日曆、失敗聚焦及成功重試。無瀏覽器錯誤 |
| `npm ls --all` | 成功。相依樹、src、angular.json、package.json 及 lockfile 均無 PrimeNG、PrimeIcons 或 PrimeUIX |
| `npm run lint` | 原專案缺少此 script，未執行 lint |

npm 選擇的 Angular core 和 common 修補版曾不一致，因此固定原本的 21.2.9 與 CLI/build 21.2.7，未使用強制安裝。測試未涵蓋實體手機、其他瀏覽器、螢幕閱讀器或正式 ic-event API。保留原有未追蹤的 USAGE.md 和規格書，舊版 PrimeNG 設定僅供歷史對照。整合以 [README](../README.md) 為準。

## 測試索引

[T01](../projects/ultimate-form/src/lib/components/ultimate-form/ultimate-form.spec.ts)、[T02–T11、T14](../projects/ultimate-form/src/lib/components/ultimate-form/behavior.spec.ts)、[T12–T13](../src/app/activity-editor.spec.ts) 均可用編號搜尋。

| ID | 驗證內容 |
| --- | --- |
| T01 | 舊宿主、字串簡寫、預設名稱與事件 |
| T02 | 舊六種欄位、dropdown、空值、0 和小數 |
| T03 | 代碼與標籤、禁用選項及多選順序 |
| T04 | 可選欄、空白、必填、optional(email) |
| T05 | 原 helper、全域、單欄與跨欄錯誤並存 |
| T06 | Submit/Change、外部按鈕與單次提交 |
| T07 | 初值早到晚到、null、批次、重設與狀態通知 |
| T08 | 欄位重排、重送初值、移除重掛 |
| T09 | 隱藏、停用、唯讀、條件必填及焦點移轉 |
| T10 | 多實例 radio 與快照隔離 |
| T11 | 後端錯誤替換、摘要、聚焦、鎖定與長中文訊息 |
| T12 | 閏日、日期順序、午夜、跨日與錯誤時間 |
| T13 | 逐步驗證、草稿、跳步、變更摘要及模擬儲存 |
| T14 | 非法設定、未知代碼及標籤更新 |

## 交付檔案

```text
README.md
docs/activity-1440.png
docs/activity-390.png
docs/verification.md
package-lock.json
package.json
scripts/check-demo.cjs
src/app/activity-editor.css
src/app/activity-editor.html
src/app/activity-editor.spec.ts
src/app/activity-editor.ts
src/app/app.config.ts
src/app/app.css
src/app/app.html
src/app/app.spec.ts
src/app/app.ts
src/app/public-api.ts
src/app/types.ts
src/app/ultimate-form/behavior.spec.ts
src/app/ultimate-form/checkbox-group/checkbox-group.css
src/app/ultimate-form/checkbox-group/checkbox-group.html
src/app/ultimate-form/checkbox-group/checkbox-group.spec.ts
src/app/ultimate-form/checkbox-group/checkbox-group.ts
src/app/ultimate-form/dropdown-selector/dropdown-selector.css
src/app/ultimate-form/dropdown-selector/dropdown-selector.html
src/app/ultimate-form/dropdown-selector/dropdown-selector.spec.ts
src/app/ultimate-form/dropdown-selector/dropdown-selector.ts
src/app/ultimate-form/field.ts
src/app/ultimate-form/legacy-field.ts
src/app/ultimate-form/number-input/number-input.css
src/app/ultimate-form/number-input/number-input.html
src/app/ultimate-form/number-input/number-input.spec.ts
src/app/ultimate-form/number-input/number-input.ts
src/app/ultimate-form/password-input/password-input.css
src/app/ultimate-form/password-input/password-input.html
src/app/ultimate-form/password-input/password-input.spec.ts
src/app/ultimate-form/password-input/password-input.ts
src/app/ultimate-form/radio-group/radio-group.css
src/app/ultimate-form/radio-group/radio-group.html
src/app/ultimate-form/radio-group/radio-group.spec.ts
src/app/ultimate-form/radio-group/radio-group.ts
src/app/ultimate-form/text-input/text-input.css
src/app/ultimate-form/text-input/text-input.html
src/app/ultimate-form/text-input/text-input.spec.ts
src/app/ultimate-form/text-input/text-input.ts
src/app/ultimate-form/ultimate-form.css
src/app/ultimate-form/ultimate-form.html
src/app/ultimate-form/ultimate-form.spec.ts
src/app/ultimate-form/ultimate-form.ts
src/app/validators.spec.ts
src/app/validators.ts
src/index.html
src/styles.css
```
