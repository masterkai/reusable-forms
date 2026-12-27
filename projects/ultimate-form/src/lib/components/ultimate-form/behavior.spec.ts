import { Component, Input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ControlValueAccessor, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatSelectHarness } from '@angular/material/select/testing';
import { MatCheckboxHarness } from '@angular/material/checkbox/testing';
import { MatRadioButtonHarness } from '@angular/material/radio/testing';
import {
  UltimateForm,
  AsyncValidator,
  ArrayAsyncValidator,
  FieldConfig,
  FormArrayConfig,
  FormValues,
  ValidateOn,
  optional,
  isEmailValidator,
  isNotEmptyValidator,
  checkboxNotEmptyValidator,
  fieldsMatchValidator,
  provideUltimateFormFields,
} from '../../../public-api';

@Component({
  standalone: true,
  template: `
    <div data-test-registry-field>
      <span>{{ f.label }}</span>
      <input
        [formControl]="f.control"
        [id]="fieldId"
        [attr.aria-label]="ariaLabel"
        [attr.aria-describedby]="ariaDescribedBy"
        [attr.aria-invalid]="ariaInvalid"
        [attr.aria-disabled]="ariaDisabled"
        [attr.aria-readonly]="ariaReadOnly"
        [attr.aria-busy]="ariaBusy"
        [attr.aria-required]="ariaRequired"
      />
    </div>
  `,
  imports: [ReactiveFormsModule],
})
class RegistryTextField {
  @Input({ required: true }) f!: any;
  @Input() control: any;
  @Input() showLabel = true;
  @Input() renderMode = 'styled';
  @Input() loading = false;
  @Input() pending = false;
  @Input() validation: any;
  @Input() errors: string[] = [];
  @Input() asyncErrors: string[] = [];
  @Input() disabled = false;
  @Input() readonly = false;
  @Input() fieldId = '';
  @Input() ariaLabel = '';
  @Input() ariaDescribedBy = '';
  @Input() ariaInvalid = 'false';
  @Input() ariaDisabled = 'false';
  @Input() ariaReadOnly = 'false';
  @Input() ariaBusy = 'false';
  @Input() ariaRequired = 'false';
  @Input() a11y: any;
}

@Component({
  standalone: true,
  template: `
    <button
      type="button"
      data-test-cva-field
      [disabled]="disabled"
      (click)="increment()"
      (blur)="onTouched()"
    >{{ value }}</button>
  `,
})
class RegistryCvaField implements ControlValueAccessor {
  @Input({ required: true }) f!: any;
  @Input() control: any;
  @Input() showLabel = true;
  @Input() renderMode = 'styled';
  @Input() loading = false;
  @Input() pending = false;
  @Input() validation: any;
  @Input() errors: string[] = [];
  @Input() asyncErrors: string[] = [];
  @Input() disabled = false;
  @Input() readonly = false;
  @Input() fieldId = '';
  @Input() ariaLabel = '';
  @Input() ariaDescribedBy = '';
  @Input() ariaInvalid = 'false';
  @Input() ariaDisabled = 'false';
  @Input() ariaReadOnly = 'false';
  @Input() ariaBusy = 'false';
  @Input() ariaRequired = 'false';
  @Input() a11y: any;
  value = '';
  private onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  writeValue(value: unknown) {
    this.value = String(value ?? '');
  }
  registerOnChange(fn: (value: string) => void) {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean) {
    this.disabled = isDisabled;
  }
  increment() {
    this.value = String(Number(this.value || 0) + 1);
    this.onChange(this.value);
  }
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, UltimateForm],
  template: `
    <div [formGroup]="form">
      <app-ultimate-form
        formControlName="profile"
        [fields]="fields"
        [customFields]="registry"
        [isButtonVisible]="false"
        [isDisplayNameVisible]="true"
        [validateOn]="mode"
      />
    </div>
  `,
})
class CustomCvaHost {
  readonly mode = ValidateOn.Change;
  readonly fields: FieldConfig[] = [{ name: 'count', type: 'counter' }];
  readonly registry = { counter: RegistryCvaField };
  readonly form = new FormGroup({
    profile: new FormControl<FormValues>({ count: '3' }, { nonNullable: true }),
  });
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, UltimateForm],
  providers: [provideUltimateFormFields({ registered: RegistryTextField })],
  template: `
    <app-ultimate-form
      [fields]="fields"
      [isButtonVisible]="false"
      [isDisplayNameVisible]="true"
      [validateOn]="mode"
    />
  `,
})
class RegistryProviderHost {
  readonly mode = ValidateOn.Change;
  readonly fields: FieldConfig[] = [{ name: 'custom', type: 'registered' }];
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, UltimateForm],
  template: `
    <div [formGroup]="form">
      <app-ultimate-form
        formControlName="profile"
        [fields]="fields"
        [isButtonVisible]="false"
        [isDisplayNameVisible]="true"
        [validateOn]="mode"
      />
    </div>
  `,
})
class CvaHost {
  readonly mode = ValidateOn.Change;
  readonly fields: FieldConfig[] = [{ name: 'name', required: true }];
  readonly form = new FormGroup({
    profile: new FormControl<FormValues>({ name: '' }, { nonNullable: true }),
  });
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, UltimateForm],
  template: `
    <div [formGroup]="form">
      <app-ultimate-form
        formControlName="profile"
        [fields]="fields"
        [isButtonVisible]="false"
        [isDisplayNameVisible]="true"
        [validateOn]="mode"
      />
    </div>
  `,
})
class AsyncCvaHost {
  readonly mode = ValidateOn.Change;
  readonly fields: FieldConfig[] = [
    {
      name: 'username',
      asyncValidators: [
        {
          errorMessage: 'This username is already taken.',
          checkFn: async (value) => {
            await Promise.resolve();
            return value !== 'taken';
          },
        },
      ],
    },
  ];
  readonly form = new FormGroup({
    profile: new FormControl<FormValues>({ username: '' }, { nonNullable: true }),
  });
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, UltimateForm],
  template: `
    <div [formGroup]="form">
      <app-ultimate-form
        formControlName="registration"
        [arrays]="arrays"
        [isButtonVisible]="false"
        [isDisplayNameVisible]="true"
        [validateOn]="mode"
      />
    </div>
  `,
})
class ArrayAsyncCvaHost {
  readonly mode = ValidateOn.Change;
  readonly arrays: FormArrayConfig[] = [
    {
      name: 'attendees',
      minItems: 1,
      itemFields: [
        {
          name: 'email',
          asyncValidators: [
            {
              errorMessage: 'This email is already registered.',
              checkFn: async (value) => {
                await Promise.resolve();
                return value !== 'taken@example.com';
              },
            },
          ],
        },
      ],
    },
  ];
  readonly form = new FormGroup({
    registration: new FormControl<FormValues>(
      { attendees: [{ email: '' }] },
      { nonNullable: true },
    ),
  });
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, UltimateForm],
  template: `
    <div [formGroup]="form">
      <app-ultimate-form
        formControlName="registration"
        [arrays]="arrays"
        [isButtonVisible]="false"
        [isDisplayNameVisible]="true"
        [validateOn]="mode"
      />
    </div>
  `,
})
class ArrayLevelAsyncCvaHost {
  readonly mode = ValidateOn.Change;
  readonly duplicateEmail: ArrayAsyncValidator = {
    errorMessage: 'Attendee emails must be unique.',
    checkFn: async (items) => {
      await Promise.resolve();
      const emails = items.map((item) => String(item['email']).trim().toLowerCase()).filter(Boolean);
      return emails.length === new Set(emails).size;
    },
  };
  readonly arrays: FormArrayConfig[] = [
    {
      name: 'attendees',
      minItems: 2,
      initialItems: [{ email: 'one@example.com' }, { email: 'two@example.com' }],
      asyncValidators: [this.duplicateEmail],
      itemFields: [{ name: 'email' }],
    },
  ];
  readonly form = new FormGroup({
    registration: new FormControl<FormValues>(
      { attendees: [{ email: 'one@example.com' }, { email: 'two@example.com' }] },
      { nonNullable: true },
    ),
  });
}

describe('UltimateForm', () => {
  let fixture: ComponentFixture<UltimateForm>, form: UltimateForm, root: HTMLElement;
  function setup(fields: (FieldConfig | string)[], extra: Record<string, unknown> = {}) {
    fixture = TestBed.createComponent(UltimateForm);
    form = fixture.componentInstance;
    root = fixture.nativeElement;
    for (const [k, v] of Object.entries({
      fields,
      isButtonVisible: true,
      isDisplayNameVisible: true,
      validateOn: ValidateOn.Change,
      ...extra,
    }))
      fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    return TestbedHarnessEnvironment.loader(fixture);
  }
  function set(key: string, value: unknown) {
    fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
  }
  function type(value: string, i = 0) {
    const input = root.querySelectorAll('input')[i];
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }
  it('T02 strings, zero, decimals, empty values and select alias', async () => {
    const loader = setup(
      ['text', 'password', 'number', 'radio', 'checkbox', 'select', 'dropdown'].map((type) => ({
        name: type,
        type,
        options: ['A'],
      })),
    );
    expect(form.getValues()).toEqual({
      text: '',
      password: '',
      number: '',
      radio: '',
      checkbox: [],
      select: '',
      dropdown: '',
    });
    type('Ada');
    type(' p ', 1);
    type('0', 2);
    expect(form.getValues()['number']).toBe('0');
    type('0.5', 2);
    await (await loader.getHarness(MatRadioButtonHarness)).check();
    await (await loader.getHarness(MatCheckboxHarness)).check();
    for (const s of await loader.getAllHarnesses(MatSelectHarness)) {
      await s.open();
      await s.clickOptions({ text: 'A' });
    }
    expect(form.getValues()).toEqual({
      text: 'Ada',
      password: ' p ',
      number: '0.5',
      radio: 'A',
      checkbox: ['A'],
      select: 'A',
      dropdown: 'A',
    });
  });
  it('T03 codes, disabled options and ordered unique selection', async () => {
    const loader = setup([
      {
        name: 'a',
        type: 'checkbox',
        options: ['x', 'y', 'z'].map((value) => ({
          value,
          label: 'same',
          disabled: value === 'z',
        })),
      },
    ]);
    const boxes = await loader.getAllHarnesses(MatCheckboxHarness);
    expect(await boxes[2].isDisabled()).toBeTrue();
    await boxes[1].check();
    await boxes[0].check();
    expect(form.getValues()['a']).toEqual(['x', 'y']);
    form.patchValues({ a: ['y', 'x', 'x'] });
    expect(form.getValues()['a']).toEqual(['x', 'y']);
  });
  it('T04 optional blanks, required whitespace and empty arrays', () => {
    setup([{ name: 'email', validators: [optional(isEmailValidator)] }, 'place']);
    type('  ');
    expect(form.submitForm()).toBeTrue();
    type('abc');
    expect(form.validate()).toBeFalse();
    set('fields', [
      { name: 'a', required: true },
      { name: 'b', type: 'checkbox', required: true },
    ]);
    form.setValues({ a: '  ', b: [] });
    expect(form.submitForm()).toBeFalse();
    form.patchValues({ a: '0' });
    expect(form.validate()).toBeFalse();
    form.patchValues({ b: ['ok'] });
    expect(form.submitForm()).toBeTrue();
  });
  it('T05 independent global, field, checkbox and cross errors', () => {
    setup(
      [
        'a',
        { name: 'b', validators: [isEmailValidator] },
        { name: 'c', type: 'checkbox', validators: [checkboxNotEmptyValidator] },
      ],
      {
        globalValidators: [isNotEmptyValidator],
        multiFieldValidators: [fieldsMatchValidator({ name: 'a' }, { name: 'b' })],
      },
    );
    type('wrong');
    form.validate();
    fixture.detectChanges();
    for (const msg of ['cannot be empty', 'Email', 'must match', 'one option'])
      expect(root.textContent).toContain(msg);
    type('wrong', 1);
    expect(root.textContent).not.toContain('must match');
    expect(root.textContent).toContain('Email');
  });
  it('T06 Submit, Change, external control and single native submit', () => {
    setup([{ name: 'a', required: true }], { validateOn: ValidateOn.Submit });
    const send = spyOn(form.submit, 'emit');
    type(' ');
    expect(root.textContent).not.toContain('必填');
    root.querySelector('button')!.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('必填');
    type('ok');
    root.querySelector('form')!.requestSubmit();
    expect(send).toHaveBeenCalledTimes(1);
    set('isButtonVisible', false);
    root.querySelector('form')!.requestSubmit();
    expect(send).toHaveBeenCalledTimes(1);
    form.reset();
    fixture.detectChanges();
    expect(root.textContent).not.toContain('必填');
    expect(form.validate()).toBeFalse();
    fixture.detectChanges();
    expect(root.textContent).toContain('必填');
    form.reset();
    set('validateOn', ValidateOn.Change);
    root.querySelector('input')!.focus();
    root.querySelector('input')!.blur();
    fixture.detectChanges();
    expect(root.textContent).toContain('必填');
  });
  it('T07 late records, null, batch events, dirty and baseline', () => {
    setup([], { initialValues: { a: 'early' } });
    set('fields', ['a', { name: 'b', required: true }]);
    expect(form.getValues()['a']).toBe('early');
    const edits = spyOn(form.valueChange, 'emit'),
      dirty = spyOn(form.dirtyChange, 'emit'),
      valid = spyOn(form.validityChange, 'emit');
    set('initialValues', { a: null, b: 'late' });
    expect(form.getValues()).toEqual({ a: '', b: 'late' });
    form.setValues({ a: 'one' });
    expect(edits).not.toHaveBeenCalled();
    expect(form.getValues()['b']).toBe('');
    form.patchValues({ a: 'two', b: 'three' }, { emitEvent: true });
    form.patchValues({ b: 'three' }, { emitEvent: true });
    expect(edits).toHaveBeenCalledTimes(1);
    expect(dirty).not.toHaveBeenCalled();
    type('user');
    form.reset();
    expect(form.getValues()['b']).toBe('late');
    form.reset({ a: 'new' });
    form.patchValues({ a: null });
    form.reset();
    expect(form.getValues()['a']).toBe('new');
    expect(dirty.calls.allArgs()).toEqual([[true], [false]]);
    expect(valid.calls.allArgs()).toEqual([[true], [false], [true], [false]]);
  });
  it('T08 preserves edits across reorder, initial replay and remount', () => {
    setup(['x', 'y'], { initialValues: { x: 'old' } });
    const edits = spyOn(form.valueChange, 'emit');
    type('user');
    set('fields', ['y', 'x']);
    set('initialValues', { x: 'old' });
    set('initialValues', { x: 'new' });
    expect(form.getValues()['x']).toBe('user');
    set('fields', ['y']);
    set('fields', ['x', 'y']);
    expect(form.getValues()['x']).toBe('');
    type('once');
    expect(edits).toHaveBeenCalledTimes(2);
  });
  it('T09 visibility, locks, conditional required and paused cross rules', () => {
    setup(
      [
        'mode',
        { name: 'id', type: 'radio', readonly: true, required: true, options: ['X'] },
        { name: 'off', disabled: true, required: true },
        { name: 'url', visibleWhen: (v) => v['mode'] === 'on', requiredWhen: () => true },
      ],
      { multiFieldValidators: [fieldsMatchValidator({ name: 'off' }, { name: 'url' })] },
    );
    expect(root.querySelector('mat-radio-group')).toBeNull();
    expect(form.validate()).toBeTrue();
    form.patchValues({ mode: 'on' });
    expect(form.validate()).toBeFalse();
    form.patchValues({ url: 'url', mode: 'off' });
    expect(form.getValues()['url']).toBe('url');
    expect(form.getSubmitValues()).toEqual({ mode: 'off', id: '' });
    set('readonly', true);
    expect(form.submitForm()).toBeFalse();
    set('disabled', true);
    expect(form.getSubmitValues()).toEqual({});
  });
  it('supports disabledWhen and preserveValue for conditional fields', () => {
    setup(
      [
        { name: 'accountType', type: 'radio', options: ['personal', 'company'] },
        {
          name: 'companyName',
          visibleWhen: (values) => values['accountType'] === 'company',
          preserveValue: false,
        },
        {
          name: 'preservedNote',
          visibleWhen: (values) => values['accountType'] === 'company',
        },
        {
          name: 'personalCode',
          disabledWhen: (values) => values['accountType'] === 'company',
        },
      ],
      {
        initialValues: {
          accountType: 'personal',
          companyName: 'Acme',
          preservedNote: 'keep me',
          personalCode: 'P-001',
        },
      },
    );
    expect(root.querySelector('#' + (form as any).rows[1].id)).toBeNull();
    expect(form.getValues()['companyName']).toBe('');
    expect(form.getValues()['preservedNote']).toBe('keep me');
    expect((form as any).rows[3].control.disabled).toBeFalse();

    form.patchValues({ accountType: 'company' });
    fixture.detectChanges();
    expect(root.querySelector('#' + (form as any).rows[1].id)).not.toBeNull();
    expect((form as any).rows[3].control.disabled).toBeTrue();
    expect(form.getSubmitValues()['personalCode']).toBeUndefined();

    form.patchValues({ companyName: 'New Co' });
    form.patchValues({ accountType: 'personal' });
    fixture.detectChanges();
    expect(form.getValues()['companyName']).toBe('');
    expect(form.getValues()['preservedNote']).toBe('keep me');
  });
  it('T10 independent radios and defensive snapshots', async () => {
    const fields = [
      { name: 'x', type: 'radio', options: ['yes'] },
      { name: 'y', type: 'checkbox', options: ['yes'] },
    ];
    const a = setup(fields),
      first = form,
      firstRoot = root;
    const b = setup(fields);
    root.after(firstRoot);
    for (const loader of [a, b]) await (await loader.getHarness(MatRadioButtonHarness)).check();
    expect(await (await a.getHarness(MatRadioButtonHarness)).isChecked()).toBeTrue();
    expect(first.getValues()['x']).toBe('yes');
    form.valueChange.subscribe((values: FormValues) => (values['y'] as string[]).push('no'));
    await (await b.getHarness(MatCheckboxHarness)).check();
    (form.getValues()['y'] as string[]).push('no');
    expect(form.getSubmitValues()['y']).toEqual(['yes']);
  });
  it('T11 server summary, actual changes, focus and request lock', () => {
    setup(['a', 'b', { name: 'c', readonly: true }]);
    form.setServerErrors({ b: ['conflict'], unknown: ['unknown'], c: ['locked'] });
    fixture.detectChanges();
    expect(root.querySelector('.summary')?.textContent).toContain('locked');
    form.patchValues({ b: '', a: 'new' });
    expect(form.submitForm()).toBeFalse();
    expect(document.activeElement).toBe(root.querySelectorAll('input')[1]);
    type('fixed', 1);
    expect(root.textContent).not.toContain('conflict');
    expect(form.validate()).toBeFalse();
    form.setServerErrors({});
    set('submitting', true);
    expect(form.submitForm()).toBeFalse();
    set('submitting', false);
    expect(form.submitForm()).toBeTrue();
  });
  it('T14 missing code, option relabel and retained value', async () => {
    setup([{ name: 'code', type: 'select' }], { initialValues: { code: 'A' } });
    expect(root.textContent).toContain('未包含');
    set('fields', [{ name: 'code', type: 'select', options: [{ value: 'A', label: 'updated' }] }]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(form.getValues()['code']).toBe('A');
    expect(root.textContent).toContain('updated');
  });
  for (const fields of [
    ['x', 'x'],
    [' '],
    ['constructor'],
    ['prototype'],
    ['__proto__'],
    [{ name: 'x', type: 'bad' }],
    [{ name: 'x', options: ['a', 'a'] }],
  ]) {
    it('T14 rejects ' + JSON.stringify(fields), () =>
      expect(() => setup(fields)).toThrowError(/name|unsupported|duplicate/),
    );
  }
  it('T14 missing cross key', () =>
    expect(() =>
      setup(['a'], {
        multiFieldValidators: [fieldsMatchValidator({ name: 'a' }, { name: 'missing' })],
      }),
    ).toThrowError(/missing/));

  it('T09 readonly choice controls cannot take keyboard input, and removed focus returns', async () => {
    setup(
      [
        'focus',
        'other',
        ...['select', 'checkbox', 'radio'].map((type) => ({
          name: type,
          type,
          readonly: true,
          options: ['A'],
        })),
      ],
      { isDisplayNameVisible: false, initialValues: { radio: 'A', checkbox: ['A'], select: 'A' } },
    );
    expect(root.querySelector('mat-select,mat-checkbox,mat-radio-button')).toBeNull();
    const input = root.querySelector('input')!;
    input.focus();
    expect(input.getAttribute('aria-label')).toBe('focus');
    set('fields', ['other']);
    await fixture.whenStable();
    expect(document.activeElement).toBe(root.querySelector('input'));
  });
  it('T07 emits initial validity once, then only transitions', () => {
    fixture = TestBed.createComponent(UltimateForm);
    form = fixture.componentInstance;
    const emit = spyOn(form.validityChange, 'emit');
    for (const [k, v] of Object.entries({
      fields: [{ name: 'x', required: true }],
      isButtonVisible: false,
      isDisplayNameVisible: false,
      validateOn: ValidateOn.Submit,
    }))
      fixture.componentRef.setInput(k, v);
    fixture.detectChanges();
    form.patchValues({ x: 'A' });
    form.patchValues({ x: 'B' });
    form.validate();
    form.reset();
    expect(emit.calls.allArgs()).toEqual([[false], [true], [false]]);
  });
  it('supports sections and responsive field spans', () => {
    setup([], {
      sections: [
        {
          id: 'contact',
          title: 'Contact',
          description: 'Details',
          layout: {
            columns: { mobile: 12, tablet: 12, desktop: 12 },
            gap: '24px',
            breakpoint: 'container',
          },
          fields: [
            {
              name: 'name',
              required: true,
              layout: {
                colSpan: { mobile: 12, desktop: 6 },
                rowSpan: { mobile: 1, desktop: 2 },
                order: { mobile: 2, desktop: 1 },
              },
            },
            { name: 'email', layout: { colSpan: 12, order: 2 } },
          ],
        },
      ],
    });
    expect(root.querySelectorAll('.form-section').length).toBe(1);
    expect(root.textContent).toContain('Contact');
    expect(root.textContent).toContain('Details');
    const section = root.querySelector<HTMLElement>('.form-section')!;
    expect(section.dataset['layoutMode']).toBe('container');
    expect(section.style.getPropertyValue('--section-columns-desktop')).toBe('12');
    expect(section.style.getPropertyValue('--section-gap')).toBe('24px');
    const shells = root.querySelectorAll<HTMLElement>('.field-shell');
    expect(shells[0].style.getPropertyValue('--field-span-mobile')).toBe('12');
    expect(shells[0].style.getPropertyValue('--field-span-desktop')).toBe('6');
    expect(shells[0].style.getPropertyValue('--field-row-span-desktop')).toBe('2');
    expect(shells[0].style.getPropertyValue('--field-order-mobile')).toBe('2');
    expect(shells[1].style.getPropertyValue('--field-order-desktop')).toBe('2');
    expect(form.getValues()).toEqual({ name: '', email: '' });
  });
  it('renders headless native controls and applies design tokens', () => {
    setup(
      [
        { name: 'name', required: true },
        { name: 'country', type: 'select', options: ['Taiwan', 'Japan'] },
        { name: 'topics', type: 'checkbox', options: ['Design', 'Code'] },
      ],
      {
        renderMode: 'headless',
        designTokens: {
          primary: '#7c3aed',
          border: '#c4b5fd',
          radius: '14px',
        },
      },
    );
    const formElement = root.querySelector<HTMLFormElement>('form')!;
    expect(formElement.classList).toContain('uf-headless');
    expect(root.querySelector('mat-form-field')).toBeNull();
    expect(root.querySelectorAll('.headless-field').length).toBe(2);
    expect(root.querySelector('input[aria-label="name"]')).not.toBeNull();
    expect(root.querySelector('select[aria-label="country"]')).not.toBeNull();
    expect(root.querySelector('.headless-choice-list input[type="checkbox"]')).not.toBeNull();
    expect(formElement.style.getPropertyValue('--uf-primary')).toBe('#7c3aed');
    expect(formElement.style.getPropertyValue('--uf-radius')).toBe('14px');

    const checkbox = root.querySelector<HTMLInputElement>('.headless-choice-list input[type="checkbox"]')!;
    checkbox.click();
    fixture.detectChanges();
    expect(form.getValues()['topics']).toEqual(['Design']);
  });
  it('keeps focus on the edited field in sections mode', () => {
    setup([], {
      sections: [
        {
          id: 'contact',
          fields: ['first', 'second'],
        },
      ],
    });
    const inputs = root.querySelectorAll<HTMLInputElement>('input');
    inputs[1].focus();
    inputs[1].value = 'A';
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(inputs[1]);
  });
  it('renders card and chip choice variants with accessible native controls', () => {
    setup([], {
      sections: [
        {
          id: 'choices',
          fields: [
            {
              name: 'session',
              type: 'radio',
              choiceLayout: { variant: 'card', columns: { mobile: 1, desktop: 2 } },
              options: [{ value: 'a', label: 'A', description: 'First option' }],
            },
            {
              name: 'topics',
              type: 'checkbox',
              choiceLayout: { variant: 'chip' },
              options: ['Design'],
            },
          ],
        },
      ],
    });
    expect(root.querySelector('.choice-card-list')).not.toBeNull();
    expect(root.querySelector('.choice-chip-list')).not.toBeNull();
    const radio = root.querySelector<HTMLInputElement>('.choice-card-list input[type="radio"]')!;
    radio.click();
    fixture.detectChanges();
    expect(form.getValues()['session']).toBe('a');
    expect(radio.checked).toBeTrue();
    const checkbox = root.querySelector<HTMLInputElement>('.choice-chip-list input[type="checkbox"]')!;
    checkbox.click();
    fixture.detectChanges();
    expect(form.getValues()['topics']).toEqual(['Design']);
    expect(checkbox.checked).toBeTrue();
  });
  it('supports ControlValueAccessor values and repeatable FormArray items', () => {
    setup(['name'], {
      arrays: [
        {
          name: 'attendees',
          displayName: '參加者',
          minItems: 1,
          itemFields: [{ name: 'fullName', required: true }],
        },
      ],
    });
    const cvaChange = jasmine.createSpy('cvaChange');
    form.registerOnChange(cvaChange);
    form.writeValue({ name: 'Ada', attendees: [{ fullName: 'Grace' }] });
    fixture.detectChanges();
    expect(form.getValues()).toEqual({ name: 'Ada', attendees: [{ fullName: 'Grace' }] });
    expect(root.querySelectorAll('.array-item').length).toBe(1);
    root.querySelector<HTMLButtonElement>('.form-array > button')!.click();
    fixture.detectChanges();
    expect(form.getValues()['attendees']).toEqual([
      { fullName: 'Grace' },
      { fullName: '' },
    ]);
    expect(cvaChange).toHaveBeenCalled();
  });
  it('enforces FormArray min/max items and validates each item', () => {
    setup([], {
      arrays: [
        {
          name: 'attendees',
          minItems: 1,
          maxItems: 2,
          itemFields: [{ name: 'name', required: true }],
        },
      ],
    });
    const add = () => root.querySelector<HTMLButtonElement>('.form-array > button')!;
    const remove = () => root.querySelector<HTMLButtonElement>('.array-remove-button');
    expect(root.querySelectorAll('.array-item').length).toBe(1);
    expect(remove()).toBeNull();
    expect(add().disabled).toBeFalse();
    expect(form.validate()).toBeFalse();
    const first = root.querySelector<HTMLInputElement>('.array-item input')!;
    first.value = 'Ada';
    first.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(form.validate()).toBeTrue();
    add().click();
    fixture.detectChanges();
    expect(root.querySelectorAll('.array-item').length).toBe(2);
    const array = fixture.debugElement.query(By.css('uf-form-array-field')).componentInstance as any;
    expect(array.config().maxItems).toBe(2);
    expect(array.items.length).toBe(2);
    expect(array.atMax).toBeTrue();
    expect(add().disabled).toBeTrue();
    expect(remove()?.disabled).toBeFalse();
  });
  it('supports FormArray item lifecycle operations with stable item identity', () => {
    setup([], {
      arrays: [
        {
          name: 'attendees',
          minItems: 1,
          maxItems: 4,
          initialItems: [{ name: 'Ada' }, { name: 'Grace' }],
          itemFields: [{ name: 'name' }],
        },
      ],
    });
    const array = fixture.debugElement.query(By.css('uf-form-array-field')).componentInstance as any;
    const lifecycle = jasmine.createSpy('lifecycle');
    array.lifecycleChange.subscribe(lifecycle);
    const ids = () => array.items.map((item: { id: string }) => item.id);
    expect(ids().length).toBe(2);
    expect(new Set(ids()).size).toBe(2);

    expect(array.copyItem(0)).toBe(1);
    fixture.detectChanges();
    expect(form.getValues()['attendees']).toEqual([
      { name: 'Ada' },
      { name: 'Ada' },
      { name: 'Grace' },
    ]);
    expect(lifecycle.calls.mostRecent().args[0].action).toBe('copy');

    expect(array.moveItem(2, 0)).toBeTrue();
    fixture.detectChanges();
    expect(form.getValues()['attendees']).toEqual([
      { name: 'Grace' },
      { name: 'Ada' },
      { name: 'Ada' },
    ]);
    expect(lifecycle.calls.mostRecent().args[0]).toEqual(
      jasmine.objectContaining({ action: 'move', fromIndex: 2, toIndex: 0 }),
    );

    expect(array.removeItem(1)).toBeTrue();
    fixture.detectChanges();
    expect(form.getValues()['attendees']).toEqual([{ name: 'Grace' }, { name: 'Ada' }]);
    expect(lifecycle.calls.mostRecent().args[0].action).toBe('remove');
  });
  it('focuses the first invalid FormArray item field', () => {
    setup([], {
      arrays: [
        {
          name: 'attendees',
          minItems: 1,
          itemFields: [{ name: 'name', required: true }],
        },
      ],
    });
    const array = fixture.debugElement.query(By.css('uf-form-array-field')).componentInstance as any;
    form.validate();
    expect(array.focusFirstInvalid()).toBeTrue();
    expect(document.activeElement).toBe(root.querySelector('.array-item input'));
  });
  it('validates FormArray item fields asynchronously', async () => {
    setup([], {
      arrays: [
        {
          name: 'attendees',
          minItems: 1,
          itemFields: [
            {
              name: 'email',
              asyncValidators: [
                {
                  errorMessage: 'This email is already registered.',
                  checkFn: async (value: unknown) => {
                    await Promise.resolve();
                    return value !== 'taken@example.com';
                  },
                },
              ],
            },
          ],
        },
      ],
    });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(form.validate()).toBeTrue();

    const input = root.querySelector<HTMLInputElement>('.array-item input')!;
    input.value = 'taken@example.com';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(form.validate()).toBeFalse();

    await fixture.whenStable();
    fixture.detectChanges();
    expect(form.validate()).toBeFalse();
    expect(root.textContent).toContain('This email is already registered.');

    input.value = 'available@example.com';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(form.validate()).toBeTrue();
  });
  it('cleans up pending async validation when a FormArray item is removed', async () => {
    let resolveValidation!: (valid: boolean) => void;
    const validator: AsyncValidator = {
      errorMessage: 'This email is already registered.',
      checkFn: () => new Promise<boolean>((resolve) => (resolveValidation = resolve)),
    };
    setup([], {
      arrays: [
        {
          name: 'attendees',
          minItems: 0,
          initialItems: [{ email: 'pending@example.com' }],
          itemFields: [{ name: 'email', asyncValidators: [validator] }],
        },
      ],
    });
    expect(form.validate()).toBeFalse();

    root.querySelector<HTMLButtonElement>('.array-remove-button')!.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('.array-item').length).toBe(0);
    expect(form.validate()).toBeTrue();

    resolveValidation(false);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(form.validate()).toBeTrue();
    expect(root.textContent).not.toContain('This email is already registered.');
  });
  it('syncs FormArray async pending and errors through formControlName', async () => {
    const hostFixture = TestBed.createComponent(ArrayAsyncCvaHost);
    const host = hostFixture.componentInstance;
    hostFixture.detectChanges();
    const control = host.form.controls.registration;
    expect(control.pending).toBeTrue();
    await hostFixture.whenStable();
    hostFixture.detectChanges();
    expect(control.valid).toBeTrue();

    const input = (hostFixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('.array-item input')!;
    input.value = 'taken@example.com';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    hostFixture.detectChanges();
    expect(control.pending).toBeTrue();
    const itemArray = hostFixture.debugElement.query(By.css('uf-form-array-field')).componentInstance as any;
    expect(itemArray.formArray.pending).toBeTrue();
    await hostFixture.whenStable();
    hostFixture.detectChanges();
    expect(control.invalid).toBeTrue();
    expect(itemArray.formArray.invalid).toBeTrue();
    expect(itemArray.formArray.at(0).get('email').errors?.['ultimateForm'].messages).toContain(
      'This email is already registered.',
    );
    expect(itemArray.formArray.at(0).invalid).toBeTrue();
    expect(itemArray.formArray.at(0).errors?.['ultimateForm'].fields.email).toContain(
      'This email is already registered.',
    );
    expect(control.errors?.['ultimateForm'].arrays).toContain('attendees');
    expect(control.errors?.['ultimateForm'].arrayErrors.attendees[0].index).toBe(0);
    expect(control.errors?.['ultimateForm'].arrayErrors.attendees[0].fields.email).toContain(
      'This email is already registered.',
    );

    input.value = 'available@example.com';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    hostFixture.detectChanges();
    await hostFixture.whenStable();
    hostFixture.detectChanges();
    expect(control.valid).toBeTrue();
    expect(control.errors).toBeNull();
    expect(itemArray.formArray.valid).toBeTrue();
    expect(itemArray.formArray.errors).toBeNull();
    expect(itemArray.formArray.at(0).valid).toBeTrue();
    expect(itemArray.formArray.at(0).errors).toBeNull();
  });
  it('validates duplicate values across FormArray items asynchronously', async () => {
    const hostFixture = TestBed.createComponent(ArrayLevelAsyncCvaHost);
    const host = hostFixture.componentInstance;
    hostFixture.detectChanges();
    const control = host.form.controls.registration;
    await hostFixture.whenStable();
    hostFixture.detectChanges();
    expect(control.valid).toBeTrue();

    const inputs = (hostFixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(
      '.array-item input',
    );
    inputs[1].value = 'one@example.com';
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    hostFixture.detectChanges();
    expect(control.pending).toBeTrue();
    await hostFixture.whenStable();
    hostFixture.detectChanges();
    expect(control.invalid).toBeTrue();
    expect(control.errors?.['ultimateForm'].arrays).toContain('attendees');
    expect(control.errors?.['ultimateForm'].arrayErrors.attendees[0]).toEqual({
      index: -1,
      fields: {},
      messages: ['Attendee emails must be unique.'],
    });
    expect((hostFixture.nativeElement.textContent.match(/Attendee emails must be unique\./g) ?? []).length).toBe(1);
    const arrayField = hostFixture.debugElement.query(By.css('uf-form-array-field')).componentInstance as any;
    expect(arrayField.formArray.invalid).toBeTrue();
    expect(arrayField.formArray.errors?.['ultimateForm'].arrayErrors[0].index).toBe(-1);
    expect(arrayField.formArray.errors?.['ultimateForm'].arrayErrors[0].messages).toContain(
      'Attendee emails must be unique.',
    );

    inputs[1].value = 'two@example.com';
    inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    hostFixture.detectChanges();
    await hostFixture.whenStable();
    hostFixture.detectChanges();
    expect(control.valid).toBeTrue();
    expect(control.errors).toBeNull();
    expect(arrayField.formArray.valid).toBeTrue();
    expect(arrayField.formArray.errors).toBeNull();
  });
  it('cancels pending FormArray validation immediately when disabled', () => {
    let resolveValidation!: (valid: boolean) => void;
    const validator: AsyncValidator = {
      errorMessage: 'This email is already registered.',
      checkFn: () => new Promise<boolean>((resolve) => (resolveValidation = resolve)),
    };
    setup([], {
      arrays: [
        {
          name: 'attendees',
          minItems: 1,
          initialItems: [{ email: 'pending@example.com' }],
          itemFields: [{ name: 'email', asyncValidators: [validator] }],
        },
      ],
    });
    const pending = spyOn(form.pendingChange, 'emit');
    expect(form.validate()).toBeFalse();
    set('disabled', true);
    expect(form.validate()).toBeTrue();
    expect(pending).toHaveBeenCalledWith(false);
    resolveValidation(false);
  });
  it('cancels pending FormArray validation immediately when readonly', () => {
    let resolveValidation!: (valid: boolean) => void;
    const validator: AsyncValidator = {
      errorMessage: 'This email is already registered.',
      checkFn: () => new Promise<boolean>((resolve) => (resolveValidation = resolve)),
    };
    setup([], {
      arrays: [
        {
          name: 'attendees',
          minItems: 1,
          initialItems: [{ email: 'pending@example.com' }],
          itemFields: [{ name: 'email', asyncValidators: [validator] }],
        },
      ],
    });
    const pending = spyOn(form.pendingChange, 'emit');
    expect(form.validate()).toBeFalse();
    set('readonly', true);
    expect(form.validate()).toBeTrue();
    expect(pending).toHaveBeenCalledWith(false);
    resolveValidation(false);
  });
  it('syncs UltimateForm validity, errors, dirty and touched through formControlName', async () => {
    const hostFixture = TestBed.createComponent(CvaHost);
    const host = hostFixture.componentInstance;
    hostFixture.detectChanges();
    const control = host.form.controls.profile;
    expect(control.invalid).toBeTrue();
    expect(control.errors?.['ultimateForm']).toBeTruthy();
    expect(control.errors?.['ultimateForm'].fields.name).toContain('此欄位為必填');
    expect(control.dirty).toBeFalse();
    expect(control.touched).toBeFalse();

    const hostRoot = hostFixture.nativeElement as HTMLElement;
    const input = hostRoot.querySelector<HTMLInputElement>('input')!;
    input.value = 'Ada';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    hostFixture.detectChanges();
    await hostFixture.whenStable();
    hostFixture.detectChanges();
    expect(control.valid).toBeTrue();
    expect(control.errors).toBeNull();
    expect(control.dirty).toBeTrue();

    input.focus();
    input.blur();
    hostFixture.detectChanges();
    expect(control.touched).toBeTrue();
  });
  it('syncs async validator pending, valid, invalid and errors through formControlName', async () => {
    const hostFixture = TestBed.createComponent(AsyncCvaHost);
    const host = hostFixture.componentInstance;
    hostFixture.detectChanges();
    const control = host.form.controls.profile;
    expect(control.pending).toBeTrue();

    await hostFixture.whenStable();
    hostFixture.detectChanges();
    expect(control.valid).toBeTrue();
    expect(control.errors).toBeNull();

    const input = (hostFixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input')!;
    input.value = 'taken';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    hostFixture.detectChanges();
    expect(control.pending).toBeTrue();

    await hostFixture.whenStable();
    hostFixture.detectChanges();
    expect(control.invalid).toBeTrue();
    expect(control.pending).toBeFalse();
    expect(control.errors?.['ultimateForm'].fields.username).toContain('This username is already taken.');

    input.value = 'available';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    hostFixture.detectChanges();
    expect(control.pending).toBeTrue();
    await hostFixture.whenStable();
    hostFixture.detectChanges();
    expect(control.valid).toBeTrue();
    expect(control.errors).toBeNull();
  });
  it('runs async validators and exposes pending state', async () => {
    const available: AsyncValidator = {
      errorMessage: 'This username is already taken.',
      checkFn: async (value) => {
        await Promise.resolve();
        return value !== 'taken';
      },
    };
    setup([{ name: 'username', asyncValidators: [available] }]);
    const pending = spyOn(form.pendingChange, 'emit');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(form.validate()).toBeTrue();

    type('taken');
    expect(form.validate()).toBeFalse();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(form.validate()).toBeFalse();
    expect(root.textContent).toContain('already taken');

    type('free');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(form.validate()).toBeTrue();
    expect(root.textContent).not.toContain('already taken');
    expect(pending.calls.allArgs()).toEqual([[false], [true], [false], [true], [false]]);
  });
  it('renders a registered local field and lets it override a built-in type', () => {
    setup([{ name: 'name', type: 'text' }], { customFields: { text: RegistryTextField } });
    expect(root.querySelector('[data-test-registry-field]')).not.toBeNull();
    expect(root.querySelector('mat-form-field')).toBeNull();
    type('registered');
    expect(form.getValues()['name']).toBe('registered');
  });
  it('resolves a field from the application-level registry provider', () => {
    const hostFixture = TestBed.createComponent(RegistryProviderHost);
    hostFixture.detectChanges();
    expect((hostFixture.nativeElement as HTMLElement).querySelector('[data-test-registry-field]')).not.toBeNull();
  });
  it('synchronizes loading, disabled and readonly inputs for custom fields', async () => {
    const available: AsyncValidator = {
      errorMessage: 'Not available',
      checkFn: async () => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        return true;
      },
    };
    setup([{ name: 'name', type: 'text', asyncValidators: [available] }], {
      customFields: { text: RegistryTextField },
    });
    const custom = fixture.debugElement.query(By.directive(RegistryTextField)).componentInstance as RegistryTextField;
    expect(custom.loading).toBeTrue();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(custom.loading).toBeFalse();

    set('disabled', true);
    expect(custom.disabled).toBeTrue();
    set('disabled', false);
    set('readonly', true);
    expect(custom.readonly).toBeTrue();
  });
  it('provides synchronized aria attributes and error message associations', () => {
    setup([{ name: 'name', type: 'text', required: true, hint: 'Your display name' }], {
      customFields: { text: RegistryTextField },
    });
    const input = root.querySelector<HTMLInputElement>('[data-test-registry-field] input')!;
    expect(input.getAttribute('aria-label')).toBe('name');
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(input.getAttribute('aria-invalid')).toBe('false');
    expect(input.getAttribute('aria-describedby')).toContain('-hint');
    expect(root.querySelector('[id$="-hint"]')?.textContent).toContain('Your display name');

    form.validate();
    fixture.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const describedBy = input.getAttribute('aria-describedby') ?? '';
    expect(describedBy).toContain('-errors');
    const errorId = describedBy.split(' ').find((id) => id.endsWith('-errors'))!;
    expect(root.querySelector('#' + errorId)?.textContent).toContain('必填');
  });
  it('bridges a registered ControlValueAccessor with an outer formControlName', async () => {
    const hostFixture = TestBed.createComponent(CustomCvaHost);
    const host = hostFixture.componentInstance;
    hostFixture.detectChanges();
    await hostFixture.whenStable();
    hostFixture.detectChanges();
    const custom = hostFixture.debugElement.query(By.directive(RegistryCvaField)).componentInstance as RegistryCvaField;
    const button = (hostFixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-test-cva-field]')!;
    expect(custom.value).toBe('3');

    button.click();
    hostFixture.detectChanges();
    expect(host.form.controls.profile.value['count']).toBe('4');

    host.form.controls.profile.setValue({ count: '9' });
    hostFixture.detectChanges();
    expect(custom.value).toBe('9');

    host.form.controls.profile.disable();
    hostFixture.detectChanges();
    expect(custom.disabled).toBeTrue();
    expect(host.form.controls.profile.disabled).toBeTrue();
  });
  it('cancels stale custom-field async validation and syncs pending and errors', async () => {
    const resolvers = new Map<string, (valid: boolean) => void>();
    const validator: AsyncValidator = {
      errorMessage: 'Value is unavailable.',
      checkFn: (value) =>
        value
          ? new Promise<boolean>((resolve) => resolvers.set(String(value), resolve))
          : true,
    };
    const host = TestBed.createComponent(CustomCvaHost);
    host.componentInstance.fields[0].asyncValidators = [validator];
    host.componentInstance.form.controls.profile.setValue({ count: '' });
    host.detectChanges();
    await host.whenStable();
    host.detectChanges();
    const custom = host.debugElement.query(By.directive(RegistryCvaField)).componentInstance as RegistryCvaField;
    const button = (host.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-test-cva-field]')!;

    button.click();
    host.detectChanges();
    expect(custom.pending).toBeTrue();
    button.click();
    host.detectChanges();
    expect(custom.pending).toBeTrue();

    resolvers.get('1')!(false);
    await host.whenStable();
    host.detectChanges();
    expect(custom.pending).toBeTrue();
    expect(custom.asyncErrors).toEqual([]);

    resolvers.get('2')!(true);
    await host.whenStable();
    host.detectChanges();
    expect(custom.pending).toBeFalse();
    expect(custom.asyncErrors).toEqual([]);

    button.click();
    host.detectChanges();
    resolvers.get('3')!(false);
    await host.whenStable();
    host.detectChanges();
    expect(custom.pending).toBeFalse();
    expect(custom.asyncErrors).toContain('Value is unavailable.');
    expect(custom.errors).toContain('Value is unavailable.');
  });
  it('exposes a combined sync and async validation snapshot to custom fields', async () => {
    const resolvers = new Map<string, (valid: boolean) => void>();
    const host = TestBed.createComponent(CustomCvaHost);
    host.componentInstance.fields[0].validators = [
      { errorMessage: 'Value must not be one.', checkFn: (value) => value !== '1' },
    ];
    host.componentInstance.fields[0].asyncValidators = [
      {
        errorMessage: 'Value is unavailable.',
        checkFn: (value) => new Promise<boolean>((resolve) => resolvers.set(String(value), resolve)),
      },
    ];
    host.componentInstance.form.controls.profile.setValue({ count: '' });
    host.detectChanges();
    await host.whenStable();
    host.detectChanges();
    const custom = host.debugElement.query(By.directive(RegistryCvaField)).componentInstance as RegistryCvaField;
    const button = (host.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-test-cva-field]')!;

    button.click();
    host.detectChanges();
    expect(custom.validation.syncErrors).toContain('Value must not be one.');
    expect(custom.validation.asyncErrors).toEqual([]);
    expect(custom.validation.invalid).toBeTrue();
    expect(custom.validation.pending).toBeFalse();

    button.click();
    host.detectChanges();
    expect(custom.validation.syncErrors).toEqual([]);
    expect(custom.validation.pending).toBeTrue();
    expect(custom.validation.valid).toBeFalse();

    resolvers.get('2')!(false);
    await host.whenStable();
    host.detectChanges();
    expect(custom.validation.asyncErrors).toContain('Value is unavailable.');
    expect(custom.validation.errors).toContain('Value is unavailable.');
    expect(custom.validation.pending).toBeFalse();
    expect(custom.validation.invalid).toBeTrue();
  });
  it('groups custom-field errors and links the visible groups to the ARIA description', async () => {
    const available: AsyncValidator = {
      errorMessage: 'Value is unavailable.',
      checkFn: async (value) => {
        await Promise.resolve();
        return value !== 'taken';
      },
    };
    setup(
      [{ name: 'name', type: 'text', required: true, asyncValidators: [available] }],
      { customFields: { text: RegistryTextField } },
    );
    const custom = fixture.debugElement.query(By.directive(RegistryTextField)).componentInstance as RegistryTextField;
    const input = root.querySelector<HTMLInputElement>('[data-test-registry-field] input')!;

    form.validate();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(custom.validation.errorGroups.sync).toContain('此欄位為必填');
    expect(custom.validation.errorGroups.async).toEqual([]);
    expect(input.getAttribute('aria-describedby')).toContain('-sync-errors');
    expect(root.querySelector('.summary')?.textContent).toContain('name · 此欄位為必填');
    const syncSummary = root.querySelector<HTMLButtonElement>('.summary-item[data-error-source="sync"]')!;
    expect(syncSummary.getAttribute('aria-label')).toContain('前往 name');
    syncSummary.focus();
    syncSummary.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(document.activeElement).toBe(input);
    expect(syncSummary.getAttribute('aria-current')).toBe('true');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.activeElement).toBe(syncSummary);

    type('taken');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(custom.validation.errorGroups.sync).toEqual([]);
    expect(custom.validation.errorGroups.async).toContain('Value is unavailable.');
    expect(custom.validation.errorGroups.all).toContain('Value is unavailable.');
    expect(input.getAttribute('aria-describedby')).toContain('-async-errors');
    expect(root.querySelector('.summary')?.textContent).toContain('name · Value is unavailable.');
    expect(root.querySelector('[id$="-async-errors"]')?.textContent).toContain('Value is unavailable.');
    const asyncSummary = root.querySelector<HTMLButtonElement>('.summary-item[data-error-source="async"]')!;
    asyncSummary.focus();
    asyncSummary.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(document.activeElement).toBe(input);
    expect(asyncSummary.getAttribute('aria-current')).toBe('true');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.activeElement).toBe(asyncSummary);
  });
  it('focuses the FormArray item and field selected from the error summary', async () => {
    setup([], {
      arrays: [
        {
          name: 'attendees',
          minItems: 2,
          initialItems: [{ name: '' }, { name: '' }],
          itemFields: [{ name: 'name', required: true }],
        },
      ],
    });
    form.validate();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const itemSummary = Array.from(
      root.querySelectorAll<HTMLButtonElement>('.summary-item[data-error-source="array"]'),
    ).find((button) => button.textContent?.includes('attendees 2'))!;
    expect(itemSummary).toBeTruthy();
    itemSummary.click();
    expect(document.activeElement).toBe(root.querySelectorAll('.array-item input')[1]);
    expect(itemSummary.getAttribute('aria-label')).toContain('attendees 2');
    expect(itemSummary.getAttribute('aria-current')).toBe('true');
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    expect(document.activeElement).toBe(itemSummary);
    itemSummary.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(document.activeElement).toBe(root.querySelectorAll('.array-item input')[1]);
  });
  it('filters and collapses error summary groups without changing validation state', async () => {
    const available: AsyncValidator = {
      errorMessage: 'Value is unavailable.',
      checkFn: async (value) => {
        await Promise.resolve();
        return value !== 'taken';
      },
    };
    setup(
      [{ name: 'name', type: 'text', required: true, asyncValidators: [available] }],
      { customFields: { text: RegistryTextField } },
    );
    form.validate();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('.summary-item[data-error-source="sync"]')).not.toBeNull();

    form.setServerErrors({ name: ['Server rejected this value.'] });
    fixture.detectChanges();
    expect(form.validate()).toBeFalse();

    set('errorSummaryGroups', ['sync']);
    expect(root.querySelector('.summary-item[data-error-source="sync"]')).not.toBeNull();
    expect(root.querySelector('.summary-item[data-error-source="server"]')).toBeNull();

    set('errorSummaryGroups', ['sync', 'server']);
    expect(root.querySelector('.summary-item[data-error-source="sync"]')).not.toBeNull();
    expect(root.querySelector('.summary-item[data-error-source="server"]')).not.toBeNull();

    const serverFilter = Array.from(root.querySelectorAll<HTMLButtonElement>('.summary-group-filter'))
      .find((button) => button.getAttribute('aria-label')?.startsWith('Server 錯誤'))!;
    expect(serverFilter.getAttribute('aria-pressed')).toBe('true');
    serverFilter.click();
    fixture.detectChanges();
    expect(serverFilter.getAttribute('aria-pressed')).toBe('false');
    expect((form as any).visibleSummaryItems.some((item: any) => item.source === 'server'))
      .toBeFalse();

    set('errorSummaryGroups', ['server']);
    const toggle = root.querySelector<HTMLButtonElement>('.summary-toggle')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect((form as any).summaryIsExpanded()).toBeFalse();
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect((form as any).summaryIsExpanded()).toBeTrue();
    expect(form.validate()).toBeFalse();
  });
  it('emits custom field lifecycle events and focuses its registered error target', async () => {
    fixture = TestBed.createComponent(UltimateForm);
    form = fixture.componentInstance;
    root = fixture.nativeElement;
    for (const [key, value] of Object.entries({
      fields: [{ name: 'name', type: 'text', required: true }],
      customFields: { text: RegistryTextField },
      isButtonVisible: true,
      isDisplayNameVisible: true,
      validateOn: ValidateOn.Change,
    })) fixture.componentRef.setInput(key, value);
    const lifecycle = spyOn(form.fieldLifecycleChange, 'emit').and.callThrough();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(lifecycle.calls.allArgs().some(([event]) => event.phase === 'mount')).toBeTrue();

    const input = root.querySelector<HTMLInputElement>('[data-test-registry-field] input')!;
    input.focus();
    input.blur();
    fixture.detectChanges();
    expect(lifecycle.calls.allArgs().some(([event]) => event.phase === 'focus')).toBeTrue();
    expect(lifecycle.calls.allArgs().some(([event]) => event.phase === 'blur')).toBeTrue();

    expect(form.validate()).toBeFalse();
    form.focusFirstInvalid();
    expect(document.activeElement).toBe(input);

    set('fields', []);
    expect(lifecycle.calls.allArgs().some(([event]) => event.phase === 'destroy')).toBeTrue();
  });
  for (const width of [390, 768, 1440]) {
    it('T11 long hints and errors wrap at ' + width + 'px', () => {
      const long = '欄位有誤，請確認輸入內容。'.repeat(30);
      setup([{ name: 'a', hint: long, width: '1800px' }, 'b'], { flexDirection: 'row' });
      root.style.width = width + 'px';
      root.style.maxWidth = 'none';
      form.setServerErrors({ b: [long] });
      fixture.detectChanges();
      expect(root.textContent).toContain(long);
      expect(root.scrollWidth).toBeLessThanOrEqual(width);
      for (const el of root.querySelectorAll<HTMLElement>('mat-hint,mat-error')) {
        expect(el.getBoundingClientRect().height).toBeGreaterThan(20);
      }
    });
  }
});
