# UltimateForm · Angular Material 21

宿主需提供相容的 Angular core、common、forms 和 RxJS 7.8。所有公開元件、型別及驗證器都從 `ultimate-form` 引入。

- 在全域 styles.css 載入一次 `@import '@angular/material/prebuilt-themes/azure-blue.css';`。已有 Material 3 主題可沿用。元件不設定 body 或品牌主題，不需要外部字型、圖示 CDN 或動畫 provider。
- date 欄位需要 DateAdapter。參閱 宿主的 app.config.ts，從 `@angular/material/core` 引入 `provideNativeDateAdapter` 並加入 application providers。也可提供等效的 Date adapter。

## 簡單表單與回填

以下元件可放在宿主專案的 `src/app/` 下。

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

`sections` 將欄位分成具標題與描述的區段。欄位使用 12 欄 CSS Grid，`layout.colSpan`、`rowSpan` 與 `order` 可用固定數字或 `{ mobile, tablet, desktop }` 設定 responsive 版面。舊的 `fields` / `flexDirection` API 仍可使用。

Section 也能設定完整的 responsive Grid：

```ts
sections: FormSection[] = [{
  id: 'profile',
  layout: {
    columns: 12,
    gap: '16px',
    breakpoint: 'container',
  },
  fields: [
    {
      name: 'name',
      layout: {
        colSpan: { mobile: 12, tablet: 6, desktop: 4 },
        rowSpan: { desktop: 2 },
        order: { mobile: 2, desktop: 1 },
      },
    },
    { name: 'email', layout: { colSpan: 8, order: 2 } },
  ],
}];
```

`breakpoint: 'viewport'` 使用 viewport media query；`breakpoint: 'container'` 使用 CSS Container Query，讓欄位依 section 實際寬度響應。`containerQuery: true` 是 container 模式的別名。`columns` 預設為 12，`colSpan` 會限制在 1–12；`rowSpan` 預設為 1，`order` 預設為 0。未指定 breakpoint 值時會回退到 desktop 或預設值。

### Headless mode 與 design tokens

`renderMode` 預設為 `styled`。設定為 `headless` 後，欄位會輸出原生 `input`、`textarea`、`select`、radio 和 checkbox，不輸出 Material field shell；Reactive Forms、CVA、validators、ARIA、disabled／readonly 與 focus 行為仍由 UltimateForm 管理。

### Field registry：自訂欄位元件與區域覆寫

`provideUltimateFormFields` 可註冊全域欄位元件，`customFields` 則限定在單一 `UltimateForm`。區域 registry 優先於全域 registry，因此可覆寫共用欄位或內建 type。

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

自訂 component 會收到 `f: UltimateFieldContext`、`showLabel` 與 `renderMode`；請透過 `f.control` 讀寫值，不要另建控制項。registry 也會套用到 `FormArray` item，既有驗證、CVA、pending、disabled/readonly 與 focus 行為會照常同步。Demo 的 Headless 頁面使用 `rating` type 展示此流程。

#### 欄位元件 lifecycle 與錯誤 focus

`UltimateForm.fieldLifecycleChange` 會回報 `mount`、`valueChange`、`focus`、`blur` 與 `destroy`。FormArray item 會在事件中附加 `arrayName`、`itemIndex`：

```ts
onFieldLifecycle(event: UltimateFieldLifecycleEvent) {
  console.log(event.phase, event.field.name, event.arrayName, event.itemIndex);
}
```

`UltimateFieldContext.focus()` 會聚焦自訂欄位的主要 focus target；`focusFirstInvalid()` 也會支援自訂元件。一般自訂元件只要輸出可 focus 的 `input`、`textarea` 或 `button`；若有多個互動元素，請在錯誤時應聚焦的元素加上 `data-uf-focus-target`。因此自訂欄位可沿用 UltimateForm 的 touched、error summary、FormArray error focus 與 accessibility 流程。

自訂欄位元件另外會收到 `loading`、`disabled`、`readonly` 三個 input：

```ts
@Input() loading = false;  // 欄位 async validator 正在執行
@Input() disabled = false; // control 或表單目前不可操作
@Input() readonly = false; // 保留值但不可編輯
```

這三個 input 會同步到一般欄位與 FormArray item；同樣狀態也可從 `f.pending`、`f.disabled`、`f.readonly` 取得。請將 `disabled` 傳給按鈕或輸入控制項，使用 `loading` 呈現 spinner/aria-busy，並在 `readonly` 時停止寫入。

#### Accessibility contract

registry component 會收到 `a11y: UltimateFieldAccessibility`，以及可直接綁定的 `fieldId`、`ariaLabel`、`ariaDescribedBy`、`ariaInvalid`、`ariaDisabled`、`ariaReadOnly`、`ariaBusy`、`ariaRequired` inputs。`FieldOutlet` 會建立 `${fieldId}-hint` 與 `${fieldId}-errors` 節點；錯誤出現時，`aria-describedby` 自動關聯錯誤訊息。

```ts
@Input() a11y!: UltimateFieldAccessibility;
@Input() fieldId = '';
@Input() ariaLabel = '';
@Input() ariaDescribedBy = '';
@Input() ariaInvalid = 'false';
@Input() ariaDisabled = 'false';
@Input() ariaReadOnly = 'false';
@Input() ariaBusy = 'false';
@Input() ariaRequired = 'false';
```

自訂元件應將這些值綁到真正可操作的 input、button、select 或 composite widget root。不要自行產生不同的錯誤 id；沿用 `ariaDescribedBy` 可確保一般欄位與 FormArray item 的錯誤訊息都能被正確朗讀。

#### ControlValueAccessor 與 FormControlName

registry component 若實作 `ControlValueAccessor` 介面，`FieldOutlet` 會自動橋接：

```ts
export class CounterField implements ControlValueAccessor {
  @Input() control!: AbstractControl;
  @Input() disabled = false;

  writeValue(value: unknown) { /* render value */ }
  registerOnChange(fn: (value: FormValue) => void) { this.onChange = fn; }
  registerOnTouched(fn: () => void) { this.onTouched = fn; }
  setDisabledState(isDisabled: boolean) { this.disabled = isDisabled; }
}
```

使用者互動呼叫註冊的 `onChange` / `onTouched` 後，值與 dirty/touched 會同步到 `UltimateForm` 及外層 `formControlName`。外層回填會呼叫 `writeValue`，外層 disable 會呼叫 `setDisabledState`；valid、invalid、pending 與 errors 則沿用 UltimateForm 的 NG_VALIDATORS / NG_ASYNC_VALIDATORS 整合。Demo 的 Headless 頁面展示外層 `FormGroup` 狀態。

#### Async validator、pending 與取消競態

自訂欄位的非同步規則設定在 `FieldConfig.asyncValidators`。`FieldOutlet` 會傳入：

```ts
@Input() loading = false;
@Input() pending = false;
@Input() asyncErrors: string[] = [];
```

相同資料也可從 `f.pending` 與 `f.asyncErrors` 取得，完整顯示錯誤則使用 `f.errors`。UltimateForm 會在值變更時取消前一個 subscription，以 snapshot 判斷結果是否仍屬於目前值；因此過期的 async response 不會覆蓋最新的 pending、valid 或 errors 狀態。這套流程同樣適用於 FormArray item 與外層 `FormControlName`。

#### 同步與非同步驗證的整合 API

同一個自訂欄位可以同時設定 validators 與 asyncValidators：

```ts
const fields: FieldConfig[] = [{
  name: 'rating',
  type: 'rating',
  required: true,
  validators: [minimumRating],
  asyncValidators: [ratingAvailability],
}];
```

執行順序是「同步通過 → 啟動非同步驗證 → pending 結束」。同步錯誤存在時，async validator 不會啟動；async validator 執行期間，pending 為 true，完成後會同步更新外層 FormControlName 的 PENDING、VALID 或 INVALID 狀態。

除既有的 errors、asyncErrors、pending inputs 外，registry component 也會收到：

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
// f.validation 是每次驗證刷新後的不可變快照
```

f.validation.syncErrors 只包含同步規則錯誤，f.validation.asyncErrors 只包含非同步規則錯誤，f.validation.errors 則是元件目前應呈現的完整錯誤。不要在 custom component 內自行訂閱或呼叫 validator；只需使用這個快照呈現 loading、錯誤與成功狀態。Headless Demo 的 rating 欄位展示同步錯誤、非同步錯誤與成功三種狀態。

#### 錯誤分組、摘要與 ARIA

`f.validation.errorGroups` 提供穩定的來源分組：

```ts
interface UltimateFieldErrorGroups {
  sync: string[];
  async: string[];
  server: string[];
  all: string[];
}
```

`sync` 包含 required、內建、global、field 與跨欄規則；`async` 來自 `asyncValidators`；`server` 來自 `setServerErrors()`；`all` 是去重後的完整集合。`f.errors` 仍是依 touched/dirty/submit 顯示策略篩選後的列表。

UltimateForm 會自動將可見欄位錯誤放入頂端的 `role="alert"` 摘要，格式為「欄位名稱 · 錯誤訊息」。FieldOutlet 會輸出 ${fieldId}-sync-errors、${fieldId}-async-errors、${fieldId}-server-errors，並把目前可見的節點 ID 放入 `aria-describedby`；`aria-invalid` 與 `aria-busy` 也會同步。自訂元件請直接綁定傳入的 `ariaDescribedBy`，不要自行產生錯誤訊息 ID。

Headless Demo 的評分欄位下方可展開查看外層 `FormControl` 錯誤，選擇 1、2 時分別觀察同步／非同步摘要與 ARIA 關聯。

摘要項目是可鍵盤操作的 button。一般欄位項目會聚焦對應的 custom field；FormArray 項目會使用 arrayName、itemIndex 與 fieldName 定位到正確 item。每列也會帶有 data-error-source，方便以 sync、async、server 或 array 做樣式與自動化測試。元件不需要自行實作摘要 click handler。

摘要 button 會處理 Enter／Space，並在定位後設定 aria-current="true"。欄位取得焦點後按 Escape，可將焦點回復到原摘要項目；這個回復路徑包含 FormArray item。Headless Demo 的錯誤摘要可直接用鍵盤操作測試完整流程。

#### 摘要群組篩選與折疊

UltimateForm 提供三個輸入控制摘要呈現：

<app-ultimate-form
  [errorSummaryGroups]="['sync', 'async', 'server']"
  [errorSummaryCollapsible]="true"
  [errorSummaryExpanded]="true"
  ...
/>

errorSummaryGroups 可使用 sync、async、server、array；它只控制摘要可見來源，不會清除錯誤或改變 Angular control 狀態。摘要內建來源切換按鈕，會以 aria-pressed 表示目前選取；折疊按鈕會以 aria-expanded 與 aria-controls 表示狀態。errorSummaryExpanded 是初始展開設定，errorSummaryCollapsible=false 時隱藏折疊控制但仍顯示摘要項目。Headless Demo 示範四種來源切換與加入 server error。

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

使用 `designTokens` 可將產品視覺轉成 CSS custom properties：

```ts
const tokens = {
  primary: '#7c3aed',
  surface: '#ffffff',
  text: '#1f2937',
  border: '#c4b5fd',
  error: '#dc2626',
  radius: '14px',
  fieldHeight: '46px',
  fieldPadding: '10px 12px',
  focusRing: '3px solid #a78bfa',
};
```

支援的 token 包含 `primary`、`surface`、`surfaceMuted`、`text`、`textMuted`、`border`、`error`、`radius`、`fieldHeight`、`fieldPadding` 和 `focusRing`。styled 與 headless mode 共用這些 token，未指定時回退到 Material theme 或預設值。

UltimateForm 同時實作 `ControlValueAccessor`，可直接搭配 `formControlName`。`arrays` input 使用 `FormArrayConfig[]` 建立可新增/移除的重複 item，每個 item 使用 Angular `FormArray<FormGroup>`，提交值形狀為 `FormValues[]`。

### FormArray item lifecycle 與錯誤 focus

FormArray item 支援新增、移除、複製、上移、下移。每個 item 具有穩定 identity，排序或移除時不會用 `$index` 追蹤 DOM。`UltimateForm` 提供下列控制方法：

```ts
form.addArrayItem('attendees', { name: 'Ada', email: '' });
form.copyArrayItem('attendees', 0);
form.moveArrayItem('attendees', 1, 0);
form.removeArrayItem('attendees', 1);
form.focusArrayError('attendees');
```

`focusFirstInvalid()` 也會檢查 FormArray，依序找到錯誤 item 與欄位並將 focus 移到可編輯控制項。移除、複製或排序時，元件會取消舊的 item／array-level async validation subscription，晚到的結果不會污染新的陣列狀態。

可透過 `arrayLifecycleChange` 監聽操作：

```html
<app-ultimate-form
  #form
  [arrays]="arrays"
  (arrayLifecycleChange)="onArrayLifecycle($event)"
  ...
/>
```

事件的 `action` 為 `add`、`remove`、`copy` 或 `move`，並包含穩定的 `itemId`、目前 `index`，以及排序時的 `fromIndex`／`toIndex`。

元件也註冊 Angular `NG_VALIDATORS` 與 `NG_ASYNC_VALIDATORS`。使用 `formControlName` 放入外層 `FormGroup` 後，外層會同步 `pending`、`valid`、`invalid` 與 `errors`：

```ts
const usernameAvailable: AsyncValidator = {
  errorMessage: '使用者名稱已被使用。',
  checkFn: async (value) => value !== 'admin',
};

fields = [{ name: 'username', asyncValidators: [usernameAvailable] }];
form = new FormGroup({
  profile: new FormControl<FormValues>({ username: '' }, { nonNullable: true }),
});
```

```html
<div [formGroup]="form">
  <app-ultimate-form formControlName="profile" [fields]="fields"
    [isButtonVisible]="false" [isDisplayNameVisible]="true"
    [validateOn]="validateOn.Change" />
</div>
<span>{{ form.status }} / pending={{ form.pending }}</span>
<pre>{{ form.controls.profile.errors | json }}</pre>
```

`AsyncValidator.checkFn` 可回傳 `Promise<boolean>` 或 `Observable<boolean>`。驗證期間外層控制項為 `PENDING`，完成後依結果變為 `VALID` 或 `INVALID`；錯誤會放在 `form.controls.profile.errors?.ultimateForm`。

### 條件式欄位與動態顯示

欄位可依目前表單值動態控制顯示、停用與值的生命週期：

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

- `visibleWhen(values)` 回傳 `false` 時，欄位不渲染、不參與驗證與提交。
- `disabledWhen(values)` 回傳 `true` 時，欄位會停用、不參與驗證與提交，但值仍保留在 `getValues()`。
- `preserveValue` 預設為 `true`，隱藏後重新顯示會保留原值；設定為 `false` 時，欄位一旦隱藏會清空值，重新顯示時從空值開始。
- 條件函式會在欄位值變更、`patchValues`、`reset` 與外層 CVA 寫值後重新計算。

條件函式應保持純函式，不要在函式內修改表單或呼叫 API。若要讓隱藏欄位重新出現後保留輸入，使用預設的 `preserveValue`；若切換類型後資料不應殘留，使用 `preserveValue: false`。

### FormArray item 的 async validator

`FormArrayConfig.itemFields` 使用與一般欄位相同的 `FieldConfig`，可直接設定 `asyncValidators`。每個 item 會獨立驗證，任一 item 等待時，包含它的 `UltimateForm` 與外層 `formControlName` 會進入 `PENDING`。

```ts
const emailAvailable: AsyncValidator = {
  errorMessage: 'Email 已被使用。',
  checkFn: async (value) => value !== 'taken@example.com',
};

arrays: FormArrayConfig[] = [{
  name: 'attendees',
  minItems: 1,
  itemFields: [
    { name: 'name', required: true },
    { name: 'email', required: true, asyncValidators: [emailAvailable] },
  ],
}];
```

若要驗證跨 item 規則，可在 `FormArrayConfig.asyncValidators` 接收整個 items 陣列：

```ts
arrays = [{
  name: 'attendees',
  asyncValidators: [{
    errorMessage: '參加者 email 不可重複。',
    checkFn: async (items) => {
      const emails = items.map((item) => String(item.email).trim().toLowerCase()).filter(Boolean);
      return emails.length === new Set(emails).size;
    },
  }],
  itemFields: [{ name: 'email' }],
}];
```

陣列層級錯誤會使用 `index: -1`，例如：

```ts
form.controls.registration.errors?.ultimateForm.arrayErrors.attendees;
// [{ index: -1, fields: {}, messages: ['參加者 email 不可重複。'] }]
```

`FormArrayField.formArray` 也會同步原生 Angular status 與 errors：

```ts
arrayField.formArray.pending;
arrayField.formArray.invalid;
arrayField.formArray.errors?.ultimateForm.arrayErrors;
arrayField.formArray.at(0).get('email')?.errors?.ultimateForm.messages;
```

async 驗證完成後，外層控制項的錯誤會包含陣列名稱：

```ts
form.controls.registration.errors?.ultimateForm.arrays;
// ['attendees']
```

同一份錯誤也會保留具體的 item index、欄位名稱與訊息：

```ts
form.controls.registration.errors?.ultimateForm.arrayErrors.attendees;
// [{ index: 0, fields: { email: ['Email 已被使用。'] } }]
```

Radio 與 checkbox 的 `choiceLayout.variant` 支援 `default`、`card`、`chip` 三種樣式。`card` 和 `chip` 仍使用原生 input，並支援 `columns`、`gap`、`description` 和 `caption`。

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

### Angular signal API

UltimateForm 的 Angular 元件邊界已採 signal-first 寫法：`input()`／`input.required()`、`output()`、`viewChild()` 和 `viewChildren()`。自訂欄位的 signal input 必須以函式讀取：

```ts
export class CustomField {
  f = input.required<UltimateFieldContext>();
  showLabel = input(true);
}
```

template 中使用 `f().label` 與 `showLabel()`。ControlValueAccessor 的 change/touched callback 和 Reactive Forms 的 `FormControl` 不會被改成 signal，因為它們是 Angular Forms 的控制器協定；元件內部會變動且由 template 讀取的錯誤摘要狀態則使用 signal。

#### Zoneless change detection

Angular 21 的 zoneless 模式是 UltimateForm 的支援情境。套件會將 `valueChanges`、`statusChanges`、FormArray 更新與 async validator 結果透過 `ChangeDetectorRef.markForCheck()` 通知 Angular，因此外部 `FormControl.setValue()` 或非同步驗證完成後，欄位、錯誤摘要與 pending 狀態仍會刷新。

Angular 21 應用程式可直接使用預設設定；Angular 20 或希望明確表達意圖時，可在 bootstrap 加入：

```ts
import { provideZonelessChangeDetection } from '@angular/core';

bootstrapApplication(App, {
  providers: [provideZonelessChangeDetection()],
});
```

套件不會自行安裝全域 provider，避免覆寫宿主應用程式設定。若使用 SSR，會影響初次輸出的自訂非同步工作，請依 Angular 指南使用 `PendingTasks` 管理穩定狀態。

| 輸入 | 行為 |
| --- | --- |
| fields 或 sections、isButtonVisible、isDisplayNameVisible、validateOn | `fields` 與 `sections` 擇一；隱藏標籤仍提供可讀名稱 |
| flexDirection、containerWidth、gapBetweenFields | 預設 column、100%、16px。row 可換行 |
| initialValues、submitLabel | 預設 {}、Submit。null 轉為空值 |
| globalValidators、multiFieldValidators | 預設無。checkFn 回傳 true 表示通過 |
| readonly、disabled、submitting | 預設 false。任一為真即禁止提交，submitting 僅鎖定送出 |

- `valueChange: FormValues` 在真實編輯後傳完整快照。勿直接回綁 initialValues，也勿保存密碼。相同內容重送和已編輯時收到新資料都會保留輸入。切換紀錄要先確認再 reset。
- `submit: FormValues` 只在驗證通過後發出。隱藏或 disabled 的欄位略過驗證和提交，暫存值保留。欄位 readonly 跳過單欄規則，仍包含在提交資料中。visibleWhen 暫時隱藏欄位，移除設定會清理該欄。
- `validityChange: boolean` 初次計算及整體有效性改變時通知。`dirtyChange: boolean` 只在首次編輯變為 true 及重設回 false 時通知。

| 方法 | 用法 |
| --- | --- |
| getValues() / getSubmitValues() | 回傳 FormValues 快照。後者排除隱藏和停用欄，不觸發驗證或提交 |
| setValues(values: InputValues, options?) / patchValues(values: InputValues, options?) | 全量替換缺鍵清空 / 局部改值。預設不改基準、dirty 或發送 valueChange，傳入 {emitEvent:true} 每批最多通知一次 |
| reset(values?: InputValues) | 有值時建立新基準，省略時還原。清除 touched、dirty、提交嘗試和伺服器錯誤 |
| touchAll() / validate() | 標記適用欄位 / 顯示錯誤並回傳 boolean |
| submitForm() / focusFirstInvalid() | 統一提交並回傳 boolean / 聚焦可操作的第一個錯誤 |
| setServerErrors(errors: FieldErrors) | 取代後端錯誤，例如 {email:['已使用']}。實際改值才清該欄。未知、空鍵和不可編輯欄錯誤顯示於摘要，以 {} 清除 |
