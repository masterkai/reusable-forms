import { TestBed } from '@angular/core/testing';
import { provideNativeDateAdapter } from '@angular/material/core';
import { ActivityEditor } from './activity-editor';

describe('Activity editor', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [provideNativeDateAdapter()] });
    const fixture = TestBed.createComponent(ActivityEditor);
    fixture.detectChanges();
    return fixture;
  }
  it('T12 strict dates and times, midnight, overnight, order and leap days', () => {
    const fixture = setup(),
      form = fixture.componentInstance.schedule();
    const valid = {
      date_start: '2024-02-29',
      date_end: '2024-03-01',
      time_start: '23:30',
      time_end: '00:30',
    };
    form.reset(valid);
    fixture.detectChanges();
    expect(form.validate()).toBeTrue();
    expect(form.getValues()['date_start']).toBe('2024-02-29');
    for (const time_start of ['24:00', '09:60', '09:', '9:00']) {
      form.patchValues({ time_start });
      expect(form.submitForm()).toBeFalse();
    }
    form.patchValues({ time_start: '00:00', time_end: '23:59' });
    expect(form.validate()).toBeTrue();
    form.patchValues({ date_start: '2025-02-29', date_end: '2025-03-01' });
    expect(form.validate()).toBeFalse();
    form.patchValues({ date_start: valid.date_end, date_end: valid.date_start });
    expect(form.validate()).toBeFalse();
    form.patchValues({ ...valid, date_start: valid.date_end });
    expect(form.validate()).toBeFalse();
    form.patchValues({ time_end: '' });
    expect(form.validate()).toBeTrue();
  });
  it('T13 incomplete drafts, jump, conditional URL, diff, retry and new baseline', async () => {
    const fixture = setup(),
      editor = fixture.componentInstance;
    const stepper = editor.stepper();
    const basic = editor.basic();
    const schedule = editor.schedule();
    const go = async (index: number) => {
      stepper.selectedIndex = index;
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    editor.advance(0);
    expect(stepper.selectedIndex).toBe(1);
    schedule.patchValues({ note: 'unpublished' });
    editor.saveDraft();
    expect(editor.draft?.['note']).toBe('unpublished');
    editor.advance(1);
    expect(stepper.selectedIndex).toBe(1);
    await go(0);
    basic.patchValues({ mode: 'public' });
    expect(basic.validate()).toBeFalse();
    basic.patchValues({ url: 'address', mode: 'none' });
    expect(basic.getSubmitValues()['url']).toBeUndefined();
    await go(2);
    editor.confirm();
    expect(stepper.selectedIndex).toBe(1);
    expect(schedule.getValues()['note']).toBe('unpublished');
    schedule.patchValues({ date_start: '2026-01-01', date_end: '2026-01-02' });
    await go(2);
    expect(fixture.nativeElement.textContent).toContain('unpublished');
    expect(editor.review()['url']).toBeUndefined();
    editor.confirm();
    expect(stepper.selectedIndex).toBe(0);
    expect(basic.validate()).toBeFalse();
    basic.patchValues({ activity_name: '新名稱' });
    await go(2);
    editor.confirm();
    expect(editor.status).toContain('已儲存');
    expect(editor.changes).toEqual([]);
    basic.reset();
    expect(basic.getValues()['activity_name']).toBe('新名稱');
  });
});
