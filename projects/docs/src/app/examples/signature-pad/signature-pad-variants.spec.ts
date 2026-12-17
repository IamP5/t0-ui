// The demos of the signature pad page, as a reader uses them: a form that takes a signature or a typed
// name, a button that undoes, an image, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { SignaturePadDemo } from '../signature-pad-demo';
import { SignaturePadDisabledDemo } from './disabled-demo';
import { SignaturePadFormDemo } from './form-demo';
import { SignaturePadImageDemo } from './image-demo';
import { SignaturePadInkDemo } from './ink-demo';
import { SignaturePadReadOnlyDemo } from './read-only-demo';
import { SignaturePadUndoDemo } from './undo-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>])[] = [
  ['signature-pad', SignaturePadDemo],
  ['signature-pad-undo', SignaturePadUndoDemo],
  ['signature-pad-image', SignaturePadImageDemo],
  ['signature-pad-form', SignaturePadFormDemo],
  ['signature-pad-read-only', SignaturePadReadOnlyDemo],
  ['signature-pad-ink', SignaturePadInkDemo],
  ['signature-pad-disabled', SignaturePadDisabledDemo],
];

const draw = (user: ReturnType<typeof userEvent.setup>, target = document.querySelector('canvas')!) =>
  user.pointer([{ keys: '[MouseLeft>]', target, coords: { x: 10, y: 10 } }, { target, coords: { x: 40, y: 20 } }, { keys: '[/MouseLeft]' }]);
const said = () => document.querySelector('p[role=status]')!.textContent;
const filled = () => document.querySelector('canvas')!.hasAttribute('data-filled');

describe('signature pad demos', () => {
  // jsdom has no canvas and prints an error for each one asked for.
  beforeEach(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
  afterEach(() => vi.restoreAllMocks());

  it('accepts a typed name, and says what is missing while there is neither', async () => {
    const user = userEvent.setup();
    await render(SignaturePadFormDemo);
    const name = screen.getByRole('textbox', { name: 'Or type your name' });
    const help = () => name.getAttribute('aria-describedby')!.split(' ').map((id) => document.getElementById(id)?.textContent).join('');
    await user.click(screen.getByRole('button', { name: 'Accept the agreement' }));
    expect(help()).toBe('Sign, or type your name.');
    expect(said()).toBe('');
    await user.type(name, 'Robin Marsh');
    expect(name.getAttribute('aria-invalid')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Accept the agreement' }));
    expect(said()).toBe('Signed as Robin Marsh.');
  });

  it('accepts a signature with no typed name', async () => {
    const user = userEvent.setup();
    await render(SignaturePadFormDemo);
    await draw(user);
    await user.click(screen.getByRole('button', { name: 'Accept the agreement' }));
    expect(said()).toBe('Signed by hand.');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    await user.click(screen.getByRole('button', { name: 'Accept the agreement' }));
    // ui-sdk's announcer says the same words to a screen reader, so the error is asked for by its part.
    expect(screen.getByText('Sign, or type your name.', { selector: '[data-slot=field-error]' })).toBeTruthy();
  });

  it('undoes a stroke, and keeps the focus on the button when the pad is empty', async () => {
    const user = userEvent.setup();
    await render(SignaturePadUndoDemo);
    await draw(user);
    await draw(user);
    const undo = screen.getByRole('button', { name: 'Undo the last stroke' });
    undo.focus();
    await user.keyboard('{Enter}');
    expect(filled()).toBe(true);
    await user.keyboard('{Enter}');
    expect([filled(), undo.getAttribute('aria-disabled'), document.activeElement]).toEqual([false, 'true', undo]);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  // The bridge is read once each pad is signed, because no button of an empty pad takes an action.
  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    document.body.append(fixture.nativeElement);
    await draw(userEvent.setup(), fixture.nativeElement.querySelector('canvas'));
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });
});
