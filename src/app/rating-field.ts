import { Component, Input } from '@angular/core';
import { UltimateFieldContext, UltimateFormRenderMode } from 'ultimate-form';

@Component({
  selector: 'app-rating-field',
  standalone: true,
  template: `
    @if (showLabel) {
      <label class="rating-label">{{ f.label }}</label>
    }
    <div class="rating-options" role="radiogroup" [attr.aria-label]="f.label" [attr.aria-busy]="loading">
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
  readonly values = [1, 2, 3, 4, 5];

  select(value: number) {
    this.f.control.setValue(value.toString());
    this.f.control.markAsDirty();
    this.f.control.markAsTouched();
  }
}
