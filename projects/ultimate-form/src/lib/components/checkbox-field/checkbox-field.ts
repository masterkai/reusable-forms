import { Component } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { FieldView } from '../../directives/field-view';
import { Field } from '../../models/field';

@Component({
  selector: 'uf-checkbox-field',
  imports: [MatCheckboxModule],
  templateUrl: './checkbox-field.html',
  styles: [':host { display: contents; }'],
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
}
