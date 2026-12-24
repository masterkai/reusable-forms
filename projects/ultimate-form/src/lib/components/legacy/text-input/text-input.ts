import { Component } from '@angular/core';
import { MatInputModule } from '@angular/material/input';
import { LegacyScalar } from '../legacy-field';
@Component({
  selector: 'app-text-input',
  imports: [MatInputModule],
  templateUrl: './text-input.html',
  styleUrl: './text-input.css',
})
export class TextInput extends LegacyScalar {}
