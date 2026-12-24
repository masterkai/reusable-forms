import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatInputModule } from '@angular/material/input';
import { FieldView } from '../../directives/field-view';

@Component({
  selector: 'uf-text-field',
  imports: [ReactiveFormsModule, MatInputModule],
  templateUrl: './text-field.html',
  styleUrls: ['../field.css', './text-field.css'],
})
export class TextField extends FieldView {}
