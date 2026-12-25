import { Component, input, output, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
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
  FormValues,
  InputValues,
} from '../../models/types';
import { TextField } from '../text-field/text-field';
import { SelectField } from '../select-field/select-field';
import { CheckboxField } from '../checkbox-field/checkbox-field';
import { RadioField } from '../radio-field/radio-field';
import { DateField } from '../date-field/date-field';
import { TimeField } from '../time-field/time-field';
import { catchError, forkJoin, from, isObservable, of, Subscription, take } from 'rxjs';

interface ArrayItem {
  group: FormGroup;
  fields: Field[];
  subscriptions: Subscription[];
}

@Component({
  selector: 'uf-form-array-field',
  imports: [
    ReactiveFormsModule,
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
  valueChange = output<FormValues[]>();
  validityChange = output<boolean>();
  pendingChange = output<boolean>();
  errorsChange = output<FormArrayItemErrors[]>();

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

  protected addItem() {
    if (!this.canEdit || this.atMax) return;
    this.items.push(this.createItem({}));
    this.formArray.push(this.items[this.items.length - 1].group);
    this.refresh();
    this.emitValue();
  }

  protected removeItem(index: number) {
    if (!this.canEdit || this.items.length <= this.minItems) return;
    const item = this.items[index];
    item.subscriptions.forEach((subscription) => subscription.unsubscribe());
    item.fields.forEach((field) => this.cancelAsync(field));
    this.items.splice(index, 1);
    this.formArray.removeAt(index);
    this.refresh();
    this.emitValue();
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
    const item: ArrayItem = { group, fields: [], subscriptions: [] };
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
      field.control.setValue(normalize(field, values[field.name]), { emitEvent: false });
      group.addControl(field.name, field.control);
      item.fields.push(field);
      item.subscriptions.push(
        field.control.valueChanges.subscribe(() => {
          if (!this.writing) {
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
        field.required = !!field.config.required || !!field.config.requiredWhen?.(values);
        const errors = field.editable ? validateField(field, []) : [];
        const rules = field.editable ? (field.config.asyncValidators ?? []) : [];
        if (!errors.length && rules.length) this.startAsyncValidation(field, rules, values);
        else this.cancelAsync(field);
        const asyncErrors = this.asyncErrors.get(field) ?? [];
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
