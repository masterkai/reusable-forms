import { Component } from '@angular/core';
import { MatInputModule } from '@angular/material/input';
import { LegacyScalar } from '../legacy-field';
@Component({
  selector: 'app-number-input',
  imports: [MatInputModule],
  templateUrl: './number-input.html',
  styleUrl: './number-input.css',
})
export class NumberInput extends LegacyScalar {}
