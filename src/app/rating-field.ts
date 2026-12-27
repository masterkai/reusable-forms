import { Component, Input } from '@angular/core';
import { UltimateFieldContext, UltimateFormRenderMode } from 'ultimate-form';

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
          [class.selected]="f.control.value === value.toString()"
          [attr.aria-checked]="f.control.value === value.toString()"
          role="radio"
          [disabled]="disabled || f.control.disabled"
          (click)="select(value)"
        >{{ value }}</button>
      }
    </div>
    @if (loading) { <small class="rating-state">Checking…</small> }
    @if (readonly) { <small class="rating-state">Read only</small> }
  `,
})
export class RatingField {
  @Input({ required: true }) f!: UltimateFieldContext;
  @Input() showLabel = true;
  @Input() renderMode: UltimateFormRenderMode = 'styled';
  @Input() loading = false;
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

  select(value: number) {
    this.f.control.setValue(value.toString());
    this.f.control.markAsDirty();
    this.f.control.markAsTouched();
  }
}
