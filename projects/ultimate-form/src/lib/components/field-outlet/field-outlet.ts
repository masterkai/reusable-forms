import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  inject,
  input,
  OnDestroy,
  output,
  Type,
  viewChild,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { Subscription } from 'rxjs';
import { Field } from '../../models/field';
import {
  FormValue,
  UltimateFieldControlAccessor,
  UltimateFieldLifecycleEvent,
  UltimateFormRenderMode,
} from '../../models/types';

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
      <span class="uf-field-a11y-text" [id]="field().id + '-errors'" aria-hidden="true">{{ field().errors.join(' ') }}</span>
      @if (field().errorGroups.sync.length) {
        <span class="uf-field-a11y-text" [id]="field().id + '-sync-errors'" role="alert">{{ displayedErrors(field().errorGroups.sync).join(' ') }}</span>
      }
      @if (field().errorGroups.async.length) {
        <span class="uf-field-a11y-text" [id]="field().id + '-async-errors'" role="alert">{{ displayedErrors(field().errorGroups.async).join(' ') }}</span>
      }
      @if (field().errorGroups.server.length) {
        <span class="uf-field-a11y-text" [id]="field().id + '-server-errors'" role="alert">{{ displayedErrors(field().errorGroups.server).join(' ') }}</span>
      }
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
  private outlet = viewChild(NgComponentOutlet);
  private controlSubscription?: Subscription;
  private statusSubscription?: Subscription;
  private accessor?: UltimateFieldControlAccessor;
  private readonly changeDetector = inject(ChangeDetectorRef);
  private destroyed = false;

  inputs() {
    return {
      f: this.field(),
      control: this.field().control,
      showLabel: this.showLabel(),
      renderMode: this.renderMode(),
      loading: this.loading(),
      disabled: this.disabled(),
      readonly: this.readonly(),
      pending: this.field().pending,
      validation: this.field().validation,
      errors: this.field().errors,
      asyncErrors: this.field().asyncErrors,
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

  displayedErrors(group: string[]) {
    return group.filter((message) => this.field().errors.includes(message));
  }

  ngAfterViewInit() {
    queueMicrotask(() => {
      if (this.destroyed) return;
      this.connectControlAccessor();
      this.emit('mount');
    });
  }

  ngOnDestroy() {
    this.destroyed = true;
    this.controlSubscription?.unsubscribe();
    this.statusSubscription?.unsubscribe();
    this.emit('destroy');
  }

  private connectControlAccessor() {
    const candidate = this.outlet()?.componentInstance as Partial<UltimateFieldControlAccessor> | undefined;
    if (
      !candidate ||
      typeof candidate.writeValue !== 'function' ||
      typeof candidate.registerOnChange !== 'function' ||
      typeof candidate.registerOnTouched !== 'function'
    ) return;
    this.accessor = candidate as UltimateFieldControlAccessor;
    const control = this.field().control;
    this.accessor.writeValue(control.value);
    this.accessor.registerOnChange((value) => {
      control.setValue(value as FormValue);
      control.markAsDirty();
    });
    this.accessor.registerOnTouched(() => control.markAsTouched());
    this.accessor.setDisabledState?.(control.disabled);
    this.controlSubscription = control.valueChanges.subscribe((value) => {
      this.accessor?.writeValue(value);
      this.changeDetector.markForCheck();
    });
    this.statusSubscription = control.statusChanges.subscribe(() => {
      this.accessor?.setDisabledState?.(control.disabled);
      this.changeDetector.markForCheck();
    });
  }

  private emit(phase: 'mount' | 'destroy') {
    this.lifecycle.emit({ phase, field: this.field() });
  }
}
