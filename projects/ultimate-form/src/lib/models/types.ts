import { Type } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { Observable } from 'rxjs';

export type FormValue = string | string[] | FormValues | FormValues[];
export interface FormValues {
  [key: string]: FormValue;
}
export type InputValues = Record<string, FormValue | null>;
export type FieldErrors = Record<string, string[]>;
export interface FormArrayItemErrors {
  index: number;
  fields: FieldErrors;
  messages?: string[];
}
export type FormArrayErrors = Record<string, FormArrayItemErrors[]>;
export type UltimateFormErrorSummarySource = 'sync' | 'async' | 'server' | 'array';
export interface UltimateFormErrorSummaryItem {
  id: string;
  label: string;
  message: string;
  source: UltimateFormErrorSummarySource;
  fieldName?: string;
  arrayName?: string;
  itemIndex?: number;
}
export interface FieldOption {
  label: string;
  value: string;
  disabled?: boolean;
  description?: string;
  caption?: string;
  icon?: string;
}

export type FormBreakpoint = 'mobile' | 'tablet' | 'desktop';
export type LayoutBreakpointMode = 'viewport' | 'container';
export type UltimateFormRenderMode = 'styled' | 'headless';
export type ResponsiveNumber = number | Partial<Record<FormBreakpoint, number>>;
export type ResponsiveColSpan = ResponsiveNumber;

export type ChoiceVariant = 'default' | 'card' | 'chip';
export type ChoiceColumns = number | Partial<Record<FormBreakpoint, number>>;

export interface ChoiceLayout {
  variant?: ChoiceVariant;
  columns?: ChoiceColumns;
  gap?: string;
}

export interface FieldLayout {
  colSpan?: ResponsiveColSpan;
  rowSpan?: ResponsiveNumber;
  order?: ResponsiveNumber;
}

export interface FormSectionLayout {
  /** Number of CSS Grid tracks. Existing sections default to 12. */
  columns?: ResponsiveNumber;
  gap?: string;
  breakpoint?: LayoutBreakpointMode;
  /** Alias for breakpoint: 'container'. */
  containerQuery?: boolean;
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
  /** Keep the current value while hidden. Defaults to true for backwards compatibility. */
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
  layout?: FormSectionLayout;
  fields: (FieldConfig | string)[];
}

export interface UltimateFormDesignTokens {
  primary?: string;
  surface?: string;
  surfaceMuted?: string;
  text?: string;
  textMuted?: string;
  border?: string;
  error?: string;
  radius?: string;
  fieldHeight?: string;
  fieldPadding?: string;
  focusRing?: string;
}

/** Accessibility state shared with registered field components. */
export interface UltimateFieldAccessibility {
  id: string;
  label: string;
  describedBy: string;
  errorMessageId: string;
  invalid: boolean;
  disabled: boolean;
  readonly: boolean;
  busy: boolean;
  required: boolean;
}

export interface UltimateFieldErrorGroups {
  sync: string[];
  async: string[];
  server: string[];
  all: string[];
}

/** Combined validation state exposed to registered field components. */
export interface UltimateFieldValidationState {
  /** Errors produced by required, built-in, global, field and cross-field rules. */
  syncErrors: string[];
  /** Errors produced by FieldConfig.asyncValidators. */
  asyncErrors: string[];
  /** All currently exposed errors, including server errors when applicable. */
  errors: string[];
  pending: boolean;
  valid: boolean;
  invalid: boolean;
  errorGroups: UltimateFieldErrorGroups;
}

/** Optional CVA contract implemented by a registered field component. */
export interface UltimateFieldControlAccessor {
  writeValue(value: FormValue): void;
  registerOnChange(fn: (value: FormValue) => void): void;
  registerOnTouched(fn: () => void): void;
  setDisabledState?(isDisabled: boolean): void;
}

/** Public context passed to a field registered through the field registry. */
export interface UltimateFieldContext {
  id: string;
  name: string;
  label: string;
  type: string;
  config: FieldConfig;
  control: AbstractControl<FormValue>;
  options: FieldOption[];
  errors: string[];
  asyncErrors: string[];
  serverErrors: string[];
  errorGroups: UltimateFieldErrorGroups;
  visible: boolean;
  required: boolean;
  locked: boolean;
  missing: string[];
  pending: boolean;
  validation: UltimateFieldValidationState;
  disabled: boolean;
  readonly: boolean;
  accessibility: UltimateFieldAccessibility;
  /** Focus the field's primary focus target and return whether focus succeeded. */
  focus: () => boolean;
}

export type UltimateFieldComponent = Type<unknown>;
export type UltimateFieldRegistry = Readonly<Record<string, UltimateFieldComponent>>;
export type UltimateFieldLifecyclePhase = 'mount' | 'valueChange' | 'focus' | 'blur' | 'destroy';
export interface UltimateFieldLifecycleEvent {
  phase: UltimateFieldLifecyclePhase;
  field: UltimateFieldContext;
  value?: FormValue;
  arrayName?: string;
  itemIndex?: number;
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
  copyLabel?: string;
  moveUpLabel?: string;
  moveDownLabel?: string;
  asyncValidators?: ArrayAsyncValidator[];
}

export type FormArrayItemAction = 'add' | 'remove' | 'copy' | 'move';
export interface FormArrayItemLifecycleEvent {
  action: FormArrayItemAction;
  itemId: string;
  index: number;
  fromIndex?: number;
  toIndex?: number;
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
