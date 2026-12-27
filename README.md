# UltimateForm · Angular Material 21

這個 Angular 工作區包含 [ultimate-form 套件](projects/ultimate-form/) 與 [Demo](src/app/)。可直接執行獨立表單和活動編輯示例，也可將共用程式碼整合至其他 Angular 21 專案。示例只用合成資料，不呼叫 API。

## 執行示例

驗證環境為 Node 24.16.0、npm 12.2.3、Angular core/forms 21.2.9、CLI 21.2.7、Material/CDK 21.2.12、TypeScript 5.9.3。

```sh
npm ci
npm start
```

開啟 [localhost:4200](http://localhost:4200/)。首頁的獨立表單示範舊欄位與密碼比對。請勿輸入真實密碼。選「活動編輯」即可操作 [兩步表單](src/app/activity-editor.ts) 和 [唯讀確認頁](src/app/activity-editor.html)。

1. 使用預填的 DEMO-001 直接下一步，或改成公開報名，試著留空網址。改回無招生後網址會從提交資料排除。
2. 填寫起訖日期。可測試同日 23:30 到 00:30 的錯誤，再將結束日期改為隔天。時間和備註均可留空。
3. 點步驟標題可跳步。「暫存草稿」只在此元件記憶體保留完整快照，切換示例或重新整理會清除。確認時會驗證全部步驟，缺資料時返回第一個錯誤。
4. 第一次有效儲存會模擬活動名稱錯誤。修改名稱後再按確認儲存，成功才更新基準並清空差異。

[手機截圖](docs/activity-390.png) · [桌面截圖](docs/activity-1440.png)

## 開發套件

[公開入口](projects/ultimate-form/src/public-api.ts) 匯出表單、型別和驗證器。編輯器、`npm start`、`npm run watch` 和 `npm test` 直接使用這個入口，修改套件時無須另開終端建置。`npm run build` 會先建置套件，再以 `dist/ultimate-form` 編譯正式版 Demo。單獨建置套件請用 `npm run build:lib`。詳見 [使用說明](USAGE.md)。

## 宿主設定與 ic-event 整合

在此工作區執行 `npm run pack:lib`，將產生的 `dist/ultimate-form-0.0.1.tgz` 複製到 Angular 21.2 宿主專案根目錄，再執行以下指令。套件尚未發布至 npm。

```sh
npm install ./ultimate-form-0.0.1.tgz @angular/material@21.2.12 @angular/cdk@21.2.12
```

宿主需提供相容的 Angular core、common、forms 和 RxJS 7.8。所有公開元件、型別及驗證器都從 `ultimate-form` 引入。

- 在全域 styles.css 載入一次 `@import '@angular/material/prebuilt-themes/azure-blue.css';`。已有 Material 3 主題可沿用。元件不設定 body 或品牌主題，不需要外部字型、圖示 CDN 或動畫 provider。
- date 欄位需要 DateAdapter。參閱 [app.config.ts](src/app/app.config.ts)，從 `@angular/material/core` 引入 `provideNativeDateAdapter` 並加入 application providers。也可提供等效的 Date adapter。
- ic-event 宿主負責 API、授權、依照可寫欄位白名單產生 PATCH，以及 Oracle HHmm 和 HH:mm 格式轉換。勿將唯讀代號或隱藏草稿直接送往 API。

## 簡單表單與回填

以下元件可放在此專案的 `src/app/` 下。

```ts
import { Component } from '@angular/core';
import { UltimateForm, FieldConfig, FormValues, ValidateOn,
  isEmailValidator, optional, fieldsMatchValidator } from 'ultimate-form';

@Component({
  selector: 'app-profile-example',
  imports: [UltimateForm],
  template: `
    <app-ultimate-form #form [fields]="fields" [initialValues]="record"
      [multiFieldValidators]="rules" [validateOn]="mode"
      [isButtonVisible]="true" [isDisplayNameVisible]="true"
      submitLabel="儲存" (submit)="save($event)" />
  `
})
export class ProfileExample {
  mode = ValidateOn.Submit;
  record = { name: 'Demo', email: null };
  fields: FieldConfig[] = [
    { name: 'name', required: true },
    { name: 'email', validators: [optional(isEmailValidator)] },
    { name: 'repeat', displayName: '再次輸入信箱' }
  ];
  rules = [fieldsMatchValidator(this.fields[1], this.fields[2])];
  saved?: FormValues;
  save(values: FormValues) { this.saved = values; }
}
```

若改用外部按鈕，將上例的 `[isButtonVisible]` 改為 `false`，在元件外放置 `<button type="button" mat-flat-button (click)="form.submitForm()">儲存</button>`，並將 `MatButtonModule` 從 `@angular/material/button` 加到宿主 imports。勿巢狀 form。內建按鈕隱藏時 Enter 不會自動送出。Stepper 的下一步只呼叫 `validate()`，失敗呼叫 `focusFirstInvalid()`，成功才前進。跨實例規則由宿主驗證。

### Sections 與 responsive Grid

需要多欄、分區或響應式欄位時，可改用 `sections`。每個 section 預設使用 12 欄 CSS Grid；`colSpan`、`rowSpan` 與 `order` 可給固定數字，或分別設定 `mobile`、`tablet`、`desktop`。未指定的 breakpoint 分別回退到 desktop 值，再回退到預設值。

```ts
sections: FormSection[] = [
  {
    id: 'contact',
    title: '聯絡資料',
    description: '通知會寄到以下信箱。',
    layout: {
      columns: 12,
      gap: '16px',
      breakpoint: 'container',
    },
    fields: [
      {
        name: 'name',
        required: true,
        layout: {
          colSpan: { mobile: 12, tablet: 6, desktop: 6 },
          rowSpan: { desktop: 2 },
          order: { mobile: 2, desktop: 1 },
        },
      },
      {
        name: 'phone',
        required: true,
        layout: { colSpan: { mobile: 12, tablet: 6, desktop: 6 }, order: 2 },
      },
      { name: 'email', required: true, layout: { colSpan: 12, order: 3 } },
    ],
  },
];
```

```html
<app-ultimate-form
  [sections]="sections"
  [isButtonVisible]="true"
  [isDisplayNameVisible]="true"
  [validateOn]="validateOn.Change"
/>
```

`sections` 與舊的 `fields` API 擇一使用。`fields` 和 `flexDirection` 仍可用於既有的平面表單；新 Grid 只負責表單內欄位排列，頁面的主欄、側欄和摘要卡片應由宿主元件用 CSS Grid 管理。

#### Responsive layout schema

`FormSection.layout` 支援完整的 section-level Grid 設定：

| 屬性 | 說明 |
| --- | --- |
| `columns` | 每個 breakpoint 的 Grid 欄數，預設為 12 |
| `gap` | section 內 Grid 的間距 |
| `breakpoint: 'viewport'` | 使用 viewport media query；預設模式 |
| `breakpoint: 'container'` | 使用 CSS Container Query，依 section 自身寬度響應 |
| `containerQuery: true` | `breakpoint: 'container'` 的別名 |

欄位的 `layout` 支援：

```ts
{
  name: 'address',
  layout: {
    colSpan: { mobile: 12, tablet: 8, desktop: 6 },
    rowSpan: { mobile: 1, desktop: 2 },
    order: { mobile: 3, desktop: 1 },
  },
}
```

- `colSpan`：跨欄數，會限制在 1–12。
- `rowSpan`：跨列數，預設為 1。
- `order`：同一 Grid 中的響應式排列順序，預設為 0。
- `mobile` 使用 600px 以下規則，`tablet` 使用 1024px 以下規則；未指定值會回退到 desktop 或預設值。

使用 `breakpoint: 'container'` 時，元件會在 section 的 Grid 上設定 `container-type: inline-size`，並以 CSS `@container` 根據 section 實際寬度套用 mobile／tablet／desktop 的欄位、跨列與順序。這適合同一表單被放進側欄、dialog 或可調整寬度的卡片中，而不必依賴整個 viewport。

### Headless mode 與 design tokens

預設 `renderMode` 為 `styled`，會使用套件內建的 Material 3 field shell。需要由產品或宿主 CSS 完全控制外觀時，可切換成 `headless`：

```html
<app-ultimate-form
  [fields]="fields"
  renderMode="headless"
  [designTokens]="tokens"
  [isButtonVisible]="true"
  [isDisplayNameVisible]="true"
  [validateOn]="validateOn.Change"
/>
```

Headless mode 會輸出原生 `input`、`textarea`、`select`、`radio` 與 `checkbox`，但仍保留 Reactive Forms binding、CVA、驗證、ARIA、disabled／readonly 與 focus 行為。它不會輸出 Material `mat-form-field`，適合搭配 Tailwind、Bootstrap 或產品自訂 CSS；目前套件的 Angular Material peer dependency 仍保留，以維持 styled mode 的相容性。

### Field registry：自訂欄位元件與區域覆寫

使用 `provideUltimateFormFields` 註冊全域欄位元件，或將 registry 傳給單一 `UltimateForm` 的 `customFields`。區域 registry 優先於全域 registry，也能覆寫內建的 `text`、`select`、`radio` 或其他 type。

```ts
@Component({
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `<input [formControl]="f.control" [attr.aria-label]="f.label" />`,
})
export class CurrencyField {
  @Input({ required: true }) f!: UltimateFieldContext;
  @Input() showLabel = true;
  @Input() renderMode: UltimateFormRenderMode = 'styled';
}

bootstrapApplication(App, {
  providers: [provideUltimateFormFields({ currency: CurrencyField })],
});
```

```html
<app-ultimate-form [fields]="fields" [customFields]="{ text: LocalTextField }" />
```

`f.control` 是 UltimateForm 管理的原生控制項；自訂元件不應另建一份表單狀態。registry 同樣套用於 `FormArray` item，因此 validators、CVA、pending、disabled/readonly 與 focus 行為仍會同步。Demo 的 Headless 頁面包含一個以 registry 注入的評分欄位。

#### 欄位 lifecycle 與錯誤 focus

`fieldLifecycleChange` 會回報欄位元件的 `mount`、`valueChange`、`focus`、`blur` 與 `destroy`：

```html
<app-ultimate-form
  [customFields]="customFields"
  (fieldLifecycleChange)="onFieldLifecycle($event)"
  ...
/>
```

事件型別為 `UltimateFieldLifecycleEvent`。FormArray item 事件會額外帶上 `arrayName` 與 `itemIndex`。自訂欄位可使用 `f.focus()` 聚焦主要控制項；`focusFirstInvalid()` 也會尋找 `input`、`textarea`、`button`、`mat-select`、`[data-uf-focus-target]` 或 tabindex target。若元件有多個互動元素，請在預設錯誤輸入上加上 `data-uf-focus-target`，讓錯誤 focus 結果穩定。

#### 自訂欄位 CVA 與外層 FormControlName

自訂欄位可實作 Angular 的 `ControlValueAccessor` 形狀。UltimateForm 會自動連接 registry component 的 `writeValue`、`registerOnChange`、`registerOnTouched` 與 `setDisabledState`，也會傳入原生 `control` input：

```ts
export class CounterField implements ControlValueAccessor {
  @Input() control!: AbstractControl;
  @Input() disabled = false;
  value = '';

  writeValue(value: unknown) { this.value = String(value ?? ''); }
  registerOnChange(fn: (value: string) => void) { this.onChange = fn; }
  registerOnTouched(fn: () => void) { this.onTouched = fn; }
  setDisabledState(isDisabled: boolean) { this.disabled = isDisabled; }

  private onChange = (_value: string) => {};
  private onTouched = () => {};
}
```

元件互動時呼叫註冊的 `onChange`，失焦時呼叫 `onTouched`；值、dirty、touched、disabled 與外層 `formControlName` 會雙向同步。Demo 的 Headless 頁面以外層 `FormGroup` 包住 `UltimateForm`，可直接觀察 `status`、`valid`、`dirty` 與 `touched`。

#### 自訂欄位 async validator

非同步規則仍放在 `FieldConfig.asyncValidators`，不需要由 custom CVA 自行管理 subscription。元件會收到 `loading` / `pending` 與 `f.pending`，錯誤則同步在 `asyncErrors` / `f.asyncErrors` 及 `f.errors`；值快速變更時，UltimateForm 會取消舊驗證並忽略過期結果：

```ts
const fields: FieldConfig[] = [{
  name: 'username',
  type: 'username-picker',
  asyncValidators: [availabilityValidator],
}];

@Input() loading = false;
@Input() asyncErrors: string[] = [];
```

custom component 應在 `loading` 或 `pending` 時呈現等待狀態，並用 `asyncErrors` / `f.errors` 顯示錯誤；不要在元件內重複呼叫 async validator。Demo 的 Headless 評分欄位選擇 2 會觸發延遲錯誤，重新選擇其他值則會驗證並清除舊錯誤。

#### 自訂欄位同步 + 非同步驗證整合 API

同步規則與非同步規則可以同時放在同一個 FieldConfig。UltimateForm 會先完成同步驗證；同步驗證失敗時不會啟動該欄位的 async validator，避免不必要的請求。同步通過後才會進入 pending，並在結果回來時更新 asyncErrors：

```ts
const fields: FieldConfig[] = [{
  name: 'satisfaction',
  type: 'rating',
  required: true,
  validators: [{
    checkFn: value => String(value) !== '1',
    errorMessage: '評分不可為 1。',
  }],
  asyncValidators: [{
    checkFn: async value => {
      await checkRatingOnServer(value);
      return String(value) !== '2';
    },
    errorMessage: '評分 2 需要人工確認。',
  }],
}];
```

註冊元件可使用合併後的 f.validation 快照，不必自行拼接狀態：

```ts
interface UltimateFieldValidationState {
  syncErrors: string[];
  asyncErrors: string[];
  errors: string[];
  pending: boolean;
  valid: boolean;
  invalid: boolean;
}

@Input({ required: true }) f!: UltimateFieldContext;
// f.validation.pending / f.validation.syncErrors / f.validation.asyncErrors
```

errors 仍是相容的完整錯誤列表；也可使用 errors、asyncErrors、pending inputs。值快速變更時，舊的 Promise／Observable 結果會被取消或忽略，不會覆寫最新的 valid、invalid 或 errors。Headless Demo 的評分欄位可選 1 測試同步錯誤、選 2 測試非同步錯誤，選 3–5 則會通過兩層驗證。

#### 自訂欄位錯誤顯示策略

自訂欄位可依來源分組顯示錯誤：

- `f.validation.errorGroups.sync`：required、內建、global、field 與跨欄同步規則
- `f.validation.errorGroups.async`：`asyncValidators` 產生的錯誤
- `f.validation.errorGroups.server`：`setServerErrors()` 回傳的後端錯誤
- `f.validation.errorGroups.all`：三類錯誤去重後的完整集合

`f.errors` 仍是目前應顯示的錯誤列表，套件會依 `validateOn`、touched/dirty 與 submit 嘗試控制顯示時機。UltimateForm 會把可見欄位錯誤自動加入頂端 `role="alert"` 的錯誤摘要，格式為「欄位名稱 · 錯誤訊息」；因此 custom component 不需要自行建立第二份摘要。

FieldOutlet 會建立 `fieldId-sync-errors`、`fieldId-async-errors` 與 `fieldId-server-errors` 節點，並只把目前可見分組的 ID 放入 `aria-describedby`；`aria-invalid`、`aria-busy` 也會同步。元件若自行渲染錯誤，請沿用 `ariaDescribedBy`，不要另造錯誤 ID：

```ts
@Input() ariaDescribedBy = '';
@Input({ required: true }) f!: UltimateFieldContext;

// 顯示分組
f.validation.errorGroups.sync;
f.validation.errorGroups.async;
f.validation.errors;
```

錯誤摘要每一列都是可操作的按鈕。點擊一般欄位項目會呼叫該欄位的 focus handler；點擊 FormArray 項目則會定位到指定的 item index 與 field name，並將 item 捲動到可視範圍。摘要項目的 data-error-source 會是 sync、async、server 或 array，可用於自訂樣式與測試。Headless Demo 可直接點擊同步／非同步錯誤摘要驗證這個流程。

摘要按鈕支援 Enter 與 Space；啟動後會以 aria-current="true" 標示目前定位的錯誤。焦點進入欄位後按 Escape，會回到原本啟動它的摘要按鈕，讓鍵盤使用者可以在摘要與欄位間往返。這套行為同樣適用於 FormArray item。

摘要也可依錯誤來源篩選並折疊：

<app-ultimate-form
  [errorSummaryGroups]="['sync', 'async', 'server']"
  [errorSummaryCollapsible]="true"
  [errorSummaryExpanded]="true"
  ...
/>

可用來源為 sync、async、server 與 array。摘要中的篩選按鈕使用 aria-pressed，折疊按鈕使用 aria-expanded／aria-controls；篩選只影響顯示，不會改變外層 FormControl 的 valid、invalid 或 errors。

自訂欄位也會收到 `loading`、`disabled` 與 `readonly` inputs。`loading` 會跟隨欄位 async validator 的 pending 狀態；`disabled` 會跟隨 control disabled、表單 disabled、條件停用與隱藏狀態；`readonly` 會跟隨欄位或表單 readonly。相同狀態也可從 `f.pending`、`f.disabled` 與 `f.readonly` 讀取：

```ts
@Input() loading = false;
@Input() disabled = false;
@Input() readonly = false;
```

FormArray item 會套用相同的狀態同步規則。自訂元件應將 `disabled` 傳給互動元素、以 `loading` 顯示等待狀態，並在 `readonly` 時阻止修改但保留值。

#### Accessibility contract

自訂欄位會收到 `a11y` 物件與可直接綁定的 aria inputs：`fieldId`、`ariaLabel`、`ariaDescribedBy`、`ariaInvalid`、`ariaDisabled`、`ariaReadOnly`、`ariaBusy`、`ariaRequired`。`ariaDescribedBy` 會自動包含 hint 與錯誤訊息 id；`FieldOutlet` 會建立對應的可讀取錯誤節點，讓自訂元件不必自行複製驗證訊息。

```html
<div
  [id]="fieldId"
  [attr.aria-label]="ariaLabel"
  [attr.aria-describedby]="ariaDescribedBy"
  [attr.aria-invalid]="ariaInvalid"
  [attr.aria-disabled]="ariaDisabled"
  [attr.aria-readonly]="ariaReadOnly"
  [attr.aria-busy]="ariaBusy"
  [attr.aria-required]="ariaRequired"
></div>
```

錯誤狀態更新時，`aria-invalid` 會變成 `true`，`aria-describedby` 會加入 `${fieldId}-errors`；hint 則使用 `${fieldId}-hint`。若元件有自己的可見錯誤文字，仍應沿用 `ariaDescribedBy`，避免螢幕閱讀器失去欄位與錯誤的關聯。

`designTokens` 會轉成 `--uf-*` CSS custom properties，styled 與 headless mode 都能讀取：

```ts
const tokens = {
  primary: '#7c3aed',
  surface: '#ffffff',
  surfaceMuted: '#f5f3ff',
  text: '#1f2937',
  textMuted: '#6b7280',
  border: '#c4b5fd',
  error: '#dc2626',
  radius: '14px',
  fieldHeight: '46px',
  fieldPadding: '10px 12px',
  focusRing: '3px solid #a78bfa',
};
```

可用 token：`primary`、`surface`、`surfaceMuted`、`text`、`textMuted`、`border`、`error`、`radius`、`fieldHeight`、`fieldPadding`、`focusRing`。未指定的 token 會回退到 Material theme 或套件預設值。

### 條件式欄位與動態顯示

`FieldConfig` 支援依表單值控制欄位：

```ts
const fields: FieldConfig[] = [
  { name: 'accountType', type: 'radio', options: ['personal', 'company'] },
  {
    name: 'companyName',
    visibleWhen: (values) => values.accountType === 'company',
    preserveValue: false,
  },
  {
    name: 'personalCode',
    disabledWhen: (values) => values.accountType === 'company',
  },
];
```

- `visibleWhen` 為 `false` 時，欄位會隱藏，並略過驗證與提交。
- `disabledWhen` 為 `true` 時，欄位會停用，並略過驗證與提交；值仍保留在 `getValues()`。
- `preserveValue` 預設為 `true`。設定為 `false` 時，欄位隱藏後會清空值。
- 條件會在欄位變更、`patchValues`、`reset` 與 CVA 回填後重新計算。

條件函式應保持純函式。需要切換類型時清除敏感或不再適用的資料，使用 `preserveValue: false`；需要暫時隱藏但保留輸入時使用預設值。

### 為什麼使用 UltimateForm

Angular Reactive Forms 提供完整的表單控制基礎；UltimateForm 則在其上封裝常見業務表單的 schema-driven UI。它適合快速建立一致、響應式、具驗證能力的 CRUD、報名與設定表單。

| 面向 | UltimateForm | Angular Reactive Forms |
| --- | --- | --- |
| 開發速度 | 以 `FieldConfig` / `FormSection` 產生一致 UI | 需要自行撰寫 template 與錯誤呈現 |
| 版面 | 內建 sections、responsive Grid、card、chip | 控制表單狀態，版面由宿主自行設計 |
| 常見驗證 | required、條件必填、跨欄、server errors 已整合 | validator 原語完整，但 UI 行為需自行組合 |
| 複雜資料 | 支援 nested `FormValues[]` 與 `FormArrayConfig` | `FormGroup` / `FormArray` 彈性最高 |
| 自訂整合 | UltimateForm 與 FormArrayField 都可接 `ControlValueAccessor` | 原生 Reactive Forms API |
| 適用場景 | 大量結構相似的業務表單 | 高度客製、巢狀或特殊互動表單 |

UltimateForm 不取代 Reactive Forms；它是建立在 Angular Forms 之上的 UI layer。需要自訂欄位、async validator、複雜巢狀流程時仍可直接使用 Reactive Forms；需要快速產生一致表單時，則可使用 UltimateForm。

### Radio / checkbox 選項樣式

`radio` 與 `checkbox` 預設使用 Material 控制項，也可透過 `choiceLayout.variant` 改成 `card` 或 `chip`。選項可加上 `description`、`caption` 和 `icon`；三種樣式都保留原生鍵盤與無障礙控制。

```ts
{
  name: 'session',
  type: 'radio',
  choiceLayout: { variant: 'card', columns: { mobile: 1, desktop: 2 } },
  options: [
    { value: 'onsite', label: '04/17（六）', description: '13:30–16:30・台北實體' },
    { value: 'online', label: '04/18（日）', description: '13:30–16:30・線上直播' },
  ],
}
```

## 公開型別

```ts
export type FormValue = string | string[] | FormValues | FormValues[];
export interface FormValues { [key: string]: FormValue; }
export type InputValues = Record<string, FormValue | null>;
export type FieldErrors = Record<string, string[]>;
export interface FieldOption {
  label: string;
  value: string;
  disabled?: boolean;
  description?: string;
  caption?: string;
  icon?: string;
}
export type FormBreakpoint = 'mobile' | 'tablet' | 'desktop';
export type ResponsiveColSpan = number | Partial<Record<FormBreakpoint, number>>;
export type ChoiceVariant = 'default' | 'card' | 'chip';
export type ChoiceColumns = number | Partial<Record<FormBreakpoint, number>>;
export interface ChoiceLayout {
  variant?: ChoiceVariant;
  columns?: ChoiceColumns;
  gap?: string;
}
export interface FieldLayout {
  colSpan?: ResponsiveColSpan;
}
export interface FieldConfig {
  name: string;
  displayName?: string;
  type?: string;
  hint?: string;
  width?: string;
  options?: string[] | FieldOption[];
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  visibleWhen?: (values: Readonly<FormValues>) => boolean;
  disabledWhen?: (values: Readonly<FormValues>) => boolean;
  preserveValue?: boolean;
  requiredWhen?: (values: Readonly<FormValues>) => boolean;
  placeholder?: string;
  rows?: number;
  validators?: Validator[];
  asyncValidators?: AsyncValidator[];
  layout?: FieldLayout;
  choiceLayout?: ChoiceLayout;
}
export interface FormSection {
  id: string;
  title?: string;
  description?: string;
  fields: (FieldConfig | string)[];
}
export interface FormArrayConfig {
  name: string;
  displayName?: string;
  itemFields: (FieldConfig | string)[];
  initialItems?: InputValues[];
  minItems?: number;
  maxItems?: number;
  addLabel?: string;
  removeLabel?: string;
  asyncValidators?: ArrayAsyncValidator[];
}

export interface Validator {
  checkFn: (value: any) => boolean;
  errorMessage: string;
}

export type AsyncValidationResult = boolean | Promise<boolean> | Observable<boolean>;

export interface AsyncValidator {
  checkFn: (value: any, values: Readonly<FormValues>) => AsyncValidationResult;
  errorMessage: string;
}

export interface ArrayAsyncValidator {
  checkFn: (items: Readonly<FormValues[]>) => AsyncValidationResult;
  errorMessage: string;
}

export interface MultiFieldValidator extends Validator {
  fieldsInvolved: string[];
}

export enum ValidateOn {
  Submit = 'submit',
  Change = 'change',
}
```

`fields` 接受 `(FieldConfig | string)[]`。字串等同 text，預設標籤為 name。name 須非空且唯一，不可為 `__proto__`、`constructor`、`prototype`。未知類型、重複選項代碼和不存在的跨欄鍵會拋出設定錯誤。設定變更請提供新陣列或物件。條件與驗證函式需保持純函式。

| type | 內容與值 |
| --- | --- |
| text、password、textarea | 原始字串，textarea 可指定 rows |
| number | 字串，含 '0'、小數和空字串，使用 decimal inputmode |
| select、dropdown、radio | 選項 value 字串，未選為空字串 |
| checkbox | string[]，依選項排序並去重 |
| date、time | 有效提交時為本地 YYYY-MM-DD、24 小時制 HH:mm 或空字串。草稿可包含未完成值 |

選項可用字串陣列或 label/value 物件陣列，支援 disabled。缺少選項時保留原代碼並提示。沒有選項時使用空陣列。未指定 width 時採容器配置。

## 輸入、事件與控制

| 輸入 | 行為 |
| --- | --- |
| fields 或 sections、isButtonVisible、isDisplayNameVisible、validateOn | `fields` 與 `sections` 擇一；隱藏標籤仍提供可讀名稱 |
| arrays | `FormArrayConfig[]` | 可重複的 item 表單；每個 item 使用同一組 `itemFields` |
| flexDirection、containerWidth、gapBetweenFields | 預設 column、100%、16px。row 可換行 |
| initialValues、submitLabel | 預設 {}、Submit。null 轉為空值 |
| globalValidators、globalAsyncValidators、multiFieldValidators | 預設無。checkFn 回傳 true 表示通過 |
| readonly、disabled、submitting | 預設 false。任一為真即禁止提交，submitting 僅鎖定送出 |

`UltimateForm` implements `ControlValueAccessor`，因此可以直接放入 Angular Reactive Form：

```html
<app-ultimate-form formControlName="profile" [sections]="sections" ... />
```

### NG_ASYNC_VALIDATORS 與外層 FormGroup

`UltimateForm` 同時註冊 Angular 的 `NG_VALIDATORS` 與 `NG_ASYNC_VALIDATORS`。放在外層 `FormGroup` 的 `formControlName` 下，外層就會同步 `pending`、`valid`、`invalid` 與 `errors`。

```ts
import { FormControl, FormGroup } from '@angular/forms';
import { AsyncValidator, FieldConfig, FormValues } from 'ultimate-form';

const usernameAvailable: AsyncValidator = {
  errorMessage: '這個使用者名稱已被使用。',
  checkFn: async (value) => {
    const response = await fetch(`/api/users/available?name=${encodeURIComponent(value)}`);
    return response.ok && (await response.json()).available === true;
  },
};

const fields: FieldConfig[] = [{ name: 'username', asyncValidators: [usernameAvailable] }];
const form = new FormGroup({
  profile: new FormControl<FormValues>({ username: '' }, { nonNullable: true }),
});
```

```html
<div [formGroup]="form">
  <app-ultimate-form
    formControlName="profile"
    [fields]="fields"
    [isButtonVisible]="false"
    [isDisplayNameVisible]="true"
    [validateOn]="validateOn.Change"
  />
</div>
<p>FormGroup: {{ form.status }}</p>
<p>Pending: {{ form.pending }}</p>
<pre>{{ form.controls.profile.errors | json }}</pre>
```

`AsyncValidator.checkFn` 可回傳 `Promise<boolean>` 或 `Observable<boolean>`，回傳 `true` 表示通過。非同步驗證期間 `form.pending` 為 `true`；完成後會變成 `VALID` 或 `INVALID`。錯誤放在 `form.controls.profile.errors?.ultimateForm`，因為 Angular 會將子控制項錯誤保留在該控制項上，而 `FormGroup` 負責聚合狀態。

`FormArrayConfig` 提供可重複的 item 表單：

```ts
arrays: FormArrayConfig[] = [{
  name: 'attendees',
  displayName: '參加者',
  minItems: 1,
  itemFields: [
    { name: 'name', required: true },
    { name: 'email', required: true },
  ],
}];
```

提交值會包含 `attendees: FormValues[]`。每個 item 會使用 Angular `FormArray<FormGroup>` 管理，並支援新增、移除、item 欄位驗證與 disabled 狀態。`itemFields` 使用相同的 `FieldConfig`，因此也支援 async validator：

#### FormArray item lifecycle 與錯誤定位

每個 item 都有穩定的內部 `itemId`，因此新增、複製、移除和排序不會依賴 index 追蹤 DOM，也能降低輸入 focus 跳動。內建 item header 提供：

- 新增 item
- 移除 item（受 `minItems` 保護）
- 複製 item（受 `maxItems` 保護）
- 上移／下移排序
- 移除或排序時立即取消該 item 與陣列層級的 pending async validator
- `focusFirstInvalid()` 自動定位到第一個錯誤 item 欄位

`UltimateForm` 提供可由宿主呼叫的控制方法：

```ts
@ViewChild('form') form!: UltimateForm;

this.form.addArrayItem('attendees', { name: '新參加者', email: '' });
this.form.copyArrayItem('attendees', 0);
this.form.moveArrayItem('attendees', 2, 0);
this.form.removeArrayItem('attendees', 1);
this.form.focusArrayError('attendees');
```

也可以監聽 lifecycle event：

```html
<app-ultimate-form
  #form
  [arrays]="arrays"
  (arrayLifecycleChange)="onArrayLifecycle($event)"
  ...
/>
```

事件格式如下：

```ts
{
  name: 'attendees',
  event: {
    action: 'copy', // add | remove | copy | move
    itemId: 'uf-array-item-3',
    index: 1,
  },
}
```

當 async validator 正在等待時移除 item，舊的 Promise／Observable 結果會被忽略，不會覆寫目前陣列的 valid、pending 或 errors 狀態。錯誤仍會保留具體的 `index`、欄位名稱與訊息，呼叫 `focusFirstInvalid()` 時會優先聚焦對應欄位。

```ts
const attendeeEmailAvailable: AsyncValidator = {
  errorMessage: '這個 email 已經註冊過了。',
  checkFn: async (value) => {
    const response = await fetch(`/api/email/available?email=${encodeURIComponent(value)}`);
    return response.ok && (await response.json()).available === true;
  },
};

const arrays: FormArrayConfig[] = [{
  name: 'attendees',
  minItems: 1,
  asyncValidators: [
    {
      errorMessage: '參加者 email 不可重複。',
      checkFn: async (items) => {
        const emails = items.map((item) => String(item.email).trim().toLowerCase()).filter(Boolean);
        return emails.length === new Set(emails).size;
      },
    },
  ],
  itemFields: [
    { name: 'name', required: true },
    {
      name: 'email',
      required: true,
      asyncValidators: [attendeeEmailAvailable],
    },
  ],
}];
```

`FormArrayConfig.asyncValidators` 會收到完整的 items，可用來驗證重複值或跨 item 規則。每個 item 的 async validator 仍會獨立執行；任一項目等待中，外層 `UltimateForm` 與 `formControlName` 的控制項會是 `PENDING`。驗證失敗時，錯誤會同步到 `control.errors?.ultimateForm.arrays`，並提供具體 item 與欄位：

```ts
control.errors?.ultimateForm.arrayErrors.attendees;
// [{ index: 1, fields: { email: ['這個 email 已經註冊過了。'] } }]
```

陣列值改變後會取消舊結果並重新驗證。

`FormArrayField.formArray` 內的原生 Angular controls 也會同步狀態：item 欄位的 `FormControl.errors`、item `FormGroup.errors`，以及整個 `FormArray.pending/invalid/errors` 都會反映目前的 async 驗證結果。

```ts
const arrayField = /* 透過 ViewChild 取得 FormArrayField */;
arrayField.formArray.pending;
arrayField.formArray.invalid;
arrayField.formArray.errors?.ultimateForm.arrayErrors;
arrayField.formArray.at(0).get('email')?.errors?.ultimateForm.messages;
```

陣列層級錯誤使用 `index: -1` 表示整個陣列：

```ts
// [{ index: -1, fields: {}, messages: ['參加者 email 不可重複。'] }]
control.errors?.ultimateForm.arrayErrors.attendees;
```

- `valueChange: FormValues` 在真實編輯後傳完整快照。勿直接回綁 initialValues，也勿保存密碼。相同內容重送和已編輯時收到新資料都會保留輸入。切換紀錄要先確認再 reset。
- `submit: FormValues` 只在驗證通過後發出。隱藏或 disabled 的欄位略過驗證和提交；值是否保留由 `preserveValue` 決定，預設保留。欄位 readonly 跳過單欄規則，仍包含在提交資料中。
- `validityChange: boolean` 初次計算及整體有效性改變時通知。`dirtyChange: boolean` 只在首次編輯變為 true 及重設回 false 時通知。
- `pendingChange: boolean` 在 async validator 開始或完成時通知。

| 方法 | 用法 |
| --- | --- |
| getValues() / getSubmitValues() | 回傳 FormValues 快照。後者排除隱藏和停用欄，不觸發驗證或提交 |
| setValues(values: InputValues, options?) / patchValues(values: InputValues, options?) | 全量替換缺鍵清空 / 局部改值。預設不改基準、dirty 或發送 valueChange，傳入 {emitEvent:true} 每批最多通知一次 |
| reset(values?: InputValues) | 有值時建立新基準，省略時還原。清除 touched、dirty、提交嘗試和伺服器錯誤 |
| touchAll() / validate() | 標記適用欄位 / 顯示錯誤並回傳 boolean |
| submitForm() / focusFirstInvalid() | 統一提交並回傳 boolean / 聚焦可操作的第一個錯誤 |
| setServerErrors(errors: FieldErrors) | 取代後端錯誤，例如 {email:['已使用']}。實際改值才清該欄。未知、空鍵和不可編輯欄錯誤顯示於摘要，以 {} 清除 |

## 遷移與驗證行為

保留 UltimateForm 和 app-ultimate-form 選擇器。舊的相對路徑請改為從套件入口匯入，內部欄位元件不對外匯出。PrimeNG 與 PrimeIcons 已移除，原有 p-* 樣式需改為宿主 Material 主題。自行讀取 options 的舊程式須先區分字串和物件。

- **欄位預設選填，空欄不會停用提交按鈕。** required 或 requiredWhen 要求非空值，空白字串和空陣列不合格。只用 trim 判斷，不改密碼。舊的 isNotEmptyValidator、checkboxNotEmptyValidator、globalValidators 和其他明確設定的驗證仍會檢查空值。選填格式規則請用 optional。
- ValidateOn.Submit 在嘗試提交或 validate 後顯示錯誤，ValidateOn.Change 在互動或失焦時顯示。兩者皆即時計算有效性。跨欄規則以 fieldsInvolved 對應錯誤，涉及隱藏或停用欄位時暫停。
- 舊版初始化時可能發出 valueChange。現在初始化不發草稿事件，讀取起始值請用 getValues。

## Signal-first Angular API

Angular 21 版本的元件邊界採用 signal API：公開輸入使用 `input()`／`input.required()`，事件使用 `output()`，動態欄位查詢使用 `viewChild()`／`viewChildren()`。自訂欄位元件可直接使用 signal input：

```ts
export class RatingField {
  f = input.required<UltimateFieldContext>();
  disabled = input(false);
  value = signal('');
}
```

template 讀取 signal 時要呼叫它，例如 `f().label`、`disabled()`。CVA 的 `registerOnChange`、`registerOnTouched` callback 仍保留為 Angular Forms 協定；`FormControl`、`Field` 與 async subscription 也維持原生／命令式模型，不以 signal 包裝，避免破壞 Reactive Forms API。錯誤摘要的項目、焦點項目與折疊狀態則使用 signal，確保互動更新能在 signal-driven 或 zoneless 變更偵測下正確反映。

### Zoneless change detection

Angular 21 使用 zoneless change detection 預設值。UltimateForm 也支援此模式：模板狀態採 signal，來自 Reactive Forms observable、FormArray 更新與 async validator 的變更則會透過 `ChangeDetectorRef.markForCheck()` 通知 Angular。

套件不會自行覆寫宿主應用程式的 change-detection provider。Angular 21 可直接使用預設設定；若要在較舊版本明確啟用，可在 bootstrap 加入：

```ts
import { provideZonelessChangeDetection } from '@angular/core';

bootstrapApplication(App, {
  providers: [provideZonelessChangeDetection()],
});
```

demo 已移除 production build 的 `zone.js` polyfill。Karma 測試仍保留 `zone.js/testing` 以維持既有 runner，相容性測試則明確使用 `provideZonelessChangeDetection()`，並以 `fixture.whenStable()` 驗證外部 `FormControl` 更新與非同步驗證結果能自動刷新。

## 驗證與後續

```sh
npm run build -- --configuration production
npm test
npm run test:ci
npm run test:watch
npm run test:browser
```

`npm test` 與 `npm run test:ci` 使用同一個非 watch runner：固定以 `ChromeHeadlessCI` 執行（明確使用 Chrome unified headless mode，並包含 Linux/macOS runner 所需的 sandbox、共享記憶體與 GPU 旗標）、關閉 progress/source map、使用 `127.0.0.1` 的動態 Karma port、限制單一 browser concurrency，並以 lock 避免同一工作區重複啟動測試。runner 在正常結束、失敗或收到中斷訊號時，會清理自己建立的 Angular/esbuild 子程序，避免殘留 worker 造成下一次建置在 `Building...` 階段以 `134` 中止。`npm run test:watch` 才會啟用互動式 watch；CI 請使用 `npm ci` 後執行 `npm run test:ci`。

CI 會在 Ubuntu、macOS 與 Windows 的 Node 22 matrix 上執行 `npm run test:runner` 與 `npm run test:ci`，並透過 `browser-actions/setup-chrome@v2` 安裝 stable Chrome。POSIX 使用 detached process group 清理子程序，Windows 使用 `taskkill /T /F`，lock 放在各平台的暫存目錄且依 workspace hash 隔離；因此不同 checkout 不會互相阻塞。測試失敗時會上傳每個平台的環境資訊、runner log、Angular `dist/test-out` 與 coverage artifact，方便診斷 Node、Chrome、Karma 或 esbuild 問題。

macOS 15 目前放在獨立的 `macOS CI (diagnostic)` workflow，不納入 blocking CI。GitHub-hosted macOS ARM runner 在高需求或容量不足時，可能長時間 queued，甚至在尚未啟動任何 step 前被取消；這種 runner acquisition timeout 即使設定 `continue-on-error`，仍可能讓同一個 workflow 顯示 failure。因此主 `CI` workflow 只保留 Ubuntu 與 Windows，避免 macOS 基礎設施問題阻擋合併。

由於 macOS runner 長期無法穩定取得，diagnostic workflow 現在只支援手動觸發與每週排程，不會在每次 push 或 pull request 產生失敗紀錄。排程為每週一 02:00 UTC（台灣時間週一 10:00）；需要立即重試時，可從 GitHub Actions 的 `macOS CI (diagnostic)` workflow 使用 **Run workflow**。macOS 15 ARM 會使用 Chrome for Testing 的 `chrome-headless-shell`，避免 Chrome 主程式在 hosted runner 上無法完成 Karma capture。

若需要穩定的 macOS gate，可改用 GitHub larger runner、組織內可控的 self-hosted macOS runner，或在 GitHub repository branch protection 中只要求主 `CI` 的 Ubuntu/Windows checks，並將 `macOS CI (diagnostic)` 作為合併後或定期的診斷工作。

截至 2026-12-26，主 `CI` 已在 Ubuntu 與 Windows 通過；最近一次 push 驗證確認 macOS diagnostic 不會被 push 觸發，僅保留手動與每週排程。主 CI workflow 結果可參考[此次成功執行](https://github.com/masterkai/reusable-forms/actions/runs/51897697106)。

同日已將 macOS 15 ARM 的 Chrome 啟動修正為官方 `chrome-headless-shell`，並同步至 `main`（commit `4fc9cae`）。使用 `development` 的最新程式碼手動驗證時，headless shell、runner portability 與 Angular tests 均成功；可參考[此次 macOS diagnostic 成功執行](https://github.com/masterkai/reusable-forms/actions/runs/51915024389)。

瀏覽器檢查須先完成正式建置並安裝 Chrome。playwright-core 只用於測試，會啟動本機暫時 HTTP 服務。用 `npm run test:browser -- --screenshots` 更新截圖。專案沒有 lint script。[驗收紀錄與案例索引](docs/verification.md)

後續可擴充遠端 autocomplete、檔案上傳與私有 npm 發布。FormArray、CVA、`NG_VALIDATORS` 與 `NG_ASYNC_VALIDATORS` 已支援。
