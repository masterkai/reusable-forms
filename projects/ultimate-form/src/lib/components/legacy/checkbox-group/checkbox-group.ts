import { Component, input, output } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { LegacyField } from '../legacy-field';
@Component({
  selector: 'app-checkbox-group',
  imports: [MatCheckboxModule],
  templateUrl: './checkbox-group.html',
  styleUrl: './checkbox-group.css',
})
export class CheckboxGroup extends LegacyField {
  value = input<string[]>([]);
  options = input<string[]>([]);
  modify = output<string[]>();
  toggle(o: string, on: boolean) {
    this.modify.emit(
      this.options().filter((item) => (item === o ? on : this.value().includes(item))),
    );
  }
}
