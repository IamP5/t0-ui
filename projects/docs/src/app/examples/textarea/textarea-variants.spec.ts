// The variant demos of the textarea page, as a reader sees them: each textarea with the name its label
// gives it, the state each demo shows, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { TextareaAutoResizeDemo } from './auto-resize-demo';
import { TextareaButtonDemo } from './button-demo';
import { TextareaDisabledDemo } from './disabled-demo';
import { TextareaFieldDemo } from './field-demo';
import { TextareaInvalidDemo } from './invalid-demo';
import { TextareaLeadDemo } from './lead-demo';
import { TextareaRtlDemo } from './rtl-demo';

// Every demo with the accessible name of each of its textareas, and the names of its buttons.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, textareas: readonly string[], buttons: readonly string[]])[] = [
  ['textarea-lead', TextareaLeadDemo, ['Message'], []],
  ['textarea-field', TextareaFieldDemo, ['Message'], []],
  ['textarea-disabled', TextareaDisabledDemo, ['Message'], []],
  ['textarea-invalid', TextareaInvalidDemo, ['Message'], []],
  ['textarea-button', TextareaButtonDemo, ['Your message'], ['Send message']],
  ['textarea-auto-resize', TextareaAutoResizeDemo, ['Delivery notes'], []],
  ['textarea-rtl', TextareaRtlDemo, ['التعليقات'], []],
];

const textareasOf = (container: Element): HTMLTextAreaElement[] => [...container.querySelectorAll('textarea')];
const nameOf = (textarea: HTMLTextAreaElement): string =>
  (textarea.getAttribute('aria-label') ?? [...(textarea.labels ?? [])].map((label) => label.textContent).join(' ')).replace(/\s+/g, ' ').trim();
const fieldOf = (container: Element): Element => container.querySelector('[data-slot=field]')!;
const descriptionOf = (textarea: HTMLTextAreaElement): string =>
  (textarea.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => textarea.ownerDocument.getElementById(id)?.textContent ?? '')
    .join(' ')
    .trim();

describe('textarea variant demos', () => {
  it.each(DEMOS)('%s draws its textareas with their names, and its buttons', async (_key, demo, textareas, buttons) => {
    const { container } = await render(demo);
    expect(textareasOf(container).map(nameOf)).toEqual(textareas);
    expect([...container.querySelectorAll('button')].map((button) => button.textContent!.trim())).toEqual(buttons);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
    } finally {
      fixture.destroy();
    }
  });

  it('takes typing in the lead demo, a new line included', async () => {
    const user = userEvent.setup();
    const { container } = await render(TextareaLeadDemo);
    const textarea = within(container as HTMLElement).getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement;
    await user.type(textarea, 'Hello{Enter}there');
    expect(textarea.value).toBe('Hello\nthere');
  });

  it('focuses the textarea from its label in the field demo, and describes it', async () => {
    const user = userEvent.setup();
    const { container } = await render(TextareaFieldDemo);
    const view = within(container as HTMLElement);
    const textarea = view.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement;
    await user.click(view.getByText('Message'));
    expect(textarea.ownerDocument.activeElement).toBe(textarea);
    expect(descriptionOf(textarea)).toContain('Enter your message below.');
  });

  it('disables the textarea of the disabled field and marks the field', async () => {
    const { container } = await render(TextareaDisabledDemo);
    expect(textareasOf(container)[0].disabled).toBe(true);
    expect(fieldOf(container).hasAttribute('data-disabled')).toBe(true);
  });

  it('marks the textarea of the invalid field aria-invalid and the field data-invalid', async () => {
    const { container } = await render(TextareaInvalidDemo);
    const textarea = textareasOf(container)[0];
    expect(textarea.getAttribute('aria-invalid')).toBe('true');
    expect(fieldOf(container).hasAttribute('data-invalid')).toBe(true);
    expect(descriptionOf(textarea)).toContain('Please enter a valid message.');
  });

  it('draws the textarea of the button demo above its button', async () => {
    const { container } = await render(TextareaButtonDemo);
    const view = within(container as HTMLElement);
    const textarea = view.getByRole('textbox', { name: 'Your message' });
    const button = view.getByRole('button', { name: 'Send message' });
    expect(textarea.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('draws the RTL demo right to left in Arabic, four rows tall', async () => {
    const { container } = await render(TextareaRtlDemo);
    expect(fieldOf(container).getAttribute('dir')).toBe('rtl');
    const textarea = textareasOf(container)[0];
    expect(textarea.getAttribute('dir')).toBe('rtl');
    expect(textarea.rows).toBe(4);
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(TextareaRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    expect(fieldOf(container).getAttribute('dir')).toBe('rtl');
    expect(nameOf(textareasOf(container)[0])).toBe('משוב');

    preview.language.set('en');
    fixture.detectChanges();
    expect(fieldOf(container).getAttribute('dir')).toBe('ltr');
    expect(nameOf(textareasOf(container)[0])).toBe('Feedback');
  });
});
