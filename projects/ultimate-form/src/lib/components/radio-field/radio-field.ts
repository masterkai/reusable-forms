import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatRadioModule } from '@angular/material/radio';
import { FieldView } from '../../directives/field-view';

@Component({
  selector: 'uf-radio-field',
  imports: [ReactiveFormsModule, MatRadioModule],
  templateUrl: './radio-field.html',
  styleUrl: './radio-field.css',
})
export class RadioField extends FieldView {
  protected select(value: string) {
    if (!this.f().control.disabled) {
      this.f().control.markAsDirty();
      this.f().control.setValue(value);
    }
  }

  protected columns(breakpoint: 'mobile' | 'tablet' | 'desktop') {
    const layout = this.f().config.choiceLayout;
    const value = typeof layout?.columns === 'number' ? layout.columns : layout?.columns?.[breakpoint];
    const fallback = layout?.variant === 'card' ? 2 : layout?.variant === 'chip' ? 3 : 1;
    return Math.max(1, Math.min(12, value ?? fallback));
  }
}
