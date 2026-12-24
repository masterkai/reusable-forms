# Reusable Forms 使用說明

這份文件說明專案內 `UltimateForm` 的欄位設定、驗證與事件，供其他 Angular 專案或 AI Agent 整合時參考。

## 安裝與設定

在此工作區執行 `npm run pack:lib`，將產生的 `dist/ultimate-form-0.0.1.tgz` 複製到 Angular 21.2 宿主專案根目錄，再執行以下指令。套件尚未發布至 npm。

```sh
npm install ./ultimate-form-0.0.1.tgz @angular/material@21.2.12 @angular/cdk@21.2.12
```

宿主需提供相容的 Angular core、common、forms 和 RxJS 7.8。所有公開元件、型別及驗證器都從 `ultimate-form` 引入。

- 在全域 styles.css 載入一次 `@import '@angular/material/prebuilt-themes/azure-blue.css';`。已有 Material 3 主題可沿用。元件不設定 body 或品牌主題，不需要外部字型、圖示 CDN 或動畫 provider。
- date 欄位需要 DateAdapter。參閱 宿主的 app.config.ts，從 `@angular/material/core` 引入 `provideNativeDateAdapter` 並加入 application providers。也可提供等效的 Date adapter。

## 在 standalone component 引入元件與型別

```ts
import { Component } from '@angular/core';
import { UltimateForm, FieldConfig, MultiFieldValidator, ValidateOn, Validator,
  isNotEmptyValidator, isEmailValidator } from 'ultimate-form';

@Component({
  selector: 'app-example',
  standalone: true,
  imports: [UltimateForm],
  templateUrl: './example.html',
})
export class ExampleComponent {
  readonly validateOn = ValidateOn;

  readonly fields: FieldConfig[] = [
    {
      name: 'email',
      displayName: '電子郵件',
      type: 'text',
      hint: '請輸入有效的電子郵件地址',
      validators: [isNotEmptyValidator, isEmailValidator],
    },
    {
      name: 'password',
      displayName: '密碼',
      type: 'password',
      validators: [isNotEmptyValidator],
    },
    {
      name: 'country',
      displayName: '國家',
      type: 'select',
      options: ['Taiwan', 'Japan', 'Canada'],
      validators: [isNotEmptyValidator],
    },
  ];

  readonly globalValidators: Validator[] = [];
  readonly multiFieldValidators: MultiFieldValidator[] = [];

  onSubmit(values: Record<string, string | string[]>): void {
    // 在這裡處理資料，避免記錄密碼。
  }

  onValueChange(values: Record<string, string | string[]>): void {
    // 在這裡處理資料，避免記錄密碼。
  }
}
```

## 在 template 使用

```html
<app-ultimate-form
  [fields]="fields"
  [isButtonVisible]="true"
  [isDisplayNameVisible]="true"
  [validateOn]="validateOn.Submit"
  [globalValidators]="globalValidators"
  [multiFieldValidators]="multiFieldValidators"
  [flexDirection]="'column'"
  [containerWidth]="'600px'"
  [gapBetweenFields]="'16px'"
  (submit)="onSubmit($event)"
  (valueChange)="onValueChange($event)"
/>
```

`submit` 只會在驗證通過後發出。若不需要元件內建 Submit 按鈕，可設 `isButtonVisible` 為 `false`；此時仍可用 `valueChange` 取得更新的值。

## 欄位設定

`fields` 接受 `(FieldConfig | string)[]`。傳入字串等同於 `{ name: field, displayName: field }`；物件欄位的 `displayName` 若未設定，預設使用 `name`。

| 屬性 | 型別 | 說明 |
| --- | --- | --- |
| `name` | `string` | 必填。欄位識別名稱，也是輸出值物件中的 key。 |
| `displayName` | `string` | 顯示名稱；預設為 `name`。 |
| `type` | `string` | 欄位類型；預設為 `text`。 |
| `hint` | `string` | 欄位提示文字；預設為空字串。 |
| `width` | `string` | 欄位寬度。 |
| `options` | `string[] \| FieldOption[]` | radio、checkbox、select/dropdown 的選項。 |
| `validators` | `Validator[]` | 套用於該欄位的驗證器。 |

支援的 `type`：

| `type` | 輸入值 |
| --- | --- |
| `text`（預設） | `string` |
| `textarea` | `string` |
| `date`、`time` | 本地日期 YYYY-MM-DD、時間 HH:mm |
| `password` | `string` |
| `number` | `string`（目前輸入元件傳出的值仍是字串） |
| `radio` | `string` |
| `checkbox` | `string[]` |
| `select` 或 `dropdown` | `string` |

`options` 未設定時會視為空陣列。checkbox 欄位初始值為 `[]`，其他欄位初始值為空字串。

## 驗證

### 單欄位驗證器

`Validator` 的格式如下；`checkFn` 回傳 `true` 表示有效。

```ts
interface Validator {
  checkFn: (value: any) => boolean;
  errorMessage: string;
}
```

可使用 `ultimate-form` 已提供的 helper，例如：

```ts
import {
  createMinLengthValidator,
  createMinValueValidator,
  createRegexValidator,
  emailPattern,
  isEmailValidator,
  isNotEmptyValidator,
} from 'ultimate-form';

const validators = [
  isNotEmptyValidator,
  createMinLengthValidator(8),
];

const ageValidator = createMinValueValidator(21);
const customPatternValidator = createRegexValidator(emailPattern, 'Email address');
```

可用 helper 包含 `isNotEmptyValidator`、`isEmailValidator`、`isTwoCharsOrMoreValidator`、`checkboxNotEmptyValidator`、`createMinLengthValidator`、`createMinValueValidator`、`createRegexValidator`。此外也匯出 `emailPattern`、`timePattern`、`datePattern`、`passwordsMatch`、`passwordsMatchValidator`、`createFieldsMatchCheck` 與 `fieldsMatchValidator`。

`globalValidators` 會套用到**每一個欄位**，再加上該欄位自己的 `validators`。不要將只適用特定欄位的規則（例如 email 格式）設為 global validator。

### 跨欄位驗證

跨欄位規則應放在 `multiFieldValidators`，不要放進單一欄位的 `validators`：

```ts
readonly multiFieldValidators: MultiFieldValidator[] = [
  {
    fieldsInvolved: ['password', 'confirmPassword'],
    checkFn: (values) => values['password'] === values['confirmPassword'],
    errorMessage: '密碼與確認密碼必須相同。',
  },
];
```

`checkFn` 在此接收整份欄位值物件；失敗時同一個錯誤訊息會顯示在 `fieldsInvolved` 列出的欄位上。

### 驗證時機

- `ValidateOn.Submit`：點擊內建按鈕時驗證；提交成功才發出 `submit`。
- `ValidateOn.Change`：欄位被操作或失焦後進行驗證，值變動時更新錯誤狀態。
- 欄位預設選填。可用 `required` 或 `requiredWhen` 指定必填。唯讀、停用或送出中才會停用按鈕。

## 元件 Inputs 與 Outputs

| 名稱 | 方向 | 必填 | 型別／預設值 | 說明 |
| --- | --- | --- | --- | --- |
| `fields` | Input | 否 | `(FieldConfig \| string)[]` | 舊版平面欄位定義；與 `sections` 擇一。 |
| `sections` | Input | 否 | `FormSection[]` | 具標題/描述的欄位區段；使用 12 欄 CSS Grid。 |
| `arrays` | Input | 否 | `FormArrayConfig[]` | 可新增/移除的重複 item 表單。 |
| `isButtonVisible` | Input | 是 | `boolean` | 是否顯示元件內建的 Submit 按鈕。 |
| `isDisplayNameVisible` | Input | 是 | `boolean` | 是否顯示欄位名稱。 |
| `validateOn` | Input | 是 | `ValidateOn.Submit` 或 `ValidateOn.Change` | 驗證時機。 |
| `flexDirection` | Input | 否 | `'row' \| 'column'`，預設 `'column'` | 欄位排列方向。 |
| `containerWidth` | Input | 否 | `string`，預設 `'100%'` | 表單容器的 `max-width`。 |
| `gapBetweenFields` | Input | 否 | `string`，預設 `'16px'` | 欄位間距。 |
| `globalValidators` | Input | 否 | `Validator[]` | 套用到所有欄位的驗證器。 |
| `multiFieldValidators` | Input | 否 | `MultiFieldValidator[]` | 跨欄位驗證器。 |
| `valueChange` | Output | — | 欄位值物件 | 欄位值更新時發出。 |
| `submit` | Output | — | 欄位值物件 | 驗證成功提交時發出。 |

`FieldConfig.layout.colSpan` 可設定固定欄數，或 `{ mobile, tablet, desktop }` 的 responsive 欄數。`UltimateForm` 支援 `ControlValueAccessor`，`arrays` 支援 Angular `FormArray<FormGroup>` 的重複 item。`FormBreakpoint`、`ResponsiveColSpan`、`FieldLayout`、`FormSection`、`FormArrayConfig`、`ValidateOn`、`FieldConfig`、`Validator`、`MultiFieldValidator` 與驗證器皆從 `ultimate-form` 引入。更多設定、事件和方法請見 [README](README.md)。

## 輸出值範例

例如欄位名稱為 `email`、`country`、`interests`，`valueChange` 與 `submit` 的值形狀如下：

```ts
{
  email: 'person@example.com',
  country: 'Taiwan',
  interests: ['Reading', 'Traveling'],
}
```

## 目前限制與整合注意事項

- `number` 欄位目前以字串形式輸出；若業務邏輯需要 number，請在接收值時自行轉換並驗證。
- 可用 `submitLabel` 自訂按鈕文字，預設為 `Submit`。
- `globalValidators` 會對所有欄位執行；跨欄位驗證則應獨立放在 `multiFieldValidators`。
