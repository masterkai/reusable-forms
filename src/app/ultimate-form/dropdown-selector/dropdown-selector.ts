import { Component } from '@angular/core';
import { MatSelectModule } from '@angular/material/select';
import { LegacyScalar } from '../legacy-field';
@Component({
  selector: 'app-dropdown-selector',
  imports: [MatSelectModule],
  templateUrl: './dropdown-selector.html',
  styleUrl: './dropdown-selector.css',
})
export class DropdownSelector extends LegacyScalar {}
