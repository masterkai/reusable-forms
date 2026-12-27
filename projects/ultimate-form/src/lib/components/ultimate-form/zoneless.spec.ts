import { Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { UltimateForm } from '../../../public-api';
import { FieldConfig, ValidateOn } from '../../models/types';

@Component({
  standalone: true,
  imports: [UltimateForm],
  template: `
    <app-ultimate-form
      [fields]="fields"
      [isButtonVisible]="false"
      [isDisplayNameVisible]="true"
      [validateOn]="mode"
    />
  `,
})
class ZonelessHost {
  readonly mode = ValidateOn.Change;
  fields: FieldConfig[] = [{ name: 'name', type: 'text' }];
}

describe('UltimateForm zoneless compatibility', () => {
  let fixture: ComponentFixture<ZonelessHost>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ZonelessHost],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  function createFixture() {
    fixture = TestBed.createComponent(ZonelessHost);
    fixture.detectChanges();
    return fixture;
  }

  function ultimateForm() {
    return fixture.debugElement.query(By.directive(UltimateForm)).componentInstance as any;
  }

  it('refreshes a field after an external FormControl update without manual detectChanges', async () => {
    createFixture();
    await fixture.whenStable();

    ultimateForm().rows[0].control.setValue('updated');
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(input.value).toBe('updated');
  });

  it('renders async validation state after a promise resolves outside a template event', async () => {
    const resolvers: Array<(passed: boolean) => void> = [];
    fixture = TestBed.createComponent(ZonelessHost);
    fixture.componentInstance.fields = [
      {
        name: 'email',
        type: 'text',
        asyncValidators: [{
          checkFn: () => new Promise<boolean>((resolve) => resolvers.push(resolve)),
          errorMessage: 'Email is unavailable',
        }],
      },
    ];
    fixture.detectChanges();
    await fixture.whenStable();

    const control = ultimateForm().rows[0].control;
    control.setValue('taken@example.com');
    control.markAsDirty();
    await Promise.resolve();
    resolvers.at(-1)?.(false);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Email is unavailable');
    expect(fixture.nativeElement.querySelector('.summary.error')).not.toBeNull();
  });
});
