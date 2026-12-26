import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { FieldView } from '../../directives/field-view';

@Component({
  selector: 'uf-time-field',
  imports: [ReactiveFormsModule, MatInputModule],
  templateUrl: './time-field.html',
  styleUrl: '../field.css',
})
export class TimeField extends FieldView {}
