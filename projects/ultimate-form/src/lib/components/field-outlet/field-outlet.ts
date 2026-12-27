import { AfterViewInit, Component, input, OnDestroy, output, Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { Field } from '../../models/field';
import { UltimateFieldLifecycleEvent, UltimateFormRenderMode } from '../../models/types';

@Component({
  selector: 'uf-field-outlet',
  standalone: true,
  imports: [NgComponentOutlet],
  template: `<ng-container *ngComponentOutlet="component(); inputs: inputs()" />`,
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
