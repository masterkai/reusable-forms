import { Component, Input } from '@angular/core';
import { ControlValueAccessor } from '@angular/forms';
import { UltimateFieldContext, UltimateFieldValidationState, UltimateFormRenderMode } from 'ultimate-form';

@Component({
  selector: 'app-rating-field',
  standalone: true,
  template: `
    @if (showLabel) {
      <label class="rating-label">{{ f.label }}</label>
    }
    <div
      class="rating-options"
      role="radiogroup"
      [id]="fieldId"
      [attr.aria-label]="ariaLabel"
      [attr.aria-describedby]="ariaDescribedBy"
      [attr.aria-invalid]="ariaInvalid"
      [attr.aria-disabled]="ariaDisabled"
      [attr.aria-readonly]="ariaReadOnly"
      [attr.aria-busy]="ariaBusy"
      [attr.aria-required]="ariaRequired"
    >
      @for (value of values; track value) {
        <button
          type="button"
          class="rating-option"
          [class.selected]="this.value === value.toString()"
          [attr.aria-checked]="this.value === value.toString()"
          role="radio"
          [disabled]="disabled || f.control.disabled"
          (click)="select(value)"
        >{{ value }}</button>
      }
    </div>
    @if (validation?.pending) { <small class="rating-state">Checking…</small> }
    @if (validation?.syncErrors?.length) { <small class="rating-state">同步驗證失敗</small> }
    @if (validation?.asyncErrors?.length) { <small class="rating-state">非同步驗證失敗</small> }
    @if (readonly) { <small class="rating-state">Read only</small> }
    @if (f.errors.length) {
      @for (message of f.errors; track message) {
        <small class="rating-state rating-error">{{ message }}</small>
      }
    }
  `,
})
export class RatingField implements ControlValueAccessor {
  @Input({ required: true }) f!: UltimateFieldContext;
  @Input() control: any;
  @Input() showLabel = true;
  @Input() renderMode: UltimateFormRenderMode = 'styled';
  @Input() loading = false;
  @Input() pending = false;
  @Input() validation!: UltimateFieldValidationState;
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
  readonly values = [1, 2, 3, 4, 5];
  value = '';
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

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

  select(value: number) {
    this.value = value.toString();
    this.onChange(this.value);
    this.onTouched();
  }
}
