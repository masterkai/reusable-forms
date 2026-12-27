import { AfterViewInit, Component, input, OnDestroy, output, Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { Field } from '../../models/field';
import { UltimateFieldLifecycleEvent, UltimateFormRenderMode } from '../../models/types';

@Component({
  selector: 'uf-field-outlet',
  standalone: true,
  imports: [NgComponentOutlet],
  styles: [
    `.uf-field-a11y-text { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }`,
  ],
  template: `
    <ng-container *ngComponentOutlet="component(); inputs: inputs()" />
    @if (field().config.hint) {
      <span class="uf-field-a11y-text" [id]="field().id + '-hint'">{{ field().config.hint }}</span>
    }
    @if (field().errors.length) {
      <span class="uf-field-a11y-text" [id]="field().id + '-errors'" role="alert">{{ field().errors.join(' ') }}</span>
    }
  `,
})
export class FieldOutlet implements AfterViewInit, OnDestroy {
  component = input.required<Type<unknown>>();
  field = input.required<Field>();
  showLabel = input(true);
  renderMode = input<UltimateFormRenderMode>('styled');
  loading = input(false);
  disabled = input(false);
  readonly = input(false);
  lifecycle = output<UltimateFieldLifecycleEvent>();

  inputs() {
    return {
      f: this.field(),
      showLabel: this.showLabel(),
      renderMode: this.renderMode(),
      loading: this.loading(),
      disabled: this.disabled(),
      readonly: this.readonly(),
      a11y: this.field().accessibility,
      fieldId: this.field().accessibility.id,
      ariaLabel: this.field().accessibility.label,
      ariaDescribedBy: this.field().accessibility.describedBy,
      ariaInvalid: this.field().accessibility.invalid ? 'true' : 'false',
      ariaDisabled: this.field().accessibility.disabled ? 'true' : 'false',
      ariaReadOnly: this.field().accessibility.readonly ? 'true' : 'false',
      ariaBusy: this.field().accessibility.busy ? 'true' : 'false',
      ariaRequired: this.field().accessibility.required ? 'true' : 'false',
    };
  }

  ngAfterViewInit() {
    this.emit('mount');
  }

  ngOnDestroy() {
    this.emit('destroy');
  }

  private emit(phase: 'mount' | 'destroy') {
    this.lifecycle.emit({ phase, field: this.field() });
  }
}
