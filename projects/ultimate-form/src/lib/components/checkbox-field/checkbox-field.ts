import { Component } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { FieldView } from '../../directives/field-view';
import { Field } from '../../models/field';

@Component({
  selector: 'uf-checkbox-field',
  imports: [MatCheckboxModule],
  templateUrl: './checkbox-field.html',
  styleUrl: './checkbox-field.css',
})
export class CheckboxField extends FieldView {
  protected toggle(f: Field, code: string, on: boolean) {
    f.control.markAsDirty();
    f.control.setValue(
      f.options
        .filter((o) => (o.value === code ? on : f.selection.includes(o.value)))
        .map((o) => o.value)
        .concat(f.missing),
    );
  }

  protected columns(breakpoint: 'mobile' | 'tablet' | 'desktop') {
    const layout = this.f().config.choiceLayout;
    const value = typeof layout?.columns === 'number' ? layout.columns : layout?.columns?.[breakpoint];
    const fallback = layout?.variant === 'card' ? 2 : layout?.variant === 'chip' ? 3 : 1;
    return Math.max(1, Math.min(12, value ?? fallback));
  }
}
