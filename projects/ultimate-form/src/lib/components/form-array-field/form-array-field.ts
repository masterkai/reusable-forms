import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  input,
  output,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  Type,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { FormArray, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { Field, normalize, validateField } from '../../models/field';
import {
  AsyncValidator,
  ArrayAsyncValidator,
  FieldConfig,
  FieldErrors,
  FormArrayConfig,
  FormArrayItemErrors,
  FormArrayItemLifecycleEvent,
  FormValues,
  InputValues,
  UltimateFormRenderMode,
  UltimateFieldRegistry,
  UltimateFieldLifecycleEvent,
} from '../../models/types';
import { ULTIMATE_FORM_FIELD_REGISTRY } from '../../field-registry';
import { FieldOutlet } from '../field-outlet/field-outlet';
import { TextField } from '../text-field/text-field';
import { SelectField } from '../select-field/select-field';
import { CheckboxField } from '../checkbox-field/checkbox-field';
import { RadioField } from '../radio-field/radio-field';
import { DateField } from '../date-field/date-field';
import { TimeField } from '../time-field/time-field';
import { catchError, forkJoin, from, isObservable, of, Subscription, take } from 'rxjs';

interface ArrayItem {
  id: string;
  group: FormGroup;
  fields: Field[];
  subscriptions: Subscription[];
}

let nextArrayItemId = 0;

@Component({
  selector: 'uf-form-array-field',
  imports: [
    ReactiveFormsModule,
    FieldOutlet,
    MatButtonModule,
    TextField,
    SelectField,
    CheckboxField,
    RadioField,
    DateField,
    TimeField,
  ],
  templateUrl: './form-array-field.html',
  styleUrl: './form-array-field.css',
})
export class FormArrayField implements OnChanges, OnDestroy {
  config = input.required<FormArrayConfig>();
  initialItems = input<InputValues[]>([]);
  disabled = input(false);
  readonly = input(false);
  renderMode = input<UltimateFormRenderMode>('styled');
  customFields = input<UltimateFieldRegistry>({});
  valueChange = output<FormValues[]>();
  validityChange = output<boolean>();
  pendingChange = output<boolean>();
  errorsChange = output<FormArrayItemErrors[]>();
  lifecycleChange = output<FormArrayItemLifecycleEvent>();
  fieldLifecycleChange = output<UltimateFieldLifecycleEvent>();

  readonly formArray = new FormArray<FormGroup>([]);
  protected items: ArrayItem[] = [];
  protected valid = true;
  private initialized = false;
  private writing = false;
  private asyncErrors = new Map<Field, string[]>();
  private asyncPending = new Set<Field>();
  private asyncSnapshots = new Map<Field, string>();
  private asyncSubscriptions = new Map<Field, Subscription>();
  private pending = false;
  private lastErrorsSignature?: string;
  protected arrayErrors: string[] = [];
  private arrayAsyncPending = false;
  private arrayAsyncSnapshot?: string;
  private arrayAsyncSubscription?: Subscription;
  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly globalFieldRegistries = inject(ULTIMATE_FORM_FIELD_REGISTRY);

  protected resolveFieldComponent(field: Field): Type<unknown> | null {
    return this.customFields()[field.type] ??
      [...this.globalFieldRegistries].reverse().find((registry) => registry[field.type])?.[field.type] ??
      null;
  }

  protected fieldFocusIn(field: Field) {
    this.fieldLifecycleChange.emit({ phase: 'focus', field, value: field.control.value });
  }

  protected fieldBlur(field: Field) {
    this.fieldLifecycleChange.emit({ phase: 'blur', field, value: field.control.value });
  }

  protected customFieldLifecycle(event: UltimateFieldLifecycleEvent, itemIndex: number) {
    this.fieldLifecycleChange.emit({
      ...event,
      arrayName: this.config().name,
      itemIndex,
    });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['config'] || changes['initialItems']) {
      const next = this.initialItems();
      if (changes['config'] || !this.initialized || !this.sameItems(next, this.values())) {
        this.rebuild(next);
      }
    }
    if (changes['disabled'] || changes['readonly']) {
      this.syncDisabled();
      this.refresh();
    }
  }

  ngOnDestroy() {
    this.destroyItems();
    this.cancelAllAsync();
    this.cancelArrayAsync();
  }

  protected get canEdit() {
    return !this.disabled() && !this.readonly();
  }

  public addItem(values: InputValues = {}): number | null {
    if (!this.canEdit || this.atMax) return null;
    this.cancelArrayAsync();
    const item = this.createItem(values);
    const index = this.items.length;
    this.items.push(item);
    this.formArray.push(item.group);
    this.refresh();
    this.emitValue();
    this.lifecycleChange.emit({ action: 'add', itemId: item.id, index });
    return index;
  }

  public removeItem(index: number): boolean {
    if (!this.canEdit || this.items.length <= this.minItems || !this.items[index]) return false;
    this.cancelArrayAsync();
    const item = this.items[index];
    item.subscriptions.forEach((subscription) => subscription.unsubscribe());
    item.fields.forEach((field) => this.cancelAsync(field));
    this.items.splice(index, 1);
    this.formArray.removeAt(index);
    this.refresh();
    this.emitValue();
    this.lifecycleChange.emit({ action: 'remove', itemId: item.id, index });
    return true;
  }

  public copyItem(index: number): number | null {
    if (!this.canEdit || !this.items[index] || this.atMax) return null;
    const values = Object.fromEntries(
      this.items[index].fields.map((field) => [field.name, structuredClone(field.control.value)]),
    ) as InputValues;
    this.cancelArrayAsync();
    const item = this.createItem(values);
    const nextIndex = index + 1;
    this.items.splice(nextIndex, 0, item);
    this.formArray.insert(nextIndex, item.group);
    this.refresh();
    this.emitValue();
    this.lifecycleChange.emit({ action: 'copy', itemId: item.id, index: nextIndex });
    return nextIndex;
  }

  public moveItem(fromIndex: number, toIndex: number): boolean {
    if (!this.canEdit || !this.items[fromIndex] || !this.items[toIndex] || fromIndex === toIndex)
      return false;
    this.cancelArrayAsync();
    const [item] = this.items.splice(fromIndex, 1);
    this.items.splice(toIndex, 0, item);
    this.formArray.removeAt(fromIndex);
    this.formArray.insert(toIndex, item.group);
    this.refresh();
    this.emitValue();
    this.lifecycleChange.emit({
      action: 'move',
      itemId: item.id,
      index: toIndex,
      fromIndex,
      toIndex,
    });
    return true;
  }

  public focusItemField(index: number, fieldName?: string): boolean {
    const item = this.items[index];
    if (!item) return false;
    const field = (fieldName ? item.fields.find((candidate) => candidate.name === fieldName) :
      item.fields.find((candidate) => candidate.errors.length)) ?? item.fields.find((candidate) => candidate.editable);
    return field ? this.focusField(field) : false;
  }

  public focusFirstInvalid(): boolean {
    for (const [index, item] of this.items.entries()) {
      const field = item.fields.find((candidate) => candidate.editable && candidate.errors.length);
      if (field && this.focusField(field)) return true;
      if (item.group.invalid && this.focusItemField(index)) return true;
    }
    return this.arrayErrors.length > 0 && this.focusItemField(0);
  }

  protected get minItems() {
    return Math.max(0, this.config().minItems ?? 0);
  }

  protected get atMax() {
    const max = this.config().maxItems;
    return max !== undefined && this.items.length >= max;
  }

  protected itemLabel(index: number) {
    return `${this.config().displayName ?? this.config().name} ${index + 1}`;
  }

  private rebuild(values: InputValues[]) {
    this.cancelArrayAsync();
    this.destroyItems();
    this.formArray.clear();
    this.items = values.map((value) => this.createItem(value));
    for (const item of this.items) this.formArray.push(item.group);
    while (this.items.length < this.minItems) {
      const item = this.createItem({});
      this.items.push(item);
      this.formArray.push(item.group);
    }
    this.initialized = true;
    this.syncDisabled();
    this.refresh();
  }

  private sameItems(a: InputValues[], b: FormValues[]) {
    return JSON.stringify(a) === JSON.stringify(b);
  }

  private createItem(values: InputValues): ArrayItem {
    const group = new FormGroup({});
    const item: ArrayItem = { id: `uf-array-item-${nextArrayItemId++}`, group, fields: [], subscriptions: [] };
    const names = new Set<string>();
    for (const source of this.config().itemFields) {
      const raw = typeof source === 'string' ? { name: source } : source;
      if (names.has(raw.name)) throw Error('Duplicate array field name: ' + raw.name);
      names.add(raw.name);
      const type = raw.type === 'dropdown' ? 'select' : (raw.type ?? 'text');
      const options = (raw.options ?? []).map((option) =>
        typeof option === 'string' ? { label: option, value: option } : option,
      );
      const field = new Field({ ...raw, type }, options);
      field.focusHandler = () => this.focusField(field);
      field.control.setValue(normalize(field, values[field.name]), { emitEvent: false });
      group.addControl(field.name, field.control);
      item.fields.push(field);
      item.subscriptions.push(
        field.control.valueChanges.subscribe(() => {
          if (!this.writing) {
            this.fieldLifecycleChange.emit({
              phase: 'valueChange',
              field,
              value: field.control.value,
              arrayName: this.config().name,
              itemIndex: this.items.indexOf(item),
            });
            this.refresh();
            this.emitValue();
          }
        }),
      );
    }
    return item;
  }

  private syncDisabled() {
    for (const item of this.items) {
      for (const field of item.fields) {
        const disabled = this.disabled() || this.readonly() || !!field.config.disabled;
        if (disabled && field.control.enabled) field.control.disable({ emitEvent: false });
        if (!disabled && field.control.disabled) field.control.enable({ emitEvent: false });
      }
    }
  }

  private refresh() {
    let valid = true;
    for (const item of this.items) {
      const values = Object.fromEntries(item.fields.map((field) => [field.name, field.control.value]));
      for (const field of item.fields) {
        field.visible = field.config.visibleWhen?.(values) ?? true;
        field.locked = this.readonly() || !!field.config.readonly;
        field.required = !!field.config.required || !!field.config.requiredWhen?.(values);
        const errors = field.editable ? validateField(field, []) : [];
        const rules = field.editable ? (field.config.asyncValidators ?? []) : [];
        if (!errors.length && rules.length) this.startAsyncValidation(field, rules, values);
        else this.cancelAsync(field);
        const asyncErrors = this.asyncErrors.get(field) ?? [];
        field.syncErrors = [...errors];
        field.asyncErrors = [...asyncErrors];
        field.serverErrors = [];
        field.pending = this.asyncPending.has(field);
        field.errors = [...new Set([...errors, ...asyncErrors])];
        if (field.errors.length || this.asyncPending.has(field)) valid = false;
      }
    }
    const arrayRules = this.canEdit ? (this.config().asyncValidators ?? []) : [];
    if (valid && arrayRules.length) this.startArrayAsyncValidation(arrayRules, this.values());
    else this.cancelArrayAsync();
    if (this.arrayErrors.length || this.arrayAsyncPending) valid = false;
    const nextPending = this.asyncPending.size > 0;
    const arrayPending = this.arrayAsyncPending;
    const overallPending = nextPending || arrayPending;
    if (overallPending !== this.pending) {
      this.pending = overallPending;
      this.pendingChange.emit(overallPending);
    }
    if (nextPending) valid = false;
    const itemErrors = this.items
      .map((item, index): FormArrayItemErrors | null => {
        const fields = Object.fromEntries(
          item.fields
            .filter((field) => field.errors.length)
            .map((field) => [field.name, [...field.errors]]),
        ) as FieldErrors;
        return Object.keys(fields).length ? { index, fields } : null;
      })
      .filter((errors): errors is FormArrayItemErrors => errors !== null);
    if (this.arrayErrors.length) itemErrors.push({ index: -1, fields: {}, messages: [...this.arrayErrors] });
    this.syncNativeStatus(itemErrors);
    const errorsSignature = JSON.stringify(itemErrors);
    if (errorsSignature !== this.lastErrorsSignature) {
      this.lastErrorsSignature = errorsSignature;
      this.errorsChange.emit(itemErrors);
    }
    if (valid !== this.valid || !this.initialized) {
      this.valid = valid;
      this.validityChange.emit(valid);
    }
    // FormArray/FormControl mutations and async validators do not schedule
    // change detection by themselves in a zoneless application.
    this.changeDetector.markForCheck();
  }

  private startAsyncValidation(field: Field, rules: AsyncValidator[], values: FormValues) {
    const snapshot = JSON.stringify(field.control.value);
    if (this.asyncSnapshots.get(field) === snapshot) return;
    this.asyncSubscriptions.get(field)?.unsubscribe();
    this.asyncSnapshots.set(field, snapshot);
    this.asyncPending.add(field);
    this.asyncErrors.delete(field);
    const checks = rules.map((rule) => {
      try {
        const result = rule.checkFn(field.control.value, values);
        const observable = isObservable(result)
          ? result
          : result instanceof Promise
            ? from(result)
            : of(result);
        return observable.pipe(take(1), catchError(() => of(false)));
      } catch {
        return of(false);
      }
    });
    const subscription = forkJoin(checks).subscribe((passed) => {
      if (this.asyncSnapshots.get(field) !== snapshot) return;
      this.asyncPending.delete(field);
      this.asyncSubscriptions.delete(field);
      const failed = rules
        .filter((_rule, index) => !passed[index])
        .map((rule) => rule.errorMessage);
      if (failed.length) this.asyncErrors.set(field, failed);
      else this.asyncErrors.delete(field);
      this.refresh();
    });
    this.asyncSubscriptions.set(field, subscription);
  }

  private cancelAsync(field: Field) {
    this.asyncSubscriptions.get(field)?.unsubscribe();
    this.asyncSubscriptions.delete(field);
    this.asyncSnapshots.delete(field);
    this.asyncPending.delete(field);
    this.asyncErrors.delete(field);
  }

  private cancelAllAsync() {
    for (const field of this.asyncSubscriptions.keys()) this.cancelAsync(field);
  }

  private startArrayAsyncValidation(rules: ArrayAsyncValidator[], items: FormValues[]) {
    const snapshot = JSON.stringify(items);
    if (this.arrayAsyncSnapshot === snapshot) return;
    this.arrayAsyncSubscription?.unsubscribe();
    this.arrayAsyncSnapshot = snapshot;
    this.arrayAsyncPending = true;
    this.arrayErrors = [];
    const checks = rules.map((rule) => {
      try {
        const result = rule.checkFn(items);
        const observable = isObservable(result)
          ? result
          : result instanceof Promise
            ? from(result)
            : of(result);
        return observable.pipe(take(1), catchError(() => of(false)));
      } catch {
        return of(false);
      }
    });
    this.arrayAsyncSubscription = forkJoin(checks).subscribe((passed) => {
      if (this.arrayAsyncSnapshot !== snapshot) return;
      this.arrayAsyncPending = false;
      this.arrayAsyncSubscription = undefined;
      this.arrayErrors = rules
        .filter((_rule, index) => !passed[index])
        .map((rule) => rule.errorMessage);
      this.refresh();
    });
  }

  private cancelArrayAsync() {
    this.arrayAsyncSubscription?.unsubscribe();
    this.arrayAsyncSubscription = undefined;
    this.arrayAsyncSnapshot = undefined;
    this.arrayAsyncPending = false;
    this.arrayErrors = [];
  }

  private syncNativeStatus(itemErrors: FormArrayItemErrors[]) {
    for (const [index, item] of this.items.entries()) {
      const itemError = itemErrors.find((errors) => errors.index === index);
      for (const field of item.fields) {
        const messages = itemError?.fields[field.name] ?? [];
        field.control.setErrors(
          messages.length ? { ultimateForm: { messages } } : null,
          { emitEvent: false },
        );
        if (this.asyncPending.has(field)) field.control.markAsPending({ emitEvent: false });
      }
      item.group.updateValueAndValidity({ emitEvent: false });
      item.group.setErrors(
        itemError
          ? {
              ultimateForm: {
                fields: itemError.fields,
                ...(itemError.messages?.length ? { messages: itemError.messages } : {}),
              },
            }
          : null,
        { emitEvent: false },
      );
    }
    this.formArray.updateValueAndValidity({ emitEvent: false });
    this.formArray.setErrors(
      itemErrors.length ? { ultimateForm: { arrayErrors: itemErrors } } : null,
      { emitEvent: false },
    );
    if (this.asyncPending.size > 0 || this.arrayAsyncPending)
      this.formArray.markAsPending({ emitEvent: false });
  }

  private values(): FormValues[] {
    return this.items.map((item) =>
      Object.fromEntries(item.fields.map((field) => [field.name, structuredClone(field.control.value)])),
    );
  }

  private focusField(field: Field) {
    field.control.markAsTouched({ emitEvent: false });
    const root = this.host.querySelector('#' + field.id);
    const target = root?.querySelector<HTMLElement>(
      'input:enabled,textarea:enabled,button:enabled,mat-select,[data-uf-focus-target],[tabindex="0"]',
    );
    target?.focus();
    return !!target;
  }

  protected restoreSummaryFocus(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    const returnId = (event.currentTarget as HTMLElement).getAttribute('data-uf-summary-return');
    if (!returnId) return;
    event.preventDefault();
    this.host.ownerDocument.getElementById(returnId)?.focus();
  }

  private emitValue() {
    if (!this.initialized) return;
    this.valueChange.emit(this.values());
  }

  private destroyItems() {
    for (const item of this.items) {
      item.subscriptions.forEach((subscription) => subscription.unsubscribe());
      item.fields.forEach((field) => this.cancelAsync(field));
    }
  }
}
