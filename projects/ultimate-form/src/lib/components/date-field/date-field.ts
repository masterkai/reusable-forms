import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { FieldView } from '../../directives/field-view';
import { Field } from '../../models/field';
import { dateString } from '../../models/field';

@Component({
  selector: 'uf-date-field',
  imports: [ReactiveFormsModule, MatInputModule, MatDatepickerModule],
  templateUrl: './date-field.html',
  styleUrls: ['../field.css', './date-field.css'],
})
export class DateField extends FieldView {
  protected pick(f: Field, date: Date | null) {
    if (!f.editable) return;
    f.control.markAsDirty();
    f.control.setValue(date ? dateString(date) : '');
  }
}
