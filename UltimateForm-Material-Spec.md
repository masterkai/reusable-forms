# UltimateForm 優化規格書 v1.0 · Angular Material 21

**執行對象**　Reusable Forms 原始專案的 Codex  
**本次交付**　完成 P0 至 P3 的程式、範例、測試、相依套件清理與文件。P4 僅列待辦。  
**主要使用情境**　一般獨立表單、既有資料編輯、由宿主控制的多步驟表單。以 ic-event 作驗收案例，元件本身保持通用。

## 1. 執行指令與界線

1. 在 UltimateForm 所在 repository 工作。先讀 AGENTS.md、README、package.json、lockfile、angular.json、應用設定、全域樣式、型別、驗證器、元件、示例及既有測試。執行 git status，保留使用者未提交的變更。先記錄現有 build、test、lint 結果與可重現的既存錯誤。
2. 依序實作 P0 → P1 → P2 → P3。每階段執行相關驗證，正常情況直接進入下一階段。遇到版本或 API 差異，先查實際原始碼與對應版本的官方文件，在交付摘要標記取捨。不得只交計畫書。
3. 保留 Angular 21、TypeScript strict、standalone 與既有套件管理工具。UI 統一採用 Angular Material 21。禁止新增 React MUI、雙 UI 模式或依賴 PrimeNG 的 fallback。不得使用 --force、--legacy-peer-deps 掩蓋版本衝突。
4. 不修改 ic-event 的 Symfony、Oracle、前端專案或資料庫。只用合成資料。保留目前 private application，暫不發布 npm、推送 Git、升級 Angular 主版本或強制改造成 workspace library。
5. 若原始碼結構不同，以原專案慣例為準。舊 import 路徑提供相容 re-export。新增穩定的本地 public-api.ts，匯出元件、公開型別及 helper。文件只示範真實可用的 import。

## 2. 分階段交付

| 階段 | 工作 | 離開條件 |
|---|---|---|
| P0 基準與遷移 | 先建立舊用法的測試宿主。導入 Material、CDK、主題，逐一替換舊元件和示例，移除 PrimeNG | 舊範例可編譯、六種欄位與 dropdown 別名可操作、事件型別不變，正式建置成功 |
| P1 表單行為 | 建立統一狀態來源、回填、選填、鎖定、條件顯示、驗證、外部控制和伺服器錯誤 | 新增、編輯及無內建按鈕三種情境均通過測試 |
| P2 時間與多步驟 | 新增 textarea、date、time。用 Material Stepper 建立兩步示例，另加唯讀確認頁 | 可回填、跳步、保留未完成值、驗證跨欄位和修改差異，無需 API |
| P3 品質與交接 | 元件、相容、鍵盤、響應式測試，清理依賴，更新 README 與遷移說明 | 通過第 9 節，列出實際指令、結果及未能驗證項目 |
| P4 後續 | 遠端 autocomplete、檔案上傳、async validator、FormArray、CVA、獨立 library、私有 npm | 本次不實作，避免擴大相容面 |

## 3. P0 · UI 遷移

### 3.1 依賴與主題

- 檢查現有 Angular core、forms、CLI、Node 和 TypeScript。選擇彼此相容的 21.x 版 @angular/material、@angular/cdk，兩者版本對齊。可用 ng add @angular/material@21，先確認 schematic 對現有主題與檔案的影響。鎖檔使用原工具更新，避免無關升級。
- 使用單一 Material 3 主題，由 demo 宿主全域載入一次。可採官方預設主題或 SCSS mat.theme。可重用元件不注入全域 typography、body reset 或固定品牌主題。不以 ::ng-deep 或內部 .mat-mdc-* 選擇器修補樣式。
- 清查 app.config.ts、styles、angular.json、index.html、測試、示例及所有使用者。移除 providePrimeNG、Aura、PrimeNG module、p-* 標籤、pi 圖示、primeicons CSS 及專用樣式。移除 primeng、@primeuix/themes、primeicons 等直接依賴與未用的 Prime 套件。動畫 provider 是否保留依 Angular 21 與其他元件實際需求決定。
- 不依賴外部 Google 字型或圖示 CDN。若需要圖示，採本地 SVG，圖示按鈕須有可讀名稱。正式建置檢查 overlay 主題、日期選單與焦點。文件的歷史比較可以提及 PrimeNG。

### 3.2 對應元件

| 欄位／功能 | Angular Material 實作 | 公開值 |
|---|---|---|
| text、password | mat-form-field + input matInput，保留原生 type | string |
| number | matInput，內部可用字串控制項搭配 inputmode 或顯式數字轉換 | string，必測 0、空值及小數 |
| select、dropdown | mat-select + mat-option，兩種 type 共用 renderer | string |
| radio | fieldset、legend、mat-radio-group、mat-radio-button | string |
| checkbox | fieldset 內每一選項一個 mat-checkbox | string[]，不可變為 boolean |
| textarea | textarea matInput，可設定 rows | string |
| date | mat-datepicker、matInput，宿主設定相容 DateAdapter | YYYY-MM-DD 或空字串 |
| time | matInput 搭配 Material timepicker 或原生 time，步進一分鐘 | HH:mm 或空字串 |
| 提示、錯誤 | mat-hint、mat-error，群組用有 id 的文字區域 | 可與控制項關聯 |
| 提交 | Material button + 原生表單提交事件 | 僅驗證成功時發送一次 |

radio、checkbox 不直接放在 mat-form-field 裡。每個 standalone 元件只匯入需要的模組。表單採 Angular Reactive Forms；動態欄位以 name 作為穩定識別。可沿用既有狀態模型，但須避免 signals、FormGroup 和自訂 value map 各自成為可寫的真實來源。

## 4. 公開介面與相容決策

保留 UltimateForm、selector `app-ultimate-form`、舊 Validator、MultiFieldValidator、ValidateOn.Submit／Change、所有既有 validators.ts helper 及匯出。既有輸入名稱與事件名稱不得變更。保留原本必填的 fields、isButtonVisible、isDisplayNameVisible、validateOn，以及 flexDirection、containerWidth、gapBetweenFields、globalValidators、multiFieldValidators。舊範例無需修改即可使用。

### 4.1 型別增量

下列為目標契約，請合併進實際型別。保留原 type 的字串相容性，不任意縮窄舊型別。

```ts
export type FormValue = string | string[];
export type FormValues = Record<string, FormValue>;
export type InputValues = Record<string, FormValue | null>;
export type FieldErrors = Record<string, string[]>;

export interface FieldOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface FieldConfig {
  name: string;
  displayName?: string;
  type?: string;
  hint?: string;
  width?: string;
  options?: string[] | FieldOption[];
  validators?: Validator[];
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  visibleWhen?: (values: Readonly<FormValues>) => boolean;
  requiredWhen?: (values: Readonly<FormValues>) => boolean;
  placeholder?: string;
  rows?: number;
}
```

- `fields: (FieldConfig | string)[]`。字串簡寫視為 text。displayName 未指定時使用 name。未提供選項等於空陣列。字串選項正規化為同名 label/value。若擴大 options 聯集破壞舊型別消費端，優先保留 options: string[] 並增設 optionItems: FieldOption[]，記錄差異且避免雙來源。
- name 不可空、重複或為保留鍵（__proto__、constructor、prototype）。不支援的 type、重複選項值、找不到的跨欄鍵需有可定位的設定錯誤，禁止悄悄吞掉。選項使用 value 比對，允許同名不同值。選項標籤變更不重設已選代碼。已載入但不在清單內的值保留並提示，禁止自動改選第一項。
- checkbox 順序依選項定義，去重。回傳事件和快照複製陣列。不可修改呼叫方提供的設定、值或選項。

### 4.2 Inputs 與 Outputs

| 名稱 | 方向與預設 | 語意 |
|---|---|---|
| initialValues | Input，預設 {} | 初次或新紀錄載入的值。依 name 配對。null 正規化為空值 |
| submitLabel | Input，預設 Submit | 可自訂文字，例如儲存、下一步 |
| readonly | Input，預設 false | 全表唯讀，與欄位 readonly 取 OR |
| disabled | Input，預設 false | 全表停用，禁止提交 |
| submitting | Input，預設 false | 宿主請求期間鎖定提交，避免連點及 Enter 重送 |
| valueChange | 保留 Output，FormValues | 真正編輯後的完整快照，供草稿使用。不是驗證通過通知 |
| submit | 保留 Output，FormValues | 只含目前可提交欄位，驗證通過後發送一次 |
| validityChange | 新 Output，boolean | 初始計算後通知一次，之後僅整體有效性切換才通知 |
| dirtyChange | 新 Output，boolean | 使用者修改後為 true，reset 或載入新基準後為 false。只通知變化 |

### 4.3 外部操作

```ts
getValues(): FormValues;
getSubmitValues(): FormValues;
setValues(values: InputValues, options?: { emitEvent?: boolean }): void;
patchValues(values: InputValues, options?: { emitEvent?: boolean }): void;
reset(values?: InputValues): void;
touchAll(): void;
validate(): boolean;
submitForm(): boolean;
setServerErrors(errors: FieldErrors): void;
focusFirstInvalid(): void;
```

- getValues 包含停用與隱藏的暫存值。getSubmitValues 依下表過濾，取值不觸發提交。setValues 全量替換，缺少的鍵回空；patchValues 只改存在的鍵。預設均不發 valueChange、不主動改 dirty 或基準，emitEvent=true 時一次批次最多發一次。任何真實變動仍需重算相依規則與有效性。reset(values) 以傳入值建立新基準，reset() 回到目前基準；重設 touched、dirty、提交嘗試與後端錯誤。
- initialValues 遲於 fields 抵達或先於 fields 抵達都要能回填。同內容的新物件不覆蓋編輯。已 dirty 時不因新的 initialValues 靜默抹除輸入；宿主切換活動時先確認再 reset(newValues)。父層不要將 valueChange 直接循環綁回 initialValues。
- 同名同型欄位在 fields 重新排列、標籤或選項改變時保留值及 touched。真正移除欄位時清理舊訂閱和值；暫時隱藏用 visibleWhen。清除元件時解除訂閱，避免反覆掛載事件倍增。
- touchAll 只標記適用的欄位。validate 同步執行所有適用規則並顯示錯誤，回傳 boolean，不發 submit。submitForm 統一內建與外部提交路徑，失敗聚焦第一個可操作的錯誤欄位，成功只發一次 submit。禁止從 click 和 ngSubmit 重複觸發。isButtonVisible=false 時由宿主管理 Enter 與送出，避免原生頁面刷新或觸發下一步。不要巢狀 form。

| 狀態 | 可互動 | 驗證 | getValues | submit |
|---|---|---|---|---|
| 正常可見 | 是 | 是 | 保留 | 包含 |
| 欄位 readonly | 否，可讀及複製 | 跳過不可修正的單欄規則 | 保留 | 包含 |
| disabled | 否 | 略過 | 保留 | 排除 |
| visibleWhen 為 false | 不渲染 | 略過 | 保留 | 排除 |

停用和隱藏優先於唯讀。全表唯讀只讀取，禁止提交。select、radio、checkbox 無原生 readonly 時使用靜態顯示標籤或受控互動，測試鍵盤也無法更改。宿主仍需白名單過濾 PATCH，UI 屬性不代表授權。

## 5. 驗證規則

1. **預設選填**。移除「任一欄空白就停用提交」的全域限制。required=true 或 requiredWhen 成立即必填。空字串、純空白和空陣列視為空，'0' 是有效值。只用 trim 判斷，不改動原密碼或欄位文字。
2. **舊驗證器仍生效**。既有 checkFn 回傳 true 代表有效。globalValidators 及欄位 validators 明確提供時照常執行，包含空值，確保舊 isNotEmptyValidator 及 checkboxNotEmptyValidator 有效。選填欄的格式驗證提供 optional(validator) 包裝器，空值略過，非空才執行。內建日期時間等格式規則對空白不報錯。文件列出範例，避免直接跳過全部空值驗證。
3. **跨欄位**。每次變更以同一份快照計算 visibleWhen、requiredWhen 和 multiFieldValidators。條件函式須純函式，不執行動態字串。涉入隱藏或停用欄的跨欄規則暫停。錯誤映射到 fieldsInvolved，修正時只撤對應錯誤。跨不同 UltimateForm 實例的規則交由父層執行。
4. **顯示時機**。有效性即時計算，ValidateOn.Submit 在提交或外部 validate 後才顯示，之後隨修正更新。ValidateOn.Change 在互動或失焦後顯示。內建按鈕只因全表 disabled、readonly、submitting 等不可操作狀態停用；允許使用者觸發驗證看見原因。
5. **外部錯誤**。setServerErrors 用新 map 替換舊後端錯誤，立即顯示，與本機驗證結果分開保存。該欄值實際改變時清除此欄的後端錯誤。清除其他欄或標記 touched 不得誤清。表單層、未知鍵及不可編輯欄錯誤放頂部摘要，提供宿主清除途徑。訊息以純文字輸出。
6. **時間及日期**。date 對 2024-02-29 有效，2025-02-29 無效。以本地年月日組字串，不用 toISOString 截斷。time 支援 00:00 至 23:59；24:00、09:60、殘缺值不得送出。原生控制項若把錯誤輸入轉空值，要保留 parse error。與 Oracle 的 HHmm 轉換由宿主負責。
7. **草稿**。範例只存記憶體，不保存密碼或敏感資料。不印出表單內容、不傳網路。正式應用的 API、權限、草稿持久化都由宿主處理。

## 6. P2 · 必交示例

保留現有獨立示例。另建一個可從 demo 首頁進入的「活動編輯」範例，使用 MatStepper，允許非線性切換。每步各一個 UltimateForm，最後一頁顯示變更摘要。

```ts
const fields: FieldConfig[] = [
  { name: 'product_id', displayName: '活動代號', readonly: true },
  { name: 'activity_name', displayName: '活動名稱', required: true },
  { name: 'place', displayName: '地點', hint: '可留空' },
  { name: 'mode', displayName: '報名方式', type: 'select', required: true,
    options: [{label: '公開報名', value: 'public'}, {label: '無招生', value: 'none'}] },
  { name: 'url', displayName: '報名網址', type: 'text',
    visibleWhen: v => v['mode'] === 'public',
    requiredWhen: v => v['mode'] === 'public' }
];
```

```html
<app-ultimate-form #basic
  [fields]="fields" [initialValues]="initialBasic"
  [isButtonVisible]="false" [isDisplayNameVisible]="true"
  [validateOn]="validateOn.Change"
  (valueChange)="updateDraft($event)"
  (validityChange)="basicValid = $event" />
<button mat-button type="button" (click)="saveDraft()">暫存草稿</button>
<button mat-flat-button type="button" (click)="advance()">下一步</button>
```

- 第一步預填活動代號 DEMO-001，名稱「活動測試」，地點為空，報名方式 none。可直接下一步。改為 public 時網址變必填；切回 none 時保留輸入但提交略過網址。
- 第二步加入 date_start、date_end、time_start、time_end、備註 textarea。日期必填，時間可選。日期有序，若同日且兩個時間都有值，結束不得早於開始。跨日 23:30 至次日 00:30 應通過。
- 按下一步呼叫當步 validate()，失敗停留並聚焦。暫存使用 getValues()，不要求完整、不觸發 submit。頁籤可回前一步，編輯內容不消失。
- 最終確認重新驗證所有步驟，跳至第一個錯誤。使用各步 getSubmitValues() 合併，顯示前後差異。以假服務模擬一次欄位錯誤及一次成功。儲存成功才 reset 新基準。不得將活動專用欄位、路由、日期規則或 API 寫入共用元件。

## 7. UI 與可及性

- 預設 column、100% 容器、16px 間距。row 可換行。保留舊 width，窄螢幕最大寬度 100%。驗收 390、768、1440 px，長中文提示和錯誤不裁切、無水平溢出。
- 優先使用 Material labels、hints、errors。isDisplayNameVisible=false 時仍提供 aria-label。radio／checkbox 群組有可辨識名稱及錯誤關聯。不同實例相同欄位 name 不得重複 DOM id 或互相取消 radio 選擇。
- 支援 Tab、Shift+Tab、Enter、Space、方向鍵和 Escape，焦點可見。移除目前焦點欄位時回到合理位置。錯誤不可僅靠紅色。避免每次輸入都重讀全部錯誤。

## 8. 最低自動化驗收矩陣

沿用專案測試框架，優先使用 Angular TestBed 和 Material Component Harness。驗證公開結果，避免對 Material 內部 DOM 或私有方法做快照。下列每列至少有可定位的測試，必要時參數化。

| ID | 驗收案例與預期 |
|---|---|
| T01 | 原 README 用法編譯成功，字串簡寫、預設 label、原 Inputs／Outputs 均可用 |
| T02 | text、password、number、radio、checkbox、select、dropdown 值與空值型別相容；0 保留為字串 |
| T03 | label/value 分離、同名不同值、disabled 選項與多選順序正確 |
| T04 | 選填空白可提交；必填空白、純空白、空多選不可提交；optional(email) 略過空值 |
| T05 | 舊必填 helper、global、單欄及跨欄同時存在，修正一項不抹掉其餘錯誤 |
| T06 | Submit 與 Change 的錯誤顯示時機正確。無內建按鈕仍可驗證；點擊或 Enter 不重複送出 |
| T07 | 非同步回填、null 正規化、set／patch／reset、重設基準與事件次數符合第 4 節 |
| T08 | 重排欄位、切換步驟、重送相同 initialValues 不丟 dirty 值；重掛載無重複訂閱 |
| T09 | 隱藏、停用、唯讀、條件必填與 getValues／getSubmitValues 符合狀態表 |
| T10 | 兩個同名欄位的表單實例不互相干擾，外部修改回傳陣列不改內部狀態 |
| T11 | 後端錯誤、摘要、首錯聚焦、修正後清除及提交鎖定皆有效 |
| T12 | 閏日、跨日、午夜、23:59、無效時間及本地日期無偏移 |
| T13 | 多步示例可暫存不完整資料、返回修改、跳步驗證、確認差異、錯誤重試與成功重設 |
| T14 | 重複 name、無效設定、未載入選項及同代碼更新標籤有明確結果 |

## 9. 交付與完成定義

- 用 lockfile 對應工具乾淨安裝，執行正式 build、全套非 watch 測試及既有 lint。npm 專案可參考 npm ci、npm run build -- --configuration production、npm test -- --watch=false；優先採 repository 既有 scripts。缺少 lint script 則如實記錄。
- 搜尋原始碼、設定、樣式與套件清單，確認沒有 PrimeNG runtime、CSS 或 PrimeIcons 依賴。核對 lockfile 和相依樹，若仍有轉接依賴列出來源。保留歷史遷移文件。
- 更新 README，包含安裝與主題、必要 provider、完整型別、舊版對照、簡單表單、資料回填、選填、跨欄驗證、外部按鈕、Stepper、錯誤與測試方式。標註空白欄位及提交按鈕行為變更。提供實際可執行的 demo 開啟方式。
- 提供桌面與手機示例截圖或真實手動檢查紀錄。驗證鍵盤操作與焦點。不可將未跑過的測試列為 PASS。
- 最終回報列出變更檔案、實際套件版本、P0–P3 狀態、T01–T14 對應、執行結果、相容性影響、未解問題，以及 ic-event 如何引用。若外部限制阻擋部分工作，完成其他可獨立項目後說明具體阻礙。
