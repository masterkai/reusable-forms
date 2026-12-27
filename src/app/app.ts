import { ActivityEditor } from './activity-editor';
import { RatingField } from './rating-field';
import { MatButtonModule } from '@angular/material/button';
import { Component, viewChild } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  UltimateForm,
  AsyncValidator,
  ArrayAsyncValidator,
  FieldConfig,
  FormArrayConfig,
  FormArrayItemLifecycleEvent,
  FormSection,
  FormValues,
  UltimateFieldLifecycleEvent,
  UltimateFormErrorSummarySource,
  MultiFieldValidator,
  ValidateOn,
  Validator,
  createMinLengthValidator,
  createMinValueValidator,
  fieldsMatchValidator,
  isEmailValidator,
  isNotEmptyValidator,
  isTwoCharsOrMoreValidator,
} from 'ultimate-form';

@Component({
  selector: 'app-root',
  imports: [UltimateForm, MatButtonModule, ActivityEditor, ReactiveFormsModule, JsonPipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  validateOn = ValidateOn;
  passwordFieldConfig: FieldConfig = {
    name: 'password',
    displayName: 'Password',
    type: 'password',
    hint: 'Must be at least 8 characters long.',
  };
  confirmPasswordFieldConfig: FieldConfig = {
    name: 'confirmPassword',
    displayName: 'Confirm Password',
    type: 'password',
    hint: 'Must match the password entered above.',
  };
  genericGlobalValidators: Validator[] = [isNotEmptyValidator, isTwoCharsOrMoreValidator];
  genericMultiFieldValidators: MultiFieldValidator[] = [
    fieldsMatchValidator(this.passwordFieldConfig, this.confirmPasswordFieldConfig),
  ];
  workshopGlobalValidators: Validator[] = [];
  workshopMultiFieldValidators: MultiFieldValidator[] = [];
  genericPending = false;
  readonly nameAvailabilityValidator: AsyncValidator = {
    errorMessage: '這個名稱目前已被使用，請換一個。',
    checkFn: async (value) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      return String(value).trim().toLowerCase() !== 'admin';
    },
  };
  readonly ratingAsyncValidator: AsyncValidator = {
    errorMessage: '評分 2 需要再確認，請選擇其他評分。',
    checkFn: async (value) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return String(value) !== '2';
    },
  };
  readonly ratingSyncValidator: Validator = {
    errorMessage: '評分 1 太低，請選擇 2 到 5 分。',
    checkFn: (value) => String(value) !== '1',
  };
  readonly attendeeEmailAvailabilityValidator: AsyncValidator = {
    errorMessage: '這個 email 已經註冊過了。',
    checkFn: async (value) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      return String(value).trim().toLowerCase() !== 'taken@example.com';
    },
  };
  readonly duplicateAttendeeEmailValidator: ArrayAsyncValidator = {
    errorMessage: '參加者 email 不可重複。',
    checkFn: async (items) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const emails = items.map((item) => String(item['email']).trim().toLowerCase()).filter(Boolean);
      return emails.length === new Set(emails).size;
    },
  };
  genericSections: FormSection[] = [
    {
      id: 'identity',
      title: 'Profile',
      description: 'A section can group fields without taking over form state or validation.',
      layout: {
        breakpoint: 'container',
        columns: { mobile: 12, tablet: 12, desktop: 12 },
        gap: '16px',
      },
      fields: [
        {
          name: 'accountType',
          displayName: 'Account Type',
          type: 'radio',
          options: [
            { value: 'personal', label: 'Personal' },
            { value: 'company', label: 'Company' },
          ],
          choiceLayout: { variant: 'chip', columns: { mobile: 1, desktop: 2 } },
          layout: { colSpan: { mobile: 12, tablet: 4, desktop: 4 }, order: { desktop: 1 } },
        },
        {
          name: 'name',
          hint: '輸入 admin 可觀察非同步驗證錯誤。',
          asyncValidators: [this.nameAvailabilityValidator],
          layout: { colSpan: { mobile: 12, tablet: 4, desktop: 4 }, order: { desktop: 2 } },
        },
        {
          name: 'companyName',
          displayName: 'Company Name',
          visibleWhen: (values) => values['accountType'] === 'company',
          preserveValue: false,
          placeholder: '只在 Company 類型顯示',
          layout: { colSpan: { mobile: 12, tablet: 4, desktop: 4 }, order: { desktop: 3 } },
        },
        {
          name: 'myFavoriteFruit',
          displayName: 'My Favorite Fruit',
          type: 'radio',
          options: ['Apple', 'Banana', 'Orange', 'Mango', 'Pineapple'],
          layout: { colSpan: { mobile: 12, tablet: 4, desktop: 4 } },
        },
        {
          name: 'myHobbies',
          displayName: 'My Hobbies',
          type: 'checkbox',
          options: ['Reading', 'Traveling', 'Cooking', 'Gaming', 'Sports'],
          layout: { colSpan: { mobile: 12, tablet: 4, desktop: 4 } },
        },
        {
          name: 'country',
          type: 'select',
          options: ['USA', 'Canada', 'UK', 'Australia', 'Germany'],
          validators: [isNotEmptyValidator],
          layout: {
            colSpan: { mobile: 12, tablet: 8, desktop: 8 },
            rowSpan: { desktop: 2 },
            order: { mobile: 4, desktop: 5 },
          },
        },
        {
          name: 'personalCode',
          displayName: 'Personal Code',
          disabledWhen: (values) => values['accountType'] === 'company',
          hint: '選擇 Company 時會立即停用，但值仍保留。',
          layout: { colSpan: { mobile: 12, tablet: 4, desktop: 4 } },
        },
        {
          name: 'age',
          type: 'number',
          validators: [createMinValueValidator(21)],
          layout: {
            colSpan: { mobile: 12, tablet: 4, desktop: 4 },
            order: { mobile: 5, desktop: 4 },
          },
        },
        { name: 'email', validators: [isEmailValidator], layout: { colSpan: 12 } },
      ],
    },
    {
      id: 'security',
      title: 'Security',
      description: 'Responsive spans are declared next to each field.',
      fields: [
        {
          ...this.passwordFieldConfig,
          validators: [createMinLengthValidator(8)],
          layout: { colSpan: { mobile: 12, tablet: 6, desktop: 6 } },
        },
        {
          ...this.confirmPasswordFieldConfig,
          validators: [createMinLengthValidator(8)],
          layout: { colSpan: { mobile: 12, tablet: 6, desktop: 6 } },
        },
        {
          name: 'myFavoriteColor',
          displayName: 'My Favorite Color',
          hint: 'Just type anything you like.',
          validators: [isNotEmptyValidator],
          layout: { colSpan: 12 },
        },
      ],
    },
  ];
  workshopSections: FormSection[] = [
    {
      id: 'contact',
      title: '聯絡資料',
      description: '錄取通知與課前提醒都會寄到你的信箱。',
      fields: [
        {
          name: 'name',
          displayName: '姓名',
          required: true,
          placeholder: '請輸入你的姓名',
          layout: { colSpan: { mobile: 12, tablet: 6, desktop: 6 } },
        },
        {
          name: 'phone',
          displayName: '手機號碼',
          required: true,
          placeholder: '例如 0912 345 678',
          layout: { colSpan: { mobile: 12, tablet: 6, desktop: 6 } },
        },
        {
          name: 'email',
          displayName: '電子郵件',
          required: true,
          placeholder: '例如 hello@example.com',
          validators: [isEmailValidator],
          layout: { colSpan: 12 },
        },
      ],
    },
    {
      id: 'session',
      title: '選擇場次',
      description: '兩個場次內容相同，請擇一參加。',
      fields: [
        {
          name: 'session',
          displayName: '場次',
          type: 'radio',
          required: true,
          choiceLayout: { variant: 'card', columns: { mobile: 1, tablet: 2, desktop: 2 } },
          options: [
            { value: 'onsite', label: '04/17（六）', description: '13:30–16:30・台北實體' },
            { value: 'online', label: '04/18（日）', description: '13:30–16:30・線上直播' },
          ],
          layout: { colSpan: 12 },
        },
      ],
    },
    {
      id: 'experience',
      title: '聊聊你的設計經驗',
      description: '讓講師知道你的程度，以及你想解決的版面問題。',
      fields: [
        {
          name: 'experience',
          displayName: '你的設計經驗',
          type: 'radio',
          choiceLayout: { variant: 'chip', columns: { mobile: 1, tablet: 3, desktop: 3 }, gap: '8px' },
          options: [
            { value: 'beginner', label: '剛開始探索' },
            { value: 'occasionally', label: '偶爾做設計' },
            { value: 'daily', label: '日常在做設計' },
          ],
          layout: { colSpan: 12 },
        },
        {
          name: 'expectation',
          displayName: '想練習什麼？',
          type: 'textarea',
          rows: 3,
          placeholder: '例如：我想學會安排標題、圖片和留白，讓資訊更好讀。',
          layout: { colSpan: 12 },
        },
      ],
    },
    {
      id: 'consent',
      fields: [
        {
          name: 'consent',
          type: 'checkbox',
          required: true,
          choiceLayout: { variant: 'default' },
          options: [{ value: 'agree', label: '我同意將上述資料用於本次工作坊聯繫。' }],
          layout: { colSpan: 12 },
        },
      ],
    },
  ];
  readonly attendeeArrays: FormArrayConfig[] = [
    {
      name: 'attendees',
      displayName: '參加者',
      minItems: 1,
      maxItems: 4,
      asyncValidators: [this.duplicateAttendeeEmailValidator],
      addLabel: '新增參加者',
      removeLabel: '移除參加者',
      copyLabel: '複製',
      moveUpLabel: '上移',
      moveDownLabel: '下移',
      itemFields: [
        { name: 'name', displayName: '姓名', required: true, placeholder: '請輸入姓名' },
        {
          name: 'email',
          displayName: '電子郵件',
          required: true,
          placeholder: 'name@example.com',
          hint: '輸入 taken@example.com 可測試 async validator。',
          asyncValidators: [this.attendeeEmailAvailabilityValidator],
        },
      ],
    },
  ];
  arrayLifecycleMessage = '';
  readonly arrayDemoForm = new FormGroup({
    registration: new FormControl<FormValues>(
      {
        attendees: [
          { name: '林小明', email: 'ming@example.com' },
          { name: '陳小華', email: 'hua@example.com' },
        ],
      },
      { nonNullable: true },
    ),
  });
  readonly asyncDemoFields: FieldConfig[] = [
    {
      name: 'username',
      displayName: '使用者名稱',
      hint: '輸入 admin 會模擬帳號已被使用。',
      asyncValidators: [this.nameAvailabilityValidator],
    },
  ];
  readonly asyncDemoForm = new FormGroup({
    profile: new FormControl<FormValues>({ username: '' }, { nonNullable: true }),
  });
  arrayDemoSubmitted = false;
  arrayDemoValid = true;
  genericSubmittedValue?: FormValues;
  workshopSubmittedValue?: FormValues;
  private arrayForm = viewChild<UltimateForm>('arrayForm');
  private headlessForm = viewChild<UltimateForm>('headlessForm');

  activity = false;
  workshop = false;
  arrayDemo = false;
  asyncDemo = false;
  headlessDemo = false;
  readonly headlessDemoFields: FieldConfig[] = [
    { name: 'name', displayName: '姓名', required: true, placeholder: '原生 input 控制項' },
    {
      name: 'country',
      displayName: '國家',
      type: 'select',
      options: ['台灣', '日本', '新加坡'],
      placeholder: '請選擇國家',
    },
    {
      name: 'topics',
      displayName: '關注主題',
      type: 'checkbox',
      choiceLayout: { variant: 'chip', columns: 3 },
      options: ['Layout', 'Validation', 'Accessibility'],
    },
    { name: 'note', displayName: '備註', type: 'textarea', rows: 4, placeholder: '由宿主 CSS 控制外觀' },
    {
      name: 'satisfaction',
      displayName: '整體評分',
      type: 'rating',
      required: true,
      hint: '這個欄位由 demo 透過 field registry 提供；選 1 測試同步錯誤，選 2 測試 async error。',
      validators: [this.ratingSyncValidator],
      asyncValidators: [this.ratingAsyncValidator],
    },
  ];
  readonly customFieldRegistry = { rating: RatingField };
  headlessSummaryGroups: UltimateFormErrorSummarySource[] = ['sync', 'async', 'server', 'array'];
  readonly headlessCvaDemoForm = new FormGroup({
    profile: new FormControl<FormValues>(
      { name: '', country: '', topics: [], note: '', satisfaction: '4' },
      { nonNullable: true },
    ),
  });
  fieldLifecycleLog: string[] = [];
  readonly headlessDemoTokens = {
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

  protected submitted = false;

  showGeneric() {
    this.activity = false;
    this.workshop = false;
    this.arrayDemo = false;
    this.asyncDemo = false;
    this.headlessDemo = false;
  }

  showWorkshop() {
    this.activity = false;
    this.workshop = true;
    this.arrayDemo = false;
    this.asyncDemo = false;
    this.headlessDemo = false;
  }

  showArrayDemo() {
    this.activity = false;
    this.workshop = false;
    this.arrayDemo = true;
    this.asyncDemo = false;
    this.headlessDemo = false;
    this.arrayDemoSubmitted = false;
  }

  showAsyncDemo() {
    this.activity = false;
    this.workshop = false;
    this.arrayDemo = false;
    this.asyncDemo = true;
    this.headlessDemo = false;
  }

  showHeadless() {
    this.activity = false;
    this.workshop = false;
    this.arrayDemo = false;
    this.asyncDemo = false;
    this.headlessDemo = true;
  }

  setHeadlessSummaryGroups(groups: UltimateFormErrorSummarySource[]) {
    this.headlessSummaryGroups = [...groups];
  }

  setHeadlessServerError() {
    this.headlessForm()?.setServerErrors({ name: ['伺服器拒絕這個名稱。'] });
  }

  onFieldLifecycle(event: UltimateFieldLifecycleEvent) {
    const location = event.arrayName
      ? `${event.arrayName}[${event.itemIndex}]${event.field.name}`
      : event.field.name;
    this.fieldLifecycleLog = [`${event.phase}: ${location}`, ...this.fieldLifecycleLog].slice(0, 8);
  }

  showActivity() {
    this.activity = true;
    this.workshop = false;
    this.arrayDemo = false;
    this.asyncDemo = false;
    this.headlessDemo = false;
    this.submitted = false;
  }

  submitArrayDemo() {
    if (!this.arrayForm()?.validate()) {
      this.arrayForm()?.focusFirstInvalid();
      return;
    }
    this.arrayDemoSubmitted = true;
  }

  onArrayLifecycle(change: { name: string; event: FormArrayItemLifecycleEvent }) {
    const action = { add: '新增', remove: '移除', copy: '複製', move: '排序' }[change.event.action];
    this.arrayLifecycleMessage = `${change.name}：${action}第 ${change.event.index + 1} 位參加者`;
  }

  saveGeneric(values: FormValues) {
    this.submitted = true;
    this.genericSubmittedValue = values;
  }

  saveWorkshop(values: FormValues) {
    this.submitted = true;
    this.workshopSubmittedValue = values;
  }
}
