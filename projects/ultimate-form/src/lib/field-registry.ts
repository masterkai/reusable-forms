import { InjectionToken, Provider } from '@angular/core';
import { UltimateFieldRegistry } from './models/types';

export const ULTIMATE_FORM_FIELD_REGISTRY = new InjectionToken<UltimateFieldRegistry[]>(
  'ULTIMATE_FORM_FIELD_REGISTRY',
  { factory: () => [] },
);

/** Register field components application-wide. A component-level customFields input can override it. */
export function provideUltimateFormFields(registry: UltimateFieldRegistry): Provider {
  return {
    provide: ULTIMATE_FORM_FIELD_REGISTRY,
    useValue: registry,
    multi: true,
  };
}
