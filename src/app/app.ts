import { ActivityEditor } from './activity-editor';
import { MatButtonModule } from '@angular/material/button';
import { Component } from '@angular/core';
import {
  UltimateForm,
  FieldConfig,
  FormSection,
  MultiFieldValidator,
  ValidateOn,
  Validator,
  createMinLengthValidator,
  createMinValueValidator,
  fieldsMatchValidator,
  isEmailValidator,
  isNotEmptyValidator,
  isTwoCharsOrMoreValidator,
} from 'ultimate-form';

@Component({
  selector: 'app-root',
  imports: [UltimateForm, MatButtonModule, ActivityEditor],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  passwordFieldConfig: FieldConfig = {
    name: 'password',
    displayName: 'Password',
    type: 'password',
    hint: 'Must be at least 8 characters long.',
  };
  confirmPasswordFieldConfig: FieldConfig = {
    name: 'confirmPassword',
    displayName: 'Confirm Password',
    type: 'password',
    hint: 'Must match the password entered above.',
  };
  globalValidators: Validator[] = [isNotEmptyValidator, isTwoCharsOrMoreValidator];
  multiFieldValidators: MultiFieldValidator[] = [
    fieldsMatchValidator(this.passwordFieldConfig, this.confirmPasswordFieldConfig),
  ];
  validateOn = ValidateOn;
  formFields: (FieldConfig | string)[] = [
    {
      name: 'name',
      validators: [],
      layout: { colSpan: { mobile: 12, tablet: 4, desktop: 4 } },
    },
    {
      name: 'myFavoriteFruit',
      displayName: 'My Favorite Fruit',
      type: 'radio',
      options: ['Apple', 'Banana', 'Orange', 'Mango', 'Pineapple'],
      validators: [],
      layout: { colSpan: { mobile: 12, tablet: 4, desktop: 4 } },
    },
    {
      name: 'myHobbies',
      displayName: 'My Hobbies',
      type: 'checkbox',
      options: ['Reading', 'Traveling', 'Cooking', 'Gaming', 'Sports'],
      validators: [],
      layout: { colSpan: { mobile: 12, tablet: 4, desktop: 4 } },
    },
    {
      name: 'country',
      type: 'select',
      options: ['USA', 'Canada', 'UK', 'Australia', 'Germany'],
      validators: [isNotEmptyValidator],
      layout: { colSpan: { mobile: 12, tablet: 8, desktop: 8 } },
    },
    {
      name: 'age',
      type: 'number',
      validators: [createMinValueValidator(21)],
      layout: { colSpan: { mobile: 12, tablet: 4, desktop: 4 } },
    },
    {
      name: 'email',
      validators: [isEmailValidator],
      layout: { colSpan: 12 },
    },
    {
      name: 'password',
      displayName: 'Password',
      type: 'password',
      hint: 'Must be at least 8 characters long.',
      validators: [createMinLengthValidator(8)],
      layout: { colSpan: { mobile: 12, tablet: 6, desktop: 6 } },
    },
    {
      name: 'confirmPassword',
      displayName: 'Confirm Password',
      type: 'password',
      hint: 'Must match the password entered above.',
      validators: [createMinLengthValidator(8)],
      layout: { colSpan: { mobile: 12, tablet: 6, desktop: 6 } },
    },
    {
      name: 'myFavoriteColor',
      displayName: 'My Favorite Color',
      hint: 'Just type anything you like.',
      validators: [isNotEmptyValidator],
      layout: { colSpan: 12 },
    },
  ];
  formSections: FormSection[] = [
    {
      id: 'identity',
      title: 'Profile',
      description: 'A section can group fields without taking over form state or validation.',
      fields: this.formFields.slice(0, 6),
    },
    {
      id: 'security',
      title: 'Security',
      description: 'Responsive spans are declared next to each field.',
      fields: this.formFields.slice(6),
    },
  ];
  formFields2: (FieldConfig | string)[] = [
    {
      name: 'countryCode',
      validators: [createMinLengthValidator(3)],
      width: '70px',
    },
    {
      name: 'areaCode',
      validators: [],
      width: '60px',
    },
    {
      name: 'phoneNumber',
      validators: [createMinLengthValidator(8)],
      width: '100%',
    },
    {
      name: 'extensionNumber',
      validators: [createMinLengthValidator(3)],
      width: '70px',
    },
  ];

  activity = false;

  protected submitted = false;
}
