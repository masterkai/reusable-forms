import {
  Component,
  input,
  output,
  OnChanges,
  OnDestroy,
  ElementRef,
  inject,
  SimpleChanges,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { Field, isCross, normalize, dateString, validateField } from './field';
import { startWith, pairwise } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';
import {
  FieldConfig,
  FormValue,
  FormValues,
  InputValues,
  FieldErrors,
  Validator,
  MultiFieldValidator,
  ValidateOn,
} from '../types';

function same(a: unknown, b: unknown) {
  return (
    a === b ||
    (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]))
  );
}
function sameRecord(a: InputValues, b: InputValues) {
  return (
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  );
}
@Component({
  selector: 'app-ultimate-form',
  imports: [
    MatDatepickerModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatInputModule,
    MatRadioModule,
    MatCheckboxModule,
    MatSelectModule,
  ],
  templateUrl: './ultimate-form.html',
  styleUrl: './ultimate-form.css',
})
export class UltimateForm implements OnChanges, OnDestroy {
  fields = input.required<(FieldConfig | string)[]>();
  isButtonVisible = input.required<boolean>();
  isDisplayNameVisible = input.required<boolean>();
  validateOn = input.required<ValidateOn>();
  flexDirection = input<'row' | 'column'>('column');
  containerWidth = input('100%');
  gapBetweenFields = input('16px');
  globalValidators = input<Validator[]>();
  multiFieldValidators = input<MultiFieldValidator[]>();
  valueChange = output<FormValues>();
  submit = output<FormValues>();
  protected rows: Field[] = [];
  protected attempted = false;
  protected valid = true;
  submitLabel = input('Submit');
  readonly = input(false);
  disabled = input(false);
  submitting = input(false);
  initialValues = input<InputValues>({});
  validityChange = output<boolean>();
  dirtyChange = output<boolean>();
  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private baseline: InputValues = {};
  private lastInitial?: InputValues;
  private dirty = false;
  private lastValid?: boolean;
  private server: FieldErrors = {};
  protected summary: string[] = [];
  private writing = false;
  private cross: MultiFieldValidator[] = [];

  protected get blocked() {
    return this.readonly() || this.disabled() || this.submitting();
  }
  ngOnDestroy() {
    this.rows.forEach((f) => f.subscription.unsubscribe());
  }
  protected pick(f: Field, date: Date | null) {
    if (!f.editable) return;
    f.control.markAsDirty();
    f.control.setValue(date ? dateString(date) : '');
  }
  protected toggle(f: Field, code: string, on: boolean) {
    f.control.markAsDirty();
    f.control.setValue(
      f.options
        .filter((o) => (o.value === code ? on : f.selection.includes(o.value)))
        .map((o) => o.value)
        .concat(f.missing),
    );
  }
  protected blur(f: Field) {
    if (f.editable) {
      f.control.markAsTouched();
      this.refresh();
    }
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
    if (changes['fields']) this.reconcile(load);
    this.collectRules();
    if (load) this.reset();
    else this.refresh();
  }
  private reconcile(load: boolean) {
    const old = new Map(this.rows.map((f) => [f.name, f]));
    const names = new Set<string>();
    this.rows = this.fields().map((field) => {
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
        ].includes(type)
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
          delete this.server[name];
          this.setDirty(true);
          this.refresh();
          this.valueChange.emit(this.getValues());
        });
      return f;
    });
    for (const [name, f] of old) {
      f.subscription.unsubscribe();
      delete this.server[name];
      if (!load && !names.has(name)) delete this.baseline[name];
    }
  }
  private collectRules() {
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
    return this.snapshot(this.rows);
  }
  getSubmitValues() {
    return this.snapshot(this.rows.filter((f) => f.active));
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
    if (changed && emit) this.valueChange.emit(this.getValues());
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
  validate() {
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
      'input:enabled,textarea:enabled,mat-select,[tabindex="0"]',
    );
    target?.focus();
    return !!target;
  }
  focusFirstInvalid() {
    for (const f of this.rows) if (f.editable && f.errors.length && this.focus(f)) return;
    this.host.querySelector<HTMLElement>('.summary')?.focus();
  }
  private refresh() {
    const values = this.getValues();
    const byName = new Map(this.rows.map((f) => [f.name, f]));
    const active = this.host.ownerDocument.activeElement;
    const local = new Map<Field, string[]>();
    this.summary = [];
    for (const f of this.rows) {
      const c = f.config;
      f.visible = c.visibleWhen?.(values) ?? true;
      f.locked = this.readonly() || !!c.readonly;
      f.required = !!c.required || !!c.requiredWhen?.(values);
      const disabled = this.disabled() || !!c.disabled || !f.visible;
      if (disabled !== f.control.disabled) {
        if (disabled) f.control.disable({ emitEvent: false });
        else f.control.enable({ emitEvent: false });
      }
      f.missing = f.choice
        ? f.selection.filter((code) => code && !f.options.some((o) => o.value === code))
        : [];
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
      if (!byName.get(name)?.editable)
        this.summary.push(...messages.map((m) => (name ? name + ' · ' + m : m)));
    }
    this.valid = !this.summary.length;
    for (const f of this.rows) {
      const errors = local.get(f)!;
      const server = f.editable && Object.hasOwn(this.server, f.name) ? this.server[f.name] : [];
      const show =
        this.attempted ||
        (this.validateOn() === ValidateOn.Change && (f.control.dirty || f.control.touched));
      f.errors = [...new Set([...(show ? errors : []), ...server])];
      if (errors.length || server.length) this.valid = false;
    }
    if (this.valid !== this.lastValid) {
      this.lastValid = this.valid;
      this.validityChange.emit(this.valid);
    }
    const section = active?.closest('section');
    if (
      section &&
      this.host.contains(section) &&
      !this.rows.some((f) => f.visible && section.id === f.id)
    ) {
      queueMicrotask(() => {
        if (!this.rows.some((f) => f.editable && this.focus(f)))
          this.host.querySelector<HTMLElement>('form')?.focus();
      });
    }
  }
}
