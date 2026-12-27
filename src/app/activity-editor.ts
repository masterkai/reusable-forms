import { Component, afterNextRender, inject, Injector, viewChild } from '@angular/core';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatButtonModule } from '@angular/material/button';
import {
  UltimateForm,
  FieldConfig,
  FormValues,
  MultiFieldValidator,
  ValidateOn,
} from 'ultimate-form';

export const scheduleRules: MultiFieldValidator[] = [
  {
    fieldsInvolved: ['date_start', 'date_end'],
    errorMessage: '結束日期不得早於開始日期',
    checkFn: (v: FormValues) =>
      !v['date_start'] || !v['date_end'] || v['date_end'] >= v['date_start'],
  },
  {
    fieldsInvolved: ['date_start', 'date_end', 'time_start', 'time_end'],
    errorMessage: '同日的結束時間不得早於開始時間',
    checkFn: (v: FormValues) =>
      !v['date_start'] ||
      v['date_start'] !== v['date_end'] ||
      !v['time_start'] ||
      !v['time_end'] ||
      v['time_end'] >= v['time_start'],
  },
];

class DemoService {
  private first = true;
  save(_changes: FormValues) {
    if (this.first) {
      this.first = false;
      return { activity_name: ['模擬儲存失敗，請修改活動名稱再試一次。'] };
    }
    return null;
  }
}
@Component({
  selector: 'app-activity-editor',
  imports: [UltimateForm, MatStepperModule, MatButtonModule],
  templateUrl: './activity-editor.html',
  styleUrl: './activity-editor.css',
})
export class ActivityEditor {
  readonly basic = viewChild.required<UltimateForm>('basic');
  readonly schedule = viewChild.required<UltimateForm>('schedule');
  readonly stepper = viewChild.required(MatStepper);
  readonly change = ValidateOn.Change;
  readonly rules = scheduleRules;
  readonly fields: FieldConfig[] = [
    { name: 'product_id', displayName: '活動代號', readonly: true },
    { name: 'activity_name', displayName: '活動名稱', required: true },
    { name: 'place', displayName: '地點', hint: '可留空' },
    {
      name: 'mode',
      displayName: '報名方式',
      type: 'select',
      required: true,
      options: [
        { value: 'public', label: '公開報名' },
        { value: 'none', label: '無招生' },
      ],
    },
    {
      name: 'url',
      displayName: '報名網址',
      visibleWhen: (v) => v['mode'] === 'public',
      requiredWhen: (v) => v['mode'] === 'public',
    },
  ];
  readonly dates: FieldConfig[] = [
    { name: 'date_start', displayName: '開始日期', type: 'date', required: true },
    { name: 'date_end', displayName: '結束日期', type: 'date', required: true },
    { name: 'time_start', displayName: '開始時間', type: 'time' },
    { name: 'time_end', displayName: '結束時間', type: 'time' },
    { name: 'note', displayName: '備註', type: 'textarea', rows: 4 },
  ];
  readonly initial = {
    product_id: 'DEMO-001',
    activity_name: '活動測試',
    place: '',
    mode: 'none',
    url: '',
  };
  private baseline: FormValues = {
    ...this.initial,
    date_start: '',
    date_end: '',
    time_start: '',
    time_end: '',
    note: '',
  };
  private service = new DemoService();
  draft?: FormValues;
  status = '';
  changes: { name: string; label: string; before: string; after: string }[] = [];
  saveDraft() {
    this.draft = { ...this.basic().getValues(), ...this.schedule().getValues() };
    this.status = '已暫存於本頁，重新整理後會清除。';
  }
  advance(step: number) {
    const form = step === 0 ? this.basic() : this.schedule();
    if (!form.validate()) {
      form.focusFirstInvalid();
      return;
    }
    this.stepper().next();
  }
  review() {
    const data = { ...this.basic().getSubmitValues(), ...this.schedule().getSubmitValues() };
    this.changes = [...this.fields, ...this.dates]
      .filter(
        (f) => !f.readonly && Object.hasOwn(data, f.name) && this.baseline[f.name] !== data[f.name],
      )
      .map((f) => {
        const label = (value: string) => {
          const option = f.options?.find((o) => typeof o !== 'string' && o.value === value);
          return typeof option === 'object' ? option.label : value;
        };
        return {
          name: f.name,
          label: f.displayName!,
          before: label(String(this.baseline[f.name])),
          after: label(String(data[f.name])),
        };
      });
    return Object.fromEntries(this.changes.map((c) => [c.name, data[c.name]]));
  }
  private injector = inject(Injector);
  private invalid(index: number) {
    this.stepper().selectedIndex = index;
    this.status = '請修正表單中的錯誤。';
    // Wait until the selected panel is visible and no longer inert.
    afterNextRender(
      () => {
        if (this.stepper().selectedIndex === index)
          [this.basic(), this.schedule()][index].focusFirstInvalid();
      },
      { injector: this.injector },
    );
  }
  confirm() {
    const invalid = [this.basic(), this.schedule()].map((f) => f.validate()).indexOf(false);
    if (invalid >= 0) return this.invalid(invalid);
    const patch = this.review();
    const errors = this.service.save(patch);
    if (errors) {
      this.basic().setServerErrors(errors);
      return this.invalid(0);
    }
    this.baseline = { ...this.baseline, ...patch };
    this.basic().reset(this.basic().getValues());
    this.schedule().reset(this.schedule().getValues());
    this.draft = undefined;
    this.review();
    this.status = '已儲存變更（模擬）。';
  }
}
