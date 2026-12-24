export type FormValue = string | string[];
export type FormValues = Record<string, FormValue>;
export type InputValues = Record<string, FormValue | null>;
export type FieldErrors = Record<string, string[]>;
export interface FieldOption {
  label: string;
  value: string;
  disabled?: boolean;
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
}

export interface Validator {
  checkFn: (value: any) => boolean;
  errorMessage: string;
}

export interface MultiFieldValidator extends Validator {
  fieldsInvolved: string[];
}

export enum ValidateOn {
  Submit = 'submit',
  Change = 'change',
}
