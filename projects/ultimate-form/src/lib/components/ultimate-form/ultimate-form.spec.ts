import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UltimateForm } from './ultimate-form';
import { FieldConfig, ValidateOn } from '../../models/types';
import { isNotEmptyValidator } from '../../validators/validators';

@Component({
  imports: [UltimateForm],
  template: ` <app-ultimate-form
    [fields]="fields"
    [isButtonVisible]="true"
    [isDisplayNameVisible]="true"
    [validateOn]="mode"
    flexDirection="column"
    containerWidth="100%"
    gapBetweenFields="16px"
    [globalValidators]="rules"
    [multiFieldValidators]="[]"
    (submit)="result = $event"
    (valueChange)="draft = $event"
  />`,
})
class LegacyHost {
  mode = ValidateOn.Submit;
  fields: (string | FieldConfig)[] = ['name'];
  rules = [isNotEmptyValidator];
  result?: Record<string, string | string[]>;
  draft?: Record<string, string | string[]>;
}
it('T01 legacy inputs, shorthand label and outputs', () => {
  const f = TestBed.createComponent(LegacyHost);
  f.detectChanges();
  expect(f.nativeElement.textContent.toLowerCase()).toContain('name');
  const input = f.nativeElement.querySelector('input');
  input.value = 'Ada';
  input.dispatchEvent(new Event('input'));
  f.detectChanges();
  f.nativeElement.querySelector('button').click();
  expect(f.componentInstance.draft).toEqual({ name: 'Ada' });
  expect(f.componentInstance.result).toEqual({ name: 'Ada' });
});
