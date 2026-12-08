// The lead demo of the Signal Forms guide: the bug report form it builds. Submitting it empty shows every
// error, and submitting it filled in runs the action and clears the errors.
import '../../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { render, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { SignalFormsBugReportDemo } from './bug-report-demo';

describe('signal forms guide demo', () => {
  const bridge = probeBridge();

  it('is agent-ready', async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(SignalFormsBugReportDemo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, 'signal-forms-bug-report');
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries > 0).toBe(true);
    } finally {
      fixture.destroy();
    }
  });

  it('names its two controls after their labels and shows no error at first', async () => {
    const { container } = await render(SignalFormsBugReportDemo);
    const view = within(container);
    expect(view.getByRole('textbox', { name: 'Bug Title' }).tagName).toBe('INPUT');
    expect(view.getByRole('textbox', { name: 'Description' }).tagName).toBe('TEXTAREA');
    expect(container.querySelectorAll('[data-slot="field-error"]:not([hidden])')).toHaveLength(0);
  });

  it('shows the errors on an empty submit, and runs the action once both fields are valid', async () => {
    const user = userEvent.setup();
    const { container, fixture } = await render(SignalFormsBugReportDemo);
    const view = within(container);
    await user.click(view.getByRole('button', { name: 'Submit' }));
    await fixture.whenStable();
    expect(container.textContent).toContain('Bug title is required.');
    expect(container.textContent).toContain('Description is required.');
    expect(fixture.componentInstance.submitted()).toBeNull();

    await user.type(view.getByRole('textbox', { name: 'Bug Title' }), 'Login fails');
    await user.type(view.getByRole('textbox', { name: 'Description' }), 'The login button does nothing on mobile.');
    await user.click(view.getByRole('button', { name: 'Submit' }));
    await fixture.whenStable();
    expect(fixture.componentInstance.submitted()).toEqual({ title: 'Login fails', description: 'The login button does nothing on mobile.' });
    expect(container.textContent).not.toContain('is required.');
  });
});
