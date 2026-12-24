# Reusable Forms 使用說明

這份文件說明專案內 `UltimateForm` 的欄位設定、驗證與事件，供其他 Angular 專案或 AI Agent 整合時參考。

## 套件狀態與相容環境

- 目前 repository 是 Angular application，`package.json` 設為 `"private": true`，尚未發布成可由 `npm install` 安裝的套件。
- 元件是 Angular standalone component；目前沒有 package entry point 或公開 API barrel file。
- 專案目前使用 Angular 21、PrimeNG 21，以及 `@primeuix/themes`、`primeicons`。
- 整合到其他專案時，請先將此專案作為 source 引入或自行封裝發布，再依其檔案位置調整 import 路徑。

## 元件功能

`UltimateForm` 依欄位設定動態產生表單，支援文字、密碼、數字、單選、多選與下拉選單欄位。欄位值與驗證錯誤由元件管理，透過 `valueChange` 接收即時值，或透過 `submit` 接收成功提交的值。

## 整合步驟

### 1. 確認 PrimeNG 設定

此元件使用 PrimeNG 按鈕、輸入元件、radio、checkbox、select。宿主應用需安裝相容的 PrimeNG 及主題套件，並依 PrimeNG 版本完成全域設定。此 repository 的設定範例位於 `src/app/app.config.ts`，包含 `providePrimeNG`、Aura theme 與 `provideAnimations`；圖示樣式則由 `src/styles.css` 載入 `primeicons/primeicons.css`。

### 2. 在 standalone component 引入元件與型別

以下路徑以元件與使用者位於同一個 Angular 專案為例；若以其他方式封裝或安裝，請改用實際匯出的路徑。

```ts
import { Component } from '@angular/core';
import { UltimateForm } from './ultimate-form/ultimate-form';
import { FieldConfig, MultiFieldValidator, ValidateOn, Validator } from './types';
import { isNotEmptyValidator, isEmailValidator } from './validators';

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
    console.log('Submitted values:', values);
  }

  onValueChange(values: Record<string, string | string[]>): void {
    console.log('Current values:', values);
  }
}
```

### 3. 在 template 使用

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
| `width` | `string` | 欄位寬度，主要套用於文字、密碼與數字輸入欄位。 |
| `options` | `string[]` | radio、checkbox、select/dropdown 的選項。 |
| `validators` | `Validator[]` | 套用於該欄位的驗證器。 |

支援的 `type`：

| `type` | 輸入值 |
| --- | --- |
| `text`（預設） | `string` |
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

可使用 `src/app/validators.ts` 已提供的 helper，例如：

```ts
import {
  createMinLengthValidator,
  createMinValueValidator,
  createRegexValidator,
  emailPattern,
  isEmailValidator,
  isNotEmptyValidator,
} from './validators';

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
- 內建按鈕會在任一欄位沒有值，或目前存在驗證錯誤時停用。這個「有值」判斷會套用所有欄位，因此即使欄位沒有 `isNotEmptyValidator`，也仍須填值才能使用內建按鈕。

## 元件 Inputs 與 Outputs

| 名稱 | 方向 | 必填 | 型別／預設值 | 說明 |
| --- | --- | --- | --- | --- |
| `fields` | Input | 是 | `(FieldConfig \| string)[]` | 欄位定義。 |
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

`ValidateOn`、`FieldConfig`、`Validator`、`MultiFieldValidator` 可從 `src/app/types.ts` 引入。驗證 helper 則可從 `src/app/validators.ts` 引入。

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

- 此 repository 尚非已發布的 npm library；不要假設存在 `import { UltimateForm } from 'reusable-forms'` 這種套件入口。
- `number` 欄位目前以字串形式輸出；若業務邏輯需要 number，請在接收值時自行轉換並驗證。
- 內建按鈕文字目前固定為 `Submit`，沒有自訂按鈕文字或可選欄位設定。
- `globalValidators` 會對所有欄位執行；跨欄位驗證則應獨立放在 `multiFieldValidators`。
