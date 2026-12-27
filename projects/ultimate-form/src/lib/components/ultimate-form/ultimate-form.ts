import {
  Component,
  ChangeDetectorRef,
  computed,
  forwardRef,
  input,
  signal,
  output,
  OnChanges,
  OnDestroy,
  ElementRef,
  inject,
  SimpleChanges,
  viewChildren,
  Type,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_ASYNC_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator as AngularFormValidator,
  AsyncValidator as AngularAsyncValidator,
} from '@angular/forms';
import { TextField } from '../text-field/text-field';
import { SelectField } from '../select-field/select-field';
import { CheckboxField } from '../checkbox-field/checkbox-field';
import { RadioField } from '../radio-field/radio-field';
import { DateField } from '../date-field/date-field';
import { TimeField } from '../time-field/time-field';
import { same, sameRecord } from '../../utils/values';
import { Field, isCross, normalize, validateField } from '../../models/field';
import { catchError, forkJoin, from, isObservable, of, pairwise, startWith, Subscription, take } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import {
  FieldConfig,
  LayoutBreakpointMode,
  FormValue,
  FormValues,
  InputValues,
  FieldErrors,
  FormArrayErrors,
  FormArrayItemErrors,
  Validator,
  AsyncValidator,
  MultiFieldValidator,
  ValidateOn,
  FormBreakpoint,
  FormSection,
  FormArrayConfig,
  FormArrayItemLifecycleEvent,
  UltimateFormDesignTokens,
  UltimateFormRenderMode,
  UltimateFieldRegistry,
  UltimateFieldLifecycleEvent,
  UltimateFormErrorSummaryItem,
  UltimateFormErrorSummarySource,
} from '../../models/types';
import { NgTemplateOutlet } from '@angular/common';
import { FormArrayField } from '../form-array-field/form-array-field';
import { ULTIMATE_FORM_FIELD_REGISTRY } from '../../field-registry';
import { FieldOutlet } from '../field-outlet/field-outlet';

class UltimateFormSyncValidator implements AngularFormValidator {
  private readonly form = inject(forwardRef(() => UltimateForm));

  validate(control: AbstractControl): ValidationErrors | null {
    return this.form.validate(control) as ValidationErrors | null;
  }

  registerOnValidatorChange(fn: () => void) {
    this.form.registerOnValidatorChange(fn);
  }
}

class UltimateFormAsyncValidator implements AngularAsyncValidator {
  private readonly form = inject(forwardRef(() => UltimateForm));

  validate(control: AbstractControl): Promise<ValidationErrors | null> {
    return this.form.validateAsync(control);
  }

  registerOnValidatorChange(fn: () => void) {
    this.form.registerOnValidatorChange(fn);
  }
}

@Component({
  selector: 'app-ultimate-form',
  imports: [
    NgTemplateOutlet,
    FieldOutlet,
    FormArrayField,
    MatButtonModule,
    TextField,
    SelectField,
    CheckboxField,
    RadioField,
    DateField,
    TimeField,
  ],
  templateUrl: './ultimate-form.html',
  styleUrl: './ultimate-form.css',
  providers: [
    UltimateFormSyncValidator,
    UltimateFormAsyncValidator,
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UltimateForm),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => UltimateFormSyncValidator),
      multi: true,
    },
    {
      provide: NG_ASYNC_VALIDATORS,
      useExisting: forwardRef(() => UltimateFormAsyncValidator),
      multi: true,
    },
  ],
})
export class UltimateForm implements OnChanges, OnDestroy, ControlValueAccessor {
  fields = input<(FieldConfig | string)[]>([]);
  sections = input<FormSection[]>([]);
  arrays = input<FormArrayConfig[]>([]);
  isButtonVisible = input.required<boolean>();
  isDisplayNameVisible = input.required<boolean>();
  validateOn = input.required<ValidateOn>();
  flexDirection = input<'row' | 'column'>('column');
  containerWidth = input('100%');
  gapBetweenFields = input('16px');
  renderMode = input<UltimateFormRenderMode>('styled');
  designTokens = input<UltimateFormDesignTokens>({});
  customFields = input<UltimateFieldRegistry>({});
  globalValidators = input<Validator[]>();
  globalAsyncValidators = input<AsyncValidator[]>();
  multiFieldValidators = input<MultiFieldValidator[]>();
  errorSummaryGroups = input<UltimateFormErrorSummarySource[]>(['sync', 'async', 'server', 'array']);
  errorSummaryCollapsible = input(true);
  errorSummaryExpanded = input(true);
  valueChange = output<FormValues>();
  submit = output<FormValues>();
  protected rows: Field[] = [];
  protected layoutSections: FormSection[] = [];
  protected arrayValues: Record<string, FormValues[]> = {};
  protected arrayValidity: Record<string, boolean> = {};
  protected arrayPending: Record<string, boolean> = {};
  protected arrayErrors: FormArrayErrors = {};
  protected attempted = false;
  protected valid = true;
  submitLabel = input('Submit');
  readonly = input(false);
  disabled = input(false);
  submitting = input(false);
  initialValues = input<InputValues>({});
  validityChange = output<boolean>();
  dirtyChange = output<boolean>();
  arrayLifecycleChange = output<{ name: string; event: FormArrayItemLifecycleEvent }>();
  fieldLifecycleChange = output<UltimateFieldLifecycleEvent>();
  private arrayFieldRefs = viewChildren(FormArrayField);
  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly changeDetector = inject(ChangeDetectorRef);
  private baseline: InputValues = {};
  private lastInitial?: InputValues;
  private dirty = false;
  private lastValid?: boolean;
  private server: FieldErrors = {};
  protected summary: string[] = [];
  protected summaryItems = signal<UltimateFormErrorSummaryItem[]>([]);
  protected activeSummaryId = signal<string | undefined>(undefined);
  protected summaryCollapsed = signal(false);
  protected summaryGroupEnabled = signal<Record<UltimateFormErrorSummarySource, boolean>>({
    sync: true,
    async: true,
    server: true,
    array: true,
  });
  private pendingSummaryItems: UltimateFormErrorSummaryItem[] = [];
  private summaryUpdateScheduled = false;
  private writing = false;
  private cross: MultiFieldValidator[] = [];
  private cvaDisabled = false;
  private cvaValue?: InputValues;
  private cvaOnChange: (value: FormValues) => void = () => {};
  private cvaOnTouched: () => void = () => {};
  private validatorChanges = new Set<() => void>();
  private asyncErrors: Record<string, string[]> = {};
  private asyncPending = new Set<string>();
  private asyncSnapshots = new Map<string, string>();
  private asyncSubscriptions = new Map<string, Subscription>();
  private asyncRulesVersion = 0;
  private lastValidationSignature?: string;
  private lastPending = false;
  private asyncValidationWaiters = new Set<(errors: ValidationErrors | null) => void>();
  private visibility = new Map<string, boolean>();
  private readonly globalFieldRegistries = inject(ULTIMATE_FORM_FIELD_REGISTRY);

  protected resolveFieldComponent(field: Field): Type<unknown> | null {
    return this.customFields()[field.type] ??
      [...this.globalFieldRegistries].reverse().find((registry) => registry[field.type])?.[field.type] ??
      null;
  }

  private hasRegisteredField(type: string) {
    return !!this.customFields()[type] || this.globalFieldRegistries.some((registry) => !!registry[type]);
  }

  protected get blocked() {
    return this.cvaDisabled || this.readonly() || this.disabled() || this.submitting();
  }
  writeValue(value: InputValues | null): void {
    if (value) {
      this.cvaValue = structuredClone(value);
      this.setValues(value);
      for (const array of this.arrays()) {
        const next = value[array.name];
        if (Array.isArray(next) && next.every((item) => item && typeof item === 'object'))
          this.arrayValues[array.name] = structuredClone(next as FormValues[]);
      }
    }
  }
  registerOnChange(fn: (value: FormValues) => void): void {
    this.cvaOnChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.cvaOnTouched = fn;
  }
  private validationErrors(includePending = true): ValidationErrors | null {
    if (this.valid) return null;
    if (!includePending && this.isPending() && !this.hasCompletedErrors()) return null;
    return {
      ultimateForm: {
        fields: Object.fromEntries(
          this.rows
            .map((field) => [
              field,
              field.errors.length || !field.editable
                ? [...field.errors, ...(this.asyncErrors[field.name] ?? [])]
                : [...validateField(field, this.globalValidators() ?? []), ...(this.asyncErrors[field.name] ?? [])],
            ] as const)
            .filter(([, errors]) => errors.length)
            .map(([field, errors]) => [field.name, errors]),
        ),
        arrays: this.arrays()
          .filter((array) => !this.arrayValidity[array.name])
          .map((array) => array.name),
        arrayErrors: this.arrayErrors,
        summary: this.summary,
        ...(includePending && this.isPending() ? { pending: true } : {}),
      },
    };
  }
  registerOnValidatorChange(fn: () => void): void {
    this.validatorChanges.add(fn);
  }

  validateAsync(control: AbstractControl): Promise<ValidationErrors | null> {
    this.refresh();
    if (!this.isPending()) return Promise.resolve(this.asyncValidationErrors());
    return new Promise((resolve) => this.asyncValidationWaiters.add(resolve));
  }
  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled = isDisabled;
    for (const f of this.rows) {
      if (isDisabled) f.control.disable({ emitEvent: false });
      else if (!f.config.disabled && f.visible) f.control.enable({ emitEvent: false });
    }
    this.refresh();
  }
  ngOnDestroy() {
    this.rows.forEach((f) => f.subscription.unsubscribe());
    this.asyncSubscriptions.forEach((subscription) => subscription.unsubscribe());
  }
  protected blur(f: Field) {
    this.cvaOnTouched();
    this.fieldLifecycleChange.emit({ phase: 'blur', field: f, value: f.control.value });
    if (f.editable) {
      f.control.markAsTouched();
      this.refresh();
    }
  }
  protected touch() {
    this.cvaOnTouched();
  }
  protected send(e: Event) {
    e.preventDefault();
    e.stopPropagation();
    if (this.isButtonVisible()) this.submitForm();
  }
  ngOnChanges(changes: SimpleChanges) {
    const initial = this.initialValues();
    const load =
      !!changes['initialValues'] &&
      !this.dirty &&
      (!this.lastInitial || !sameRecord(initial, this.lastInitial));
    if (changes['initialValues']) this.lastInitial = structuredClone(initial);
    if (load) this.baseline = structuredClone(initial);
    if (changes['fields'] || changes['sections']) this.reconcile(load);
    if (changes['arrays'] || load) this.reconcileArrays();
    this.collectRules();
    if (load) this.reset();
    else this.refresh();
  }
  private reconcileArrays() {
    const names = new Set(this.arrays().map((array) => array.name));
    for (const array of this.arrays()) {
      if (!Object.hasOwn(this.arrayValues, array.name)) this.arrayValues[array.name] = this.arrayInitial(array);
      if (!Object.hasOwn(this.arrayValidity, array.name)) this.arrayValidity[array.name] = true;
      if (!Object.hasOwn(this.arrayPending, array.name)) this.arrayPending[array.name] = false;
    }
    for (const name of Object.keys(this.arrayValues)) if (!names.has(name)) delete this.arrayValues[name];
    for (const name of Object.keys(this.arrayValidity)) if (!names.has(name)) delete this.arrayValidity[name];
    for (const name of Object.keys(this.arrayPending)) if (!names.has(name)) delete this.arrayPending[name];
    for (const name of Object.keys(this.arrayErrors)) if (!names.has(name)) delete this.arrayErrors[name];
  }
  private arrayInitial(array: FormArrayConfig) {
    const value = this.initialValues()[array.name] ?? this.cvaValue?.[array.name];
    return Array.isArray(value) && value.every((item) => item && typeof item === 'object')
      ? value.map((item) =>
          Object.fromEntries(Object.entries(item).map(([key, next]) => [key, next ?? ''])) as FormValues,
        )
      : (array.initialItems ?? []).map((item) =>
          Object.fromEntries(Object.entries(item).map(([key, next]) => [key, next ?? ''])) as FormValues,
        );
  }
  protected arrayValue(array: FormArrayConfig) {
    return this.arrayValues[array.name] ?? this.arrayInitial(array);
  }
  protected arrayChanged(name: string, value: FormValues[]) {
    this.arrayValues[name] = structuredClone(value);
    this.setDirty(true);
    this.refresh();
    let values = this.getValues();
    this.valueChange.emit(values);
    this.cvaOnChange(values);
  }
  protected arrayValidityChanged(name: string, valid: boolean) {
    this.arrayValidity[name] = valid;
    this.refresh();
  }
  protected arrayPendingChanged(name: string, pending: boolean) {
    this.arrayPending[name] = pending;
    this.refresh();
  }
  protected arrayErrorsChanged(name: string, errors: FormArrayItemErrors[]) {
    if (errors.length) this.arrayErrors[name] = structuredClone(errors);
    else delete this.arrayErrors[name];
    this.refresh();
  }
  protected arrayLifecycleChanged(name: string, event: FormArrayItemLifecycleEvent) {
    this.setDirty(true);
    this.arrayLifecycleChange.emit({ name, event });
  }
  protected arrayFieldLifecycleChanged(event: UltimateFieldLifecycleEvent) {
    this.fieldLifecycleChange.emit(event);
  }
  private reconcile(load: boolean) {
    const old = new Map(this.rows.map((f) => [f.name, f]));
    const names = new Set<string>();
    const sections = this.sections();
    const source = sections.length ? sections.flatMap((section) => section.fields) : this.fields();
    this.layoutSections = sections;
    this.rows = source.map((field) => {
      const config = typeof field === 'string' ? { name: field } : field;
      const name = config.name;
      if (
        !name?.trim() ||
        names.has(name) ||
        ['__proto__', 'constructor', 'prototype'].includes(name)
      )
        throw Error('Invalid or duplicate field name: ' + name);
      names.add(name);
      const type = config.type === 'dropdown' ? 'select' : (config.type ?? 'text');
      if (
        ![
          'text',
          'password',
          'number',
          'select',
          'radio',
          'checkbox',
          'textarea',
          'date',
          'time',
        ].includes(type) && !this.hasRegisteredField(type)
      )
        throw Error(name + ': unsupported type ' + type);
      const options = (config.options ?? []).map((o) =>
        typeof o === 'string' ? { label: o, value: o } : o,
      );
      const codes = new Set<string>();
      for (const o of options) {
        if (codes.has(o.value)) throw Error(name + ': duplicate option ' + o.value);
        codes.add(o.value);
      }
      const previous = old.get(name);
      const c = { ...config, type };
      if (previous && previous.type === type) {
        old.delete(name);
        previous.config = c;
        previous.options = options;
        if (type === 'checkbox') this.write(previous, previous.control.value);
        return previous;
      }
      const f = new Field(c, options);
      f.focusHandler = () => this.focus(f);
      f.control.setValue(normalize(f, this.baseline[name]));
      f.subscription = f.control.valueChanges
        .pipe(startWith(f.control.value), pairwise())
        .subscribe(([before, after]) => {
          if (this.writing) return;
          if (f.type === 'time') {
            const bad =
              this.host.querySelector<HTMLInputElement>('#' + f.id + ' input')?.validity.badInput ??
              false;
            if (f.badTime !== bad) {
              f.badTime = bad;
              this.setDirty(true);
              this.refresh();
            }
          }
          if (same(before, after)) return;
          this.fieldLifecycleChange.emit({ phase: 'valueChange', field: f, value: after });
          delete this.server[name];
          this.setDirty(true);
          this.refresh();
          const values = this.getValues();
          this.valueChange.emit(values);
          this.cvaOnChange(values);
        });
      return f;
    });
    for (const [name, f] of old) {
      f.subscription.unsubscribe();
      this.cancelAsync(name);
      delete this.server[name];
      if (!load && !names.has(name)) delete this.baseline[name];
    }
  }

  protected sectionFields(section: FormSection) {
    const names = new Set(
      section.fields.map((field) => (typeof field === 'string' ? field : field.name)),
    );
    return this.rows.filter((field) => names.has(field.name));
  }

  protected fieldFocusIn(f: Field) {
    this.fieldLifecycleChange.emit({ phase: 'focus', field: f, value: f.control.value });
  }

  protected customFieldLifecycle(event: UltimateFieldLifecycleEvent) {
    this.fieldLifecycleChange.emit(event);
  }

  protected fieldSpan(field: Field, breakpoint: FormBreakpoint) {
    return this.responsiveNumber(field.config.layout?.colSpan, breakpoint, 12, 1, 12);
  }

  protected fieldRowSpan(field: Field, breakpoint: FormBreakpoint) {
    return this.responsiveNumber(field.config.layout?.rowSpan, breakpoint, 1, 1, 100);
  }

  protected fieldOrder(field: Field, breakpoint: FormBreakpoint) {
    return this.responsiveNumber(field.config.layout?.order, breakpoint, 0, 0, 1000);
  }

  protected sectionColumns(section: FormSection, breakpoint: FormBreakpoint) {
    return this.responsiveNumber(section.layout?.columns, breakpoint, 12, 1, 12);
  }

  protected sectionGap(section: FormSection) {
    return section.layout?.gap ?? this.gapBetweenFields();
  }

  protected sectionLayoutMode(section: FormSection): LayoutBreakpointMode {
    return section.layout?.containerQuery || section.layout?.breakpoint === 'container'
      ? 'container'
      : 'viewport';
  }

  private responsiveNumber(
    value: number | Partial<Record<FormBreakpoint, number>> | undefined,
    breakpoint: FormBreakpoint,
    fallback: number,
    min: number,
    max: number,
  ) {
    const resolved = typeof value === 'number' ? value : value?.[breakpoint];
    return Math.max(min, Math.min(max, resolved ?? fallback));
  }
  private collectRules() {
    this.asyncRulesVersion++;
    const rules = [
      ...(this.multiFieldValidators() ?? []),
      ...(this.globalValidators() ?? []),
      ...this.rows.flatMap((f) => f.config.validators ?? []),
    ];
    this.cross = [...new Set(rules.filter(isCross))];
    for (const r of this.cross) {
      if (!r.fieldsInvolved.length) throw Error('Missing fieldsInvolved: ' + r.errorMessage);
      for (const key of r.fieldsInvolved)
        if (!this.rows.some((f) => f.name === key)) throw Error('Unknown field: ' + key);
    }
  }

  private setDirty(value: boolean) {
    if (this.dirty !== value) {
      this.dirty = value;
      this.dirtyChange.emit(value);
    }
  }
  private snapshot(rows: Field[]): FormValues {
    return Object.fromEntries(rows.map((f) => [f.name, structuredClone(f.control.value)]));
  }
  getValues() {
    return { ...this.snapshot(this.rows), ...structuredClone(this.arrayValues) };
  }
  getSubmitValues() {
    return { ...this.snapshot(this.rows.filter((f) => f.active)), ...structuredClone(this.arrayValues) };
  }
  private write(f: Field, value: FormValue | null | undefined) {
    const next = normalize(f, value);
    if (f.badTime) {
      f.badTime = false;
      const input = this.host.querySelector<HTMLInputElement>('#' + f.id + ' input');
      if (input) input.value = '';
    }
    if (same(next, f.control.value)) return false;
    this.writing = true;
    try {
      f.control.setValue(next);
    } finally {
      this.writing = false;
    }
    delete this.server[f.name];
    return true;
  }
  private apply(values: InputValues, partial: boolean, emit = false) {
    let changed = false;
    for (const f of this.rows) {
      if (!partial || Object.hasOwn(values, f.name))
        changed = this.write(f, values[f.name]) || changed;
    }
    this.refresh();
    if (changed && emit) {
      const values = this.getValues();
      this.valueChange.emit(values);
      this.cvaOnChange(values);
    }
  }
  setValues(values: InputValues, options?: { emitEvent?: boolean }) {
    this.apply(values, false, options?.emitEvent);
  }
  patchValues(values: InputValues, options?: { emitEvent?: boolean }) {
    this.apply(values, true, options?.emitEvent);
  }
  reset(values?: InputValues) {
    if (values) this.baseline = structuredClone(values);
    this.server = {};
    this.attempted = false;
    for (const f of this.rows) {
      f.control.markAsUntouched();
      f.control.markAsPristine();
    }
    this.apply(this.baseline, false);
    this.setDirty(false);
  }
  setServerErrors(errors: FieldErrors) {
    this.server = structuredClone(errors);
    this.refresh();
  }
  touchAll() {
    for (const f of this.rows) if (f.editable) f.control.markAsTouched();
    this.refresh();
  }
  validate(): boolean;
  validate(control: AbstractControl): ValidationErrors | null;
  validate(control?: AbstractControl): boolean | ValidationErrors | null {
    if (control) return this.validationErrors(false);
    this.attempted = true;
    this.touchAll();
    return this.valid;
  }
  submitForm() {
    if (this.blocked) return false;
    if (!this.validate()) {
      this.focusFirstInvalid();
      return false;
    }
    this.submit.emit(this.getSubmitValues());
    return true;
  }
  private focus(f: Field) {
    const root = this.host.querySelector('#' + f.id);
    const target = root?.querySelector<HTMLElement>(
      'input:enabled,textarea:enabled,button:enabled,mat-select,[data-uf-focus-target],[tabindex="0"]',
    );
    target?.focus();
    return !!target;
  }
  protected focusSummaryItem(item: UltimateFormErrorSummaryItem) {
    this.activeSummaryId.set(item.id);
    const summaryButtonId = this.summaryButtonId(item.id);
    this.host.ownerDocument
      .querySelector<HTMLElement>('[aria-current="true"][id^="uf-summary-"]')
      ?.removeAttribute('aria-current');
    this.host.ownerDocument.getElementById(summaryButtonId)?.setAttribute('aria-current', 'true');
    if (item.fieldName && !item.arrayName) {
      const field = this.rows.find((candidate) => candidate.name === item.fieldName);
      if (!field || !this.focus(field)) return false;
      this.host.querySelector<HTMLElement>('#' + field.id)?.setAttribute('data-uf-summary-return', summaryButtonId);
      return true;
    }
    if (item.arrayName) {
      const array = this.arrayField(item.arrayName);
      if (!array) return false;
      const focused = array.focusItemField(item.itemIndex ?? 0, item.fieldName);
      if (focused) {
        const target = this.host.querySelector<HTMLElement>(
          '#' + array.config().name + '-item-' + (item.itemIndex ?? 0),
        );
        target?.scrollIntoView?.({ block: 'nearest' });
        (this.host.ownerDocument.activeElement as HTMLElement | null)
          ?.closest('.array-field')
          ?.setAttribute('data-uf-summary-return', summaryButtonId);
      }
      return focused;
    }
    return false;
  }
  protected summaryKeydown(event: KeyboardEvent, item: UltimateFormErrorSummaryItem) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.focusSummaryItem(item);
  }
  protected summaryButtonId(itemId: string) {
    return 'uf-summary-' + itemId;
  }
  protected get visibleSummaryItems() {
    const groups = new Set(this.errorSummaryGroups());
    return this.summaryItems().filter(
      (item) => groups.has(item.source) && this.summaryGroupEnabled()[item.source],
    );
  }
  protected isSummaryItemVisible(item: UltimateFormErrorSummaryItem) {
    return this.errorSummaryGroups().includes(item.source) && this.summaryGroupEnabled()[item.source];
  }
  protected summaryGroupLabel(source: UltimateFormErrorSummarySource) {
    return source === 'sync' ? '同步錯誤' :
      source === 'async' ? '非同步錯誤' :
        source === 'server' ? 'Server 錯誤' : '陣列錯誤';
  }
  protected summaryGroupCount(source: UltimateFormErrorSummarySource) {
    return this.summaryItems().filter((item) => item.source === source).length;
  }
  protected isSummaryGroupEnabled(source: UltimateFormErrorSummarySource) {
    return this.summaryGroupEnabled()[source];
  }
  protected toggleSummaryGroup(source: UltimateFormErrorSummarySource) {
    this.summaryGroupEnabled.update((groups) => ({
      ...groups,
      [source]: !groups[source],
    }));
  }
  protected summaryIsExpanded = computed(
    () => this.errorSummaryExpanded() && !this.summaryCollapsed(),
  );
  protected toggleSummaryExpanded() {
    if (this.errorSummaryCollapsible()) this.summaryCollapsed.update((collapsed) => !collapsed);
  }
  protected restoreSummaryFocus(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    const returnId = (event.currentTarget as HTMLElement).getAttribute('data-uf-summary-return');
    if (!returnId) return;
    event.preventDefault();
    this.host.ownerDocument.getElementById(returnId)?.focus();
  }
  focusFirstInvalid() {
    for (const f of this.rows) if (f.editable && f.errors.length && this.focus(f)) return;
    for (const array of this.arrayFieldRefs()) if (array.focusFirstInvalid()) return;
    this.host.querySelector<HTMLElement>('.summary')?.focus();
  }

  public addArrayItem(name: string, values: InputValues = {}) {
    return this.arrayField(name)?.addItem(values) ?? null;
  }

  public removeArrayItem(name: string, index: number) {
    return this.arrayField(name)?.removeItem(index) ?? false;
  }

  public copyArrayItem(name: string, index: number) {
    return this.arrayField(name)?.copyItem(index) ?? null;
  }

  public moveArrayItem(name: string, fromIndex: number, toIndex: number) {
    return this.arrayField(name)?.moveItem(fromIndex, toIndex) ?? false;
  }

  public focusArrayError(name: string) {
    return this.arrayField(name)?.focusFirstInvalid() ?? false;
  }

  private arrayField(name: string) {
    return this.arrayFieldRefs().find((field) => field.config().name === name);
  }
  private refresh() {
    let values = this.getValues();
    const byName = new Map(this.rows.map((f) => [f.name, f]));
    const active = this.host.ownerDocument.activeElement;
    const local = new Map<Field, string[]>();
    this.summary = [];
    this.pendingSummaryItems = [];
    for (const f of this.rows) {
      const c = f.config;
      const visible = c.visibleWhen?.(values) ?? true;
      const wasVisible = this.visibility.get(f.name);
      f.visible = visible;
      const emptyValue = normalize(f, undefined);
      if (!visible && c.preserveValue === false && (wasVisible !== false || !same(f.control.value, emptyValue))) {
        this.cancelAsync(f.name);
        delete this.server[f.name];
        f.control.setValue(emptyValue, { emitEvent: false });
      }
      this.visibility.set(f.name, visible);
      f.locked = this.readonly() || !!c.readonly;
      const disabled =
        this.cvaDisabled ||
        this.disabled() ||
        !!c.disabled ||
        !!c.disabledWhen?.(values) ||
        !f.visible;
      if (disabled !== f.control.disabled) {
        if (disabled) f.control.disable({ emitEvent: false });
        else f.control.enable({ emitEvent: false });
      }
      f.missing = f.choice
        ? f.selection.filter((code) => code && !f.options.some((o) => o.value === code))
        : [];
    }
    values = this.getValues();
    for (const f of this.rows) {
      const c = f.config;
      const disabled =
        this.cvaDisabled ||
        this.disabled() ||
        !!c.disabled ||
        !!c.disabledWhen?.(values) ||
        !f.visible;
      if (disabled !== f.control.disabled) {
        if (disabled) f.control.disable({ emitEvent: false });
        else f.control.enable({ emitEvent: false });
      }
      f.required = !!c.required || !!c.requiredWhen?.(values);
      const errors: string[] = [];
      local.set(f, errors);
      if (!f.editable) continue;
      errors.push(...validateField(f, this.globalValidators() ?? []));
    }
    for (const rule of this.cross) {
      const involved = rule.fieldsInvolved.map((key) => byName.get(key)!);
      if (involved.every((f) => f.active) && !rule.checkFn(values)) {
        for (const f of involved) local.get(f)!.push(rule.errorMessage);
      }
    }
    for (const [name, messages] of Object.entries(this.server)) {
      if (!byName.get(name)?.editable) {
        messages.forEach((message, index) => {
          this.addSummaryItem({
            id: 'summary-server-' + name + '-' + index,
            label: name || '表單',
            message,
            source: 'server',
            fieldName: name || undefined,
          });
        });
      }
    }
    this.valid =
      !this.summary.length &&
      Object.values(this.arrayValidity).every(Boolean) &&
      Object.values(this.arrayPending).every((pending) => !pending);
    for (const f of this.rows) {
      const errors = local.get(f)!;
      const server = f.editable && Object.hasOwn(this.server, f.name) ? this.server[f.name] : [];
      const asyncRules = this.asyncRules(f);
      if (f.editable && !errors.length && !server.length && asyncRules.length) {
        this.startAsyncValidation(f, asyncRules);
      } else {
        this.cancelAsync(f.name);
      }
      const asyncErrors = this.asyncErrors[f.name] ?? [];
      f.syncErrors = [...errors];
      f.asyncErrors = [...asyncErrors];
      f.serverErrors = [...server];
      f.pending = this.asyncPending.has(f.name);
      const show =
        this.attempted ||
        (this.validateOn() === ValidateOn.Change && (f.control.dirty || f.control.touched));
      f.errors = [...new Set([...(show ? errors : []), ...server, ...(show ? asyncErrors : [])])];
      if (errors.length || server.length || asyncErrors.length || this.asyncPending.has(f.name))
        this.valid = false;
    }
    for (const f of this.rows) {
      if (f.visible && f.errors.length) {
        f.errors.forEach((message, index) => {
          const source: UltimateFormErrorSummarySource =
            f.errorGroups.async.includes(message) ? 'async' :
              f.errorGroups.server.includes(message) ? 'server' : 'sync';
          this.addSummaryItem({
            id: 'summary-field-' + f.name + '-' + source + '-' + index,
            label: f.label,
            message,
            source,
            fieldName: f.name,
          });
        });
      }
    }
    for (const [arrayName, items] of Object.entries(this.arrayErrors)) {
      items.forEach((itemError, index) => {
        Object.entries(itemError.fields).forEach(([fieldName, messages]) => {
          messages.forEach((message, messageIndex) => this.addSummaryItem({
            id: 'summary-array-' + arrayName + '-' + index + '-' + fieldName + '-' + messageIndex,
            label: arrayName + ' ' + (itemError.index + 1) + ' · ' + fieldName,
            message,
            source: 'array',
            arrayName,
            fieldName,
            itemIndex: itemError.index < 0 ? 0 : itemError.index,
          }));
        });
        if (itemError.index >= 0) {
          itemError.messages?.forEach((message, messageIndex) => this.addSummaryItem({
            id: 'summary-array-' + arrayName + '-' + index + '-array-' + messageIndex,
            label: arrayName + ' ' + (itemError.index + 1),
            message,
            source: 'array',
            arrayName,
            itemIndex: itemError.index,
          }));
        }
      });
    }
    this.summary = [...new Set(this.summary)];
    this.scheduleSummaryItems(this.pendingSummaryItems);
    const pending = this.isPending();
    if (this.valid !== this.lastValid) {
      this.lastValid = this.valid;
      this.validityChange.emit(this.valid);
    }
    if (pending !== this.lastPending) {
      this.lastPending = pending;
      this.pendingChange.emit(pending);
    }
    const validationSignature = JSON.stringify({
      valid: this.valid,
      pending,
      errors: this.rows.map((f) => [f.name, this.asyncErrors[f.name] ?? [], f.errors]),
      arrayErrors: this.arrayErrors,
      summary: this.summary,
    });
    if (validationSignature !== this.lastValidationSignature) {
      this.lastValidationSignature = validationSignature;
      for (const validatorChange of this.validatorChanges) validatorChange();
    }
    if (!pending && this.asyncValidationWaiters.size) {
      const errors = this.asyncValidationErrors();
      for (const resolve of this.asyncValidationWaiters) resolve(errors);
      this.asyncValidationWaiters.clear();
    }
    const fieldShell = active?.closest<HTMLElement>('.field-shell');
    if (
      fieldShell &&
      this.host.contains(fieldShell) &&
      !this.rows.some((f) => f.visible && fieldShell.id === f.id)
    ) {
      queueMicrotask(() => {
        if (!this.rows.some((f) => f.editable && this.focus(f)))
          this.host.querySelector<HTMLElement>('form')?.focus();
      });
    }
    // Reactive Forms observables and async validators can update this model
    // outside a template event. Notify Angular explicitly for zoneless apps.
    this.changeDetector.markForCheck();
  }
  private addSummaryItem(item: UltimateFormErrorSummaryItem) {
    this.pendingSummaryItems.push(item);
    this.summary.push(item.label + ' · ' + item.message);
  }
  private scheduleSummaryItems(items: UltimateFormErrorSummaryItem[]) {
    this.pendingSummaryItems = [...items];
    if (!Object.keys(this.arrayErrors).length) {
      this.summaryItems.set([...this.pendingSummaryItems]);
      return;
    }
    if (this.summaryUpdateScheduled) return;
    this.summaryUpdateScheduled = true;
    queueMicrotask(() => {
      this.summaryItems.set([...this.pendingSummaryItems]);
      this.summaryUpdateScheduled = false;
    });
  }

  pendingChange = output<boolean>();

  private asyncRules(field: Field): AsyncValidator[] {
    return [...(this.globalAsyncValidators() ?? []), ...(field.config.asyncValidators ?? [])];
  }

  private isPending() {
    return this.asyncPending.size > 0 || Object.values(this.arrayPending).some(Boolean);
  }

  private hasCompletedErrors() {
    return (
      this.summary.length > 0 ||
      Object.values(this.asyncErrors).some((errors) => errors.length > 0) ||
      this.rows.some((field) => field.errors.length > 0) ||
      Object.entries(this.arrayValidity).some(([name, valid]) => !valid && !this.arrayPending[name])
    );
  }

  private asyncValidationErrors(): ValidationErrors | null {
    const fields = Object.fromEntries(
      Object.entries(this.asyncErrors).filter(([, errors]) => errors.length),
    );
    const arrays = Object.entries(this.arrayValidity)
      .filter(([name, valid]) => !valid && !this.arrayPending[name])
      .map(([name]) => name);
    return Object.keys(fields).length || arrays.length || Object.keys(this.arrayErrors).length
      ? { ultimateForm: { fields, arrays, arrayErrors: this.arrayErrors, summary: [] } }
      : null;
  }

  private cancelAsync(name: string) {
    this.asyncSubscriptions.get(name)?.unsubscribe();
    this.asyncSubscriptions.delete(name);
    this.asyncSnapshots.delete(name);
    this.asyncPending.delete(name);
    delete this.asyncErrors[name];
  }

  private startAsyncValidation(field: Field, rules: AsyncValidator[]) {
    const snapshot = `${this.asyncRulesVersion}:${JSON.stringify(field.control.value)}`;
    if (this.asyncSnapshots.get(field.name) === snapshot) return;
    this.asyncSubscriptions.get(field.name)?.unsubscribe();
    this.asyncSnapshots.set(field.name, snapshot);
    this.asyncPending.add(field.name);
    delete this.asyncErrors[field.name];
    const values = this.getValues();
    const checks = rules.map((rule) => {
      try {
        const result = rule.checkFn(field.control.value, values);
        const observable = isObservable(result)
          ? result
          : result instanceof Promise
            ? from(result)
            : of(result);
        return observable.pipe(
          take(1),
          catchError(() => of(false)),
        );
      } catch {
        return of(false);
      }
    });
    const subscription = forkJoin(checks).subscribe((passed) => {
      if (this.asyncSnapshots.get(field.name) !== snapshot) return;
      this.asyncPending.delete(field.name);
      this.asyncSubscriptions.delete(field.name);
      const failed = rules
        .filter((_rule, index) => !passed[index])
        .map((rule) => rule.errorMessage);
      if (failed.length) this.asyncErrors[field.name] = failed;
      else delete this.asyncErrors[field.name];
      this.refresh();
    });
    this.asyncSubscriptions.set(field.name, subscription);
  }
}
