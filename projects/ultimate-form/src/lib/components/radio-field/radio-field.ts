import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatRadioModule } from '@angular/material/radio';
import { FieldView } from '../../directives/field-view';

@Component({
  selector: 'uf-radio-field',
  imports: [ReactiveFormsModule, MatRadioModule],
  templateUrl: './radio-field.html',
  styles: [':host { display: contents; }'],
})
export class RadioField extends FieldView {}
