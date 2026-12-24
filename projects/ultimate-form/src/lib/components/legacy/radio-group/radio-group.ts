import { Component } from '@angular/core';
import { MatRadioModule } from '@angular/material/radio';
import { LegacyScalar } from '../legacy-field';
@Component({
  selector: 'app-radio-group',
  imports: [MatRadioModule],
  templateUrl: './radio-group.html',
  styleUrl: './radio-group.css',
})
export class RadioGroup extends LegacyScalar {}
