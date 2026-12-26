import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { FieldView } from '../../directives/field-view';

@Component({
  selector: 'uf-select-field',
  imports: [ReactiveFormsModule, MatSelectModule],
  templateUrl: './select-field.html',
  styleUrl: '../field.css',
})
export class SelectField extends FieldView {}
