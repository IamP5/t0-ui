import { signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { setPlatform } from '@ui-sdk/core/testing';
import { matchesShortcut } from '@ui-sdk/core/shortcuts';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { removeAnnouncers } from '../../../testing/announcers';
import { ShortcutRecorder, ShortcutRecorderKeys, type ShortcutRecorderValueChange } from './shortcut-recorder';

const agent = createAgent();
const imports = [Field, FieldDescription, FieldLabel, ShortcutRecorder, ShortcutRecorderKeys];
const recorder = (attributes = '') => `
  <button t0ShortcutRecorder aria-label="Search" ${attributes}><span t0ShortcutRecorderKeys></span></button>
  <button>After</button>`;
const root = () => document.querySelector<HTMLButtonElement>('[t0ShortcutRecorder]')!;
const keys = () => [...root().querySelectorAll('[data-slot=kbd]')].map((key) => `${key.textContent!.trim()}${key.hasAttribute('data-pressed') ? ' down' : ''}`);
const text = () => root().querySelector('[t0ShortcutRecorderKeys] > :last-child')!.textContent!.trim();
const recording = () => root().hasAttribute('data-recording');
const said = () => [...document.querySelectorAll('[data-ui-sdk-announcer]')].map((region) => region.textContent).join('').trim();

/** A key as the browser sends it, with what Shift and Option type. */
const key = (type: 'keydown' | 'keyup', key: string, code: string, rest: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true, ...rest });
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event;
};

describe('ShortcutRecorder', () => {
  beforeEach(() => setPlatform('apple'));
  afterEach(() => {
    // jsdom names no Apple platform, so this is how every other spec finds it.
    setPlatform('other');
    removeAnnouncers();
  });

  it('records the keys of a press, shows them as held, and sets them', async () => {
    const user = userEvent.setup();
    const value = signal('');
    await render(recorder('[(value)]="value"'), { imports, componentProperties: { value } as never });
    expect([recording(), text()]).toEqual([false, 'Record a shortcut']);
    await user.click(root());
    expect([recording(), text(), document.activeElement]).toEqual([true, 'Press the keys', root()]);
    await user.keyboard('{Meta>}');
    expect(keys()).toEqual(['⌘ down']);
    await user.keyboard('{Shift>}');
    expect(keys()).toEqual(['⇧ down', '⌘ down']);
    await user.keyboard('{k>}');
    expect([value(), recording(), keys()]).toEqual(['mod+shift+k', false, ['⇧ down', '⌘ down', 'K down']]);
    await user.keyboard('{/k}{/Shift}');
    expect(keys()).toEqual(['⇧', '⌘ down', 'K']);
    await user.keyboard('{/Meta}');
    expect(keys()).toEqual(['⇧', '⌘', 'K']);
  });

  it('has a name that ends with its keys, in words', async () => {
    await render(recorder('value="mod+alt+up"'), { imports });
    expect(root()).toHaveAccessibleName('Search Option Command Up Arrow');
  });

  it('shows the keys of the platform', async () => {
    setPlatform('other');
    const user = userEvent.setup();
    await render(recorder('defaultValue="mod+shift+k"'), { imports });
    expect(keys()).toEqual(['Ctrl', 'Shift', 'K']);
    expect(root()).toHaveAccessibleName('Search Control Shift K');
    await user.click(root());
    await user.keyboard('{Control>}{Alt>}{ArrowUp}{/Alt}{/Control}');
    expect(keys()).toEqual(['Ctrl', 'Alt', 'Up']);
  });

  it.each([
    ['Escape', '{Escape}'],
    ['a second press', undefined],
  ])('%s cancels and keeps the shortcut', async (_name, pressed) => {
    const user = userEvent.setup();
    const heard: string[] = [];
    await render(`<div (keydown)="heard.push($event.key)">${recorder('defaultValue="mod+k"')}</div>`, { imports, componentProperties: { heard } as never });
    await user.click(root());
    await (pressed ? user.keyboard(pressed) : user.click(root()));
    expect([recording(), keys(), heard]).toEqual([false, ['⌘', 'K'], []]);
    // The dialog around it hears the next Escape.
    await user.keyboard('{Escape}');
    expect(heard).toEqual(['Escape']);
  });

  it('lets Tab go on, forward and back', async () => {
    const user = userEvent.setup();
    const changes: boolean[] = [];
    await render(`<button>Before</button>${recorder('(recordingChange)="changes.push($event)"')}`, { imports, componentProperties: { changes } as never });
    await user.click(root());
    await user.tab();
    expect([recording(), document.activeElement!.textContent]).toEqual([false, 'After']);
    await user.click(root());
    await user.tab({ shift: true });
    expect([recording(), document.activeElement!.textContent, changes]).toEqual([false, 'Before', [true, false, true, false]]);
  });

  it.each(['Backspace', 'Delete'])('%s clears it, while it records and before', async (name) => {
    const user = userEvent.setup();
    const value = signal('mod+k');
    await render(recorder('[(value)]="value"'), { imports, componentProperties: { value } as never });
    await user.click(root());
    await user.keyboard(`{${name}}`);
    expect([value(), recording(), text()]).toEqual(['', false, 'Record a shortcut']);
    value.set('mod+k');
    await Promise.resolve();
    root().focus();
    await user.keyboard(`{${name}}`);
    expect(value()).toBe('');
  });

  it('records Backspace with a modifier', async () => {
    const user = userEvent.setup();
    const value = signal('');
    await render(recorder('[(value)]="value"'), { imports, componentProperties: { value } as never });
    await user.click(root());
    await user.keyboard('{Meta>}{Backspace}{/Meta}');
    expect(value()).toBe('mod+backspace');
  });

  it('asks for a modifier, and takes a function key or any key when it needs none', async () => {
    const user = userEvent.setup();
    const value = signal('');
    const { rerender } = await render(recorder('[(value)]="value" [requireModifier]="needs"'), { imports, componentProperties: { value, needs: true } as never });
    await user.click(root());
    await user.keyboard('k');
    expect([value(), recording(), text()]).toEqual(['', true, 'Add a modifier key']);
    await user.keyboard('{F5}');
    expect([value(), recording()]).toEqual(['f5', false]);
    await rerender({ componentProperties: { value, needs: false } as never });
    await user.click(root());
    await user.keyboard(' ');
    expect([value(), recording()]).toEqual(['space', false]);
  });

  it.each<[string, KeyboardEventInit & { key: string; code: string }, string]>([
    ['Option and a letter, which types another character', { key: '˚', code: 'KeyK', altKey: true }, 'alt+k'],
    ['a dead key', { key: 'Dead', code: 'KeyE', altKey: true }, 'alt+e'],
    ['Shift and a digit', { key: '!', code: 'Digit1', metaKey: true, shiftKey: true }, 'mod+shift+1'],
    ['Shift and punctuation', { key: '<', code: 'Comma', metaKey: true, shiftKey: true }, 'mod+shift+,'],
    ['the plus sign, which joins the keys', { key: '+', code: 'Equal', metaKey: true, shiftKey: true }, 'mod+shift+='],
    ['a letter of another layout', { key: 'a', code: 'KeyQ', metaKey: true }, 'mod+a'],
    ['a Cyrillic letter', { key: 'л', code: 'KeyK', metaKey: true }, 'mod+k'],
    ['Space', { key: ' ', code: 'Space', ctrlKey: true }, 'ctrl+space'],
    ['every modifier', { key: 'K', code: 'KeyK', metaKey: true, ctrlKey: true, altKey: true, shiftKey: true }, 'mod+ctrl+alt+shift+k'],
  ])('writes %s as a shortcut that the same press runs', async (_name, init, expected) => {
    const value = signal('');
    await render(recorder('[(value)]="value"'), { imports, componentProperties: { value } as never });
    root().click();
    const event = key('keydown', init.key, init.code, init);
    expect([value(), event.defaultPrevented]).toEqual([expected, true]);
    expect(matchesShortcut(event, value())).toBe(true);
  });

  it('ignores a key no shortcut can name, a repeated key and text that is composed', async () => {
    const value = signal('');
    await render(recorder('[(value)]="value"'), { imports, componentProperties: { value } as never });
    root().click();
    key('keydown', 'Unidentified', '', { metaKey: true });
    key('keydown', 'k', 'KeyK', { metaKey: true, repeat: true });
    key('keydown', 'k', 'KeyK', { metaKey: true, isComposing: true });
    expect([value(), recording()]).toEqual(['', true]);
  });

  it('lets the app refuse a shortcut, and goes on recording', async () => {
    const user = userEvent.setup();
    const value = signal('mod+k');
    const reasons: string[] = [];
    const check = (change: ShortcutRecorderValueChange) => {
      reasons.push(`${change.reason} ${change.value}`);
      if (change.value === 'mod+b') change.cancel();
    };
    await render(recorder('[(value)]="value" (beforeValueChange)="check($event)"'), { imports, componentProperties: { value, check } as never });
    await user.click(root());
    await user.keyboard('{Meta>}b{/Meta}');
    expect([value(), recording(), text()]).toEqual(['mod+k', true, 'Press the keys']);
    await user.keyboard('{Meta>}j{/Meta}');
    expect([value(), recording(), reasons]).toEqual(['mod+j', false, ['record mod+b', 'record mod+j']]);
  });

  it('keeps the value of an app that does not take the new one', async () => {
    const user = userEvent.setup();
    await render(recorder('[value]="\'mod+k\'"'), { imports });
    await user.click(root());
    await user.keyboard('{Meta>}j{/Meta}');
    expect([recording(), keys()]).toEqual([false, ['⌘', 'K']]);
    await new Promise((done) => setTimeout(done, 300));
    expect(said()).not.toContain('Shortcut set');
  });

  it('reads a new value aloud once an app that saves it first has set it', async () => {
    const user = userEvent.setup();
    const value = signal('mod+k');
    const { fixture } = await render(recorder('[value]="value()"'), { imports, componentProperties: { value } });
    await user.click(root());
    await user.keyboard('{Meta>}j{/Meta}');
    await fixture.whenStable();
    expect(said()).not.toContain('Shortcut set');
    value.set('mod+j');
    await vi.waitFor(() => expect(said()).toBe('Shortcut set to Command J.'));
  });

  it('reads aloud what happens', async () => {
    const user = userEvent.setup();
    await render(recorder(), { imports });
    await user.click(root());
    await vi.waitFor(() => expect(said()).toBe('Recording. Press the keys, or Escape to cancel.'));
    await user.keyboard('k');
    await vi.waitFor(() => expect(said()).toBe('Add a modifier key'));
    await user.keyboard('{Meta>}{Shift>}k{/Shift}{/Meta}');
    await vi.waitFor(() => expect(said()).toBe('Shortcut set to Shift Command K.'));
    await user.click(root());
    await user.keyboard('{Escape}');
    await vi.waitFor(() => expect(said()).toBe('Recording canceled.'));
    await user.keyboard('{Backspace}');
    await vi.waitFor(() => expect(said()).toBe('Shortcut cleared.'));
  });

  it('takes other texts', async () => {
    const user = userEvent.setup();
    const messages = { prompt: 'Drücke die Tasten', recorded: (names: string) => `Neu: ${names}` };
    await render(recorder('[messages]="messages" placeholder="Keine"'), { imports, componentProperties: { messages } as never });
    expect(text()).toBe('Keine');
    await user.click(root());
    expect(text()).toBe('Drücke die Tasten');
    await user.keyboard('{Meta>}k{/Meta}');
    await vi.waitFor(() => expect(said()).toBe('Neu: Command K'));
  });

  it('takes its label, its description and its disabled state from a field', async () => {
    const user = userEvent.setup();
    const { rerender } = await render(
      `<div t0Field [disabled]="disabled"><label t0FieldLabel>Search</label>
       <button t0ShortcutRecorder defaultValue="mod+k"><span t0ShortcutRecorderKeys></span></button><p t0FieldDescription>Help</p></div>`,
      { imports, componentProperties: { disabled: false } as never },
    );
    expect(root()).toHaveAccessibleName('Search Command K');
    expect(root()).toHaveAccessibleDescription('Help');
    await user.click(root());
    expect(recording()).toBe(true);
    await rerender({ componentProperties: { disabled: true } as never });
    expect([root().disabled, recording()]).toEqual([true, false]);
  });

  it('starts, stops and clears from the app', async () => {
    const user = userEvent.setup();
    await render(
      `${recorder('#r="t0ShortcutRecorder" defaultValue="mod+k"')}<button (click)="r.start()">Start</button><button (click)="r.stop()">Stop</button><button (click)="r.clear()">Clear</button>`,
      { imports },
    );
    await user.click(screen.getByText('Start'));
    expect([recording(), document.activeElement]).toEqual([true, root()]);
    await user.click(screen.getByText('Stop'));
    expect([recording(), keys()]).toEqual([false, ['⌘', 'K']]);
    await user.click(screen.getByText('Clear'));
    expect(text()).toBe('Record a shortcut');
  });

  it('does not send a form, and leaves Enter and Space as a way to press it', async () => {
    const user = userEvent.setup();
    let sent = 0;
    await render(`<form (submit)="send($event)">${recorder()}</form>`, {
      imports,
      componentProperties: { send: (event: Event) => (event.preventDefault(), sent++) } as never,
    });
    root().focus();
    await user.keyboard('{Enter}');
    expect(recording()).toBe(true);
    await user.keyboard('{Escape} ');
    expect([recording(), sent]).toEqual([true, 0]);
  });

  it('works in a reactive form through its value', async () => {
    const control = new FormControl('mod+k', { nonNullable: true });
    const user = userEvent.setup();
    await render(recorder('[value]="control.value" (valueChange)="control.setValue($event)" (touch)="control.markAsTouched()"'), {
      imports: [...imports, ReactiveFormsModule],
      componentProperties: { control } as never,
    });
    await user.click(root());
    await user.keyboard('{Meta>}j{/Meta}');
    await user.tab();
    expect([control.value, control.touched]).toEqual(['mod+j', true]);
  });

  it('an agent sets and clears it, and hears when a text is no shortcut', async () => {
    const value = signal('');
    await render(recorder('[(value)]="value"'), { imports, componentProperties: { value } as never });
    const entry = () => agent.snapshot().find(({ component }) => component === 'shortcut-recorder')!;
    expect(entry().label).toContain('Search');
    expect(entry().actions).toEqual(expect.arrayContaining(['setValue', 'clear']));
    const act = (action: string, ...args: unknown[]) => agent.act({ steps: [{ ref: entry().ref, action, args }] });
    expect((await act('setValue', 'Shift+mod+K')).ok).toBe(true);
    expect(value()).toBe('mod+shift+k');
    expect((await act('setValue', 'mod k')).ok).toBe(false);
    expect((await act('clear')).ok).toBe(true);
    expect(value()).toBe('');
  });
});
