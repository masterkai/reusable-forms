import { Directive, input } from '@angular/core';
import { Field } from '../models/field';
import { UltimateFormRenderMode } from '../models/types';

@Directive()
export abstract class FieldView {
  f = input.required<Field>();
  showLabel = input(true);
  renderMode = input<UltimateFormRenderMode>('styled');
}
