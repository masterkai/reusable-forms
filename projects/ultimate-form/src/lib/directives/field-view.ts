import { Directive, Input } from '@angular/core';
import { Field } from '../models/field';
import { UltimateFormRenderMode } from '../models/types';

@Directive()
export abstract class FieldView {
  @Input({ required: true }) f!: Field;
  @Input() showLabel = true;
  @Input() renderMode: UltimateFormRenderMode = 'styled';
}
