import { Component } from '@angular/core';
import { MatInputModule } from '@angular/material/input';
import { LegacyScalar } from '../legacy-field';
@Component({
  selector: 'app-password-input',
  imports: [MatInputModule],
  templateUrl: './password-input.html',
  styleUrl: './password-input.css',
})
export class PasswordInput extends LegacyScalar {}
