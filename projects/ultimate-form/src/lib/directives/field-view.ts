import { Directive, Input } from '@angular/core';
import { Field } from '../models/field';

@Directive()
export abstract class FieldView {
  @Input({ required: true }) f!: Field;
  @Input() showLabel = true;
}
