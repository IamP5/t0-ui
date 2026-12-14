import {
  Component,
  Directive,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { useFieldControl } from '@ui-sdk/angular/field';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { useShortcutHint } from '@ui-sdk/angular/shortcuts';
import { announce, createChange, definePrimitive, isComposing, prepareAnnouncements, type ChangeDetails } from '@ui-sdk/core';
import { ariaKeyshortcuts, formatShortcut, matchesShortcut } from '@ui-sdk/core/shortcuts';
import type { ClassValue } from 'clsx';
import { Kbd, KbdGroup } from '@/components/ui/kbd/kbd';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

export type ShortcutRecorderValueChangeReason = 'record' | 'clear-press' | 'imperative';
export type ShortcutRecorderRecordingChangeReason = 'trigger-press' | 'record' | 'clear-press' | 'escape-key' | 'focus-out' | 'imperative';
/** What `(beforeValueChange)` emits: the shortcut about to be set, why, and `cancel()` to refuse it and go on recording. */
export type ShortcutRecorderValueChange = ChangeDetails<ShortcutRecorderValueChangeReason> & { value: string };

/** The texts of the recorder. The second half is only read aloud. */
export interface ShortcutRecorderMessages {
  /** Shown while it records and no key is down. */
  prompt: string;
  /** Shown after a key without a modifier, and read aloud. */
  modifier: string;
  recording: string;
  recorded: (keys: string) => string;
  cleared: string;
  canceled: string;
}

const MESSAGES: ShortcutRecorderMessages = {
  prompt: 'Press the keys',
  modifier: 'Add a modifier key',
  recording: 'Recording. Press the keys, or Escape to cancel.',
  recorded: (keys) => `Shortcut set to ${keys}.`,
  cleared: 'Shortcut cleared.',
  canceled: 'Recording canceled.',
};

interface ShortcutRecorderState {
  value: string;
  recording: boolean;
  /** The keys that are down now, as a shortcut names them. After a recording, until they go up. */
  held: readonly string[];
  /** The last key came without a modifier. */
  refused: boolean;
  disabled: boolean;
}

interface ShortcutRecorderOptions {
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  requireModifier?: boolean;
  onValueChange?: (value: string, details: ChangeDetails<ShortcutRecorderValueChangeReason>) => void;
  onRecordingChange?: (recording: boolean, details: ChangeDetails<ShortcutRecorderRecordingChangeReason>) => void;
  /** Something a screen reader cannot see happened. */
  onNotice?: (notice: 'recording' | 'modifier' | 'recorded' | 'cleared' | 'canceled') => void;
}

const apple = () => ariaKeyshortcuts('mod') === 'Meta';

/** The modifiers that are down, in the order ui-sdk writes them. */
function modifiersOf({ altKey, ctrlKey, metaKey, shiftKey }: KeyboardEvent): string[] {
  const down: [string, boolean][] = apple()
    ? [['mod', metaKey], ['ctrl', ctrlKey], ['alt', altKey], ['shift', shiftKey]]
    : [['mod', ctrlKey], ['meta', metaKey], ['alt', altKey], ['shift', shiftKey]];
  return down.filter(([, pressed]) => pressed).map(([name]) => name);
}

const NAMED: Readonly<Record<string, string>> = {
  ' ': 'space',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'enter',
  Escape: 'escape',
  Backspace: 'backspace',
  Delete: 'delete',
  Home: 'home',
  End: 'end',
  PageUp: 'pageup',
  PageDown: 'pagedown',
};
const PUNCTUATION: Readonly<Record<string, string>> = {
  Comma: ',',
  Period: '.',
  Slash: '/',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
  Backslash: '\\',
};

/**
 * The key as a shortcut names it. Shift and Option type another character, so then it is the key
 * itself that counts: Option+K is `alt+k` and not `alt+˚`.
 */
function keyOf(event: KeyboardEvent): string | undefined {
  const { altKey, code, key, shiftKey } = event;
  if (NAMED[key]) return NAMED[key];
  if (/^F\d{1,2}$/.test(key) || /^[a-z\d]$/i.test(key)) return key.toLowerCase();
  const physical = /^(?:Key|Digit)(.)$/.exec(code)?.[1];
  if (physical) return physical.toLowerCase();
  if ((altKey || shiftKey) && PUNCTUATION[code]) return PUNCTUATION[code];
  // A shortcut is written with `+` between its keys.
  return key.length === 1 && key !== '+' ? key.toLowerCase() : undefined;
}

const MODIFIERS = ['mod', 'ctrl', 'meta', 'alt', 'shift'];

/** A shortcut with one key and its modifiers in order. */
function normalize(shortcut: string): string {
  const keys = shortcut.trim().toLowerCase().split('+');
  const key = keys.pop()!;
  if (!key || /\s/.test(shortcut.trim()) || MODIFIERS.includes(key) || keys.some((name) => !MODIFIERS.includes(name))) {
    throw new Error(`"${shortcut}" is no shortcut. Write the modifiers (${MODIFIERS.join(', ')}) and one key, as in "mod+shift+k".`);
  }
  return [...MODIFIERS.filter((name) => keys.includes(name)), key].join('+');
}

// ui-sdk runs and formats shortcuts, and ships no part that records one. The value is a shortcut of
// ui-sdk, such as `mod+shift+k`.
export const shortcutRecorder = definePrimitive({
  name: 'shortcut-recorder',
  options: {
    value: 'string',
    defaultValue: 'string',
    disabled: 'boolean',
    requireModifier: 'boolean',
    onValueChange: 'callback',
    onRecordingChange: 'callback',
    onNotice: 'callback',
  },
  controlled: ['value'],
  formField: true,
  state: (options: ShortcutRecorderOptions): ShortcutRecorderState => ({
    value: options.value ?? options.defaultValue ?? '',
    recording: false,
    held: [],
    refused: false,
    disabled: options.disabled ?? false,
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    disabled: options.disabled ?? false,
  }),
  api: (context) => {
    const change = createChange(context);
    const { options, store } = context;
    const notice = (kind: Parameters<NonNullable<ShortcutRecorderOptions['onNotice']>>[0]) => options().onNotice?.(kind);
    /** The keys that were pressed for the recorder and are still down. Nothing else hears them. */
    const taken = new Set<string>();
    /** The key of the combination that is down, beside its modifiers. */
    let down: { readonly code: string; readonly name: string } | undefined;

    const take = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };
    const release = () => {
      taken.clear();
      down = undefined;
      store.set({ held: [] });
    };
    const end = (reason: ShortcutRecorderRecordingChangeReason, event?: Event) => {
      if (!store.get().recording || !change('recording', false, { reason, event })) return false;
      store.set({ refused: false });
      // The keys of a shortcut stay pressed until they go up.
      if (reason !== 'record') store.set({ held: [] });
      return true;
    };
    const start = (event?: Event) => {
      const { disabled, recording } = store.get();
      if (disabled || recording || !change('recording', true, { reason: event ? 'trigger-press' : 'imperative', event })) return false;
      store.set({ held: [], refused: false });
      // Safari gives a button no focus when it is pressed, and then the keys go elsewhere.
      context.element('root')?.focus({ preventScroll: true });
      notice('recording');
      return true;
    };
    const stop = (event?: Event, reason: 'trigger-press' | 'escape-key' | 'imperative' = 'imperative') => {
      if (!end(reason, event)) return false;
      notice('canceled');
      return true;
    };
    const clear = (event?: Event) => {
      const reason = event ? 'clear-press' : 'imperative';
      const { disabled, value } = store.get();
      if (disabled || (value && !change('value', '', { reason, event }))) return false;
      end(reason, event);
      if (value) notice('cleared');
      return true;
    };
    const record = (event: KeyboardEvent, name: string) => {
      const keys = [...modifiersOf(event), name];
      const bare = !keys.some((key) => key !== 'shift' && MODIFIERS.includes(key));
      if (bare && options().requireModifier !== false && !/^f\d+$/.test(name)) {
        store.set({ refused: true });
        return notice('modifier');
      }
      store.set({ refused: false });
      const value = keys.join('+');
      if (value !== store.get().value && !change('value', value, { reason: 'record', event })) return;
      if (end('record', event)) notice('recorded');
    };

    return {
      start,
      stop,
      clear,
      press: (event?: Event) => void (store.get().recording ? stop(event, 'trigger-press') : start(event)),
      setValue(shortcut: string) {
        const value = shortcut ? normalize(shortcut) : '';
        if (!store.get().disabled) change('value', value, { reason: 'imperative' });
      },
      keydown(event: KeyboardEvent) {
        // Focus leaves with Tab, and that ends the recording.
        if (event.key === 'Tab' || isComposing(event)) return;
        const { recording, value } = store.get();
        if (event.repeat) {
          if (recording || taken.has(event.code)) take(event);
          return;
        }
        const bare = !modifiersOf(event).length;
        const clears = bare && (event.key === 'Backspace' || event.key === 'Delete');
        if (!recording && !(clears && value)) return;
        take(event);
        taken.add(event.code);
        if (clears) return void clear(event);
        if (bare && event.key === 'Escape') return void stop(event, 'escape-key');
        const name = keyOf(event);
        const known = name !== undefined && matchesShortcut(event, [...modifiersOf(event), name].join('+'));
        down = known ? { code: event.code, name } : undefined;
        store.set({ held: [...modifiersOf(event), ...(down ? [down.name] : [])] });
        if (known) record(event, name);
      },
      keyup(event: KeyboardEvent) {
        if (!store.get().recording && !taken.size) return;
        // Firefox presses a button when Space goes up.
        if (event.key !== 'Tab') take(event);
        taken.delete(event.code);
        // macOS sends no keyup for a key that goes up while Command is down.
        if (event.key === 'Meta') taken.clear();
        if (down && !taken.has(down.code)) down = undefined;
        const { held } = store.get();
        const still = [...modifiersOf(event), ...(down ? [down.name] : [])];
        store.set({ held: held.filter((key) => still.includes(key)) });
      },
      focusout(event: FocusEvent, el: HTMLElement | undefined) {
        // With another window in front, no keyup comes. The button has focus again when the window does.
        release();
        if (el?.ownerDocument.hasFocus()) end('focus-out', event);
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      state: (state) => state,
      attrs: (state, part) => ({
        id: part.id,
        type: 'button',
        disabled: state.disabled ? '' : undefined,
        'data-disabled': state.disabled ? '' : undefined,
        'data-recording': state.recording ? '' : undefined,
        'data-filled': state.value ? '' : undefined,
      }),
      press: ({ api }, event) => api.press(event),
      on: {
        keydown: (event, { api }) => api.keydown(event),
        keyup: (event, { api }) => api.keyup(event),
        focusout: (event, { api, el }) => api.focusout(event, el),
        // A press that cancels the recording would take the focus away first in Safari.
        mousedown: (event, { store }) => store.get().recording && event.preventDefault(),
      },
      bind: (el) => prepareAnnouncements(el.ownerDocument),
    }),
  }),
  agent: { actions: ['setValue', 'clear'] },
});

const isolated = /[⁦⁩]/g;
const APPLE_ORDER = ['Control', 'Alt', 'Shift', 'Meta'];
const ARROWS: Readonly<Record<string, string>> = { ArrowUp: 'Up Arrow', ArrowDown: 'Down Arrow', ArrowLeft: 'Left Arrow', ArrowRight: 'Right Arrow' };

/** The names of the keys as `aria-keyshortcuts` has them, in the order people of the platform write them. */
function keysOf(shortcut: string, onApple: boolean): string[] {
  const keys = ariaKeyshortcuts(shortcut, onApple).split(' ')[0]!.split('+').filter(Boolean);
  const rank = (key: string) => (APPLE_ORDER.indexOf(key) + 1 || APPLE_ORDER.length + 1);
  return onApple ? keys.sort((a, b) => rank(a) - rank(b)) : keys;
}

/** A screen reader reads `⌘` in its own way, or not at all. */
const spoken = (keys: readonly string[], onApple: boolean) =>
  keys.map((key) => (onApple ? { Meta: 'Command', Alt: 'Option' }[key] : undefined) ?? ARROWS[key] ?? key).join(' ');

@Directive({
  selector: 'button[t0ShortcutRecorder]',
  exportAs: 't0ShortcutRecorder',
  hostDirectives: [{ directive: FormTouch, outputs: ['touch'] }],
  host: { '[class]': 'classes()' },
})
export class ShortcutRecorder {
  /** A shortcut of ui-sdk, such as `mod+shift+k`, or an empty string. */
  readonly value = input<string>();
  readonly defaultValue = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Records a key only with Command, Control, Option or Alt, or a function key alone. */
  readonly requireModifier = input(true, { transform: booleanAttribute });
  /** Shown while there is no shortcut. */
  readonly placeholder = input('Record a shortcut');
  /** Replaces the texts it shows and reads aloud while it records. */
  readonly messages = input<Partial<ShortcutRecorderMessages>>({});
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly valueChange = output<string>();
  readonly beforeValueChange = output<ShortcutRecorderValueChange>();
  readonly recordingChange = output<boolean>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #field = useFieldControl();
  /** What a new value will be announced as. An app that holds the value may not take it, or take it later. */
  readonly #news = signal<{ readonly value: string; readonly text: string } | undefined>(undefined);
  readonly handle = usePrimitive(shortcutRecorder, () => ({
    value: this.value(),
    defaultValue: this.defaultValue(),
    disabled: this.disabled() || (this.#field?.disabled() ?? false),
    requireModifier: this.requireModifier(),
    onValueChange: (value, details) => {
      this.beforeValueChange.emit({ ...details, value });
      if (!details.canceled) this.valueChange.emit(value);
    },
    onRecordingChange: (recording) => this.recordingChange.emit(recording),
    onNotice: (notice) => {
      const message = this.texts()[notice];
      const value = notice === 'recorded' ? this.handle.instance.get().held.join('+') : '';
      const text = typeof message === 'string' ? message : message(spoken(keysOf(value, apple()), apple()));
      const sets = notice === 'recorded' || notice === 'cleared';
      this.#news.set(sets ? { value, text } : undefined);
      if (!sets) this.#say(text);
    },
  }));
  /** `value`, `recording`, `held`, `refused` and `disabled`. */
  readonly state = usePart(this.handle, 'root', undefined, {
    joined: this.#field && {
      part: this.#field.joined.part,
      // The label of the field, and then the keys.
      merge: (own, control) => {
        const merged = this.#field!.joined.merge(own, control);
        const label = merged['aria-labelledby'];
        return label ? { ...merged, 'aria-labelledby': `${label} ${this.keysId}` } : merged;
      },
    },
  }).state;

  readonly texts = computed(() => ({ ...MESSAGES, ...this.messages() }));

  protected readonly classes = computed(() =>
    override(
      'cn-shortcut-recorder flex w-full min-w-0 items-center gap-2 text-start duration-motion-effects ease-motion-effects outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50',
      this.userClass(),
    ),
  );

  constructor() {
    effect(() => {
      const { disabled, recording } = this.state();
      if (disabled && recording) untracked(() => this.stop());
    });
    effect(() => {
      const news = this.#news();
      if (!news || this.state().value !== news.value) return;
      this.#news.set(undefined);
      untracked(() => this.#say(news.text));
    });
    // The name is the `aria-label` or the `aria-labelledby`, and then the keys.
    afterNextRender(() => {
      const name = this.#host.getAttribute('aria-labelledby') ?? (this.#host.hasAttribute('aria-label') ? this.#host.id : null);
      if (name && !name.includes(this.keysId)) this.#host.setAttribute('aria-labelledby', `${name} ${this.keysId}`);
    });
  }

  get keysId(): string {
    return `${this.handle.instance.id}-keys`;
  }

  start(): void {
    this.handle.api.start();
  }

  stop(): void {
    this.handle.api.stop();
  }

  clear(): void {
    this.handle.api.clear();
  }

  #say(text: string): void {
    announce(text, { doc: this.#host.ownerDocument });
  }
}

@Component({
  selector: '[t0ShortcutRecorderKeys]',
  imports: [Kbd, KbdGroup],
  host: { 'data-slot': 'shortcut-recorder-keys', '[id]': 'root.keysId', '[class]': 'classes()' },
  template: `
    <span class="sr-only">{{ name() }}</span>
    @if (keys().length) {
      <kbd t0KbdGroup aria-hidden="true" dir="ltr" translate="no">
        @for (key of keys(); track key.name) {
          <kbd t0Kbd [pressed]="key.pressed">{{ key.label }}</kbd>
        }
      </kbd>
    } @else {
      <span aria-hidden="true" class="truncate">{{ text() }}</span>
    }
  `,
})
export class ShortcutRecorderKeys {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly root = inject(ShortcutRecorder);
  // The server and the first render have one platform, and the page has its own after that.
  readonly #modifier = useShortcutHint('mod').ariaKeyshortcuts;
  readonly #apple = computed(() => this.#modifier() === 'Meta');

  protected readonly keys = computed(() => {
    const { held, recording, value } = this.root.state();
    const pressed = keysOf(held.join('+'), this.#apple());
    return (recording ? pressed : keysOf(value, this.#apple())).map((name) => ({
      name,
      label: formatShortcut(name, this.#apple()).replace(isolated, ''),
      pressed: pressed.includes(name),
    }));
  });
  /** The shortcut that is set. What happens while it records is announced, and does not change the name of the button. */
  protected readonly name = computed(() => spoken(keysOf(this.root.state().value, this.#apple()), this.#apple()) || this.root.placeholder());
  protected readonly text = computed(() => {
    const { recording, refused } = this.root.state();
    const { modifier, prompt } = this.root.texts();
    return recording ? (refused ? modifier : prompt) : this.root.placeholder();
  });

  protected readonly classes = computed(() => override('cn-shortcut-recorder-keys flex min-w-0 flex-1 items-center', this.userClass()));
}
