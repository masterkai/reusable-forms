import { Component, Input } from '@angular/core';
import { UltimateFieldContext, UltimateFormRenderMode } from 'ultimate-form';

@Component({
  selector: 'app-rating-field',
  standalone: true,
  template: `
    @if (showLabel) {
      <label class="rating-label">{{ f.label }}</label>
    }
    <div class="rating-options" role="radiogroup" [attr.aria-label]="f.label">
      @for (value of values; track value) {
        <button
          type="button"
          class="rating-option"
          [class.selected]="f.control.value === value.toString()"
          [attr.aria-checked]="f.control.value === value.toString()"
          role="radio"
          [disabled]="f.control.disabled"
          (click)="select(value)"
        >{{ value }}</button>
      }
    </div>
  `,
})
export class RatingField {
  @Input({ required: true }) f!: UltimateFieldContext;
  @Input() showLabel = true;
  @Input() renderMode: UltimateFormRenderMode = 'styled';
  readonly values = [1, 2, 3, 4, 5];

  select(value: number) {
    this.f.control.setValue(value.toString());
    this.f.control.markAsDirty();
    this.f.control.markAsTouched();
  }
}
