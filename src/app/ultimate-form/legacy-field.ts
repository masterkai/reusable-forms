import { Directive, input, output, Input } from '@angular/core';
// Compatibility inputs for consumers importing individual controls.
@Directive()
export abstract class LegacyField {
  @Input() columnWidth = '100%';
  name = input.required<string>();
  isDisplayNameVisible = input(true);
  displayName = input<string>();
  hint = input<string>();
  error = input<string | null>();
  blur = output<void>();
  onBlur() {
    this.blur.emit();
  }
}
@Directive()
export abstract class LegacyScalar extends LegacyField {
  value = input('');
  modify = output<string>();
  options = input<string[]>([]);
  onValueChanged(value: string) {
    this.modify.emit(value);
  }
  valueChanged(event: Event) {
    this.onValueChanged((event.target as HTMLInputElement).value);
  }
  blurred() {
    this.onBlur();
  }
}
