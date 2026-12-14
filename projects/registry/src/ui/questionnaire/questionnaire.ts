import {
  Component,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Checkbox as CheckboxPrimitive } from '@ui-sdk/angular/checkbox';
import { Input as InputPrimitive } from '@ui-sdk/angular/input';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { Progress as ProgressPrimitive } from '@ui-sdk/angular/progress';
import { Radio as RadioPrimitive, RadioGroup as RadioGroupPrimitive } from '@ui-sdk/angular/radio';
import {
  checkedAttrs,
  createChange,
  definePrimitive,
  dispatch,
  elements,
  idPart,
  isRTL,
  type ChangeDetails,
} from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { AutoSize } from '@/lib/auto-size';
import { FormTouch } from '@/lib/form-touch';
import { cn, override } from '@/lib/utils';

export type QuestionnaireShortcuts = 'letters' | 'numbers';
export type QuestionnaireItemStatus = 'unanswered' | 'answered' | 'skipped';
export type QuestionnaireItemChangeReason =
  | 'next-press'
  | 'previous-press'
  | 'skip-press'
  | 'submit-press'
  | 'arrow-key'
  | 'enter-key'
  | 'form-submit'
  | 'validation'
  | 'reset'
  | 'imperative';
export type QuestionnaireItemChange = ChangeDetails<QuestionnaireItemChangeReason> & { value: string };

export interface QuestionnaireChoiceDefinition {
  value: string;
  disabled?: boolean;
}

export interface QuestionnaireItemDefinition {
  name: string;
  required?: boolean;
  disabled?: boolean;
  choices?: readonly QuestionnaireChoiceDefinition[];
}

/** What `(submitted)` emits: one answer per enabled item, and how each item was left. */
export interface QuestionnaireSubmission {
  /** A string for a single answer, a list for `t0QuestionnaireChoicesMultiple`, `null` for none. */
  answers: Record<string, string | string[] | null>;
  statuses: Record<string, QuestionnaireItemStatus>;
}

interface QuestionnaireOptions {
  item?: string;
  defaultItem?: string;
  items?: readonly QuestionnaireItemDefinition[];
  shortcuts?: QuestionnaireShortcuts;
  onItemChange?: (item: string, details: ChangeDetails<QuestionnaireItemChangeReason>) => void;
  onSubmit?: (submission: QuestionnaireSubmission, details: ChangeDetails<string>) => void;
}

interface Entry {
  name: string;
  required: boolean;
  disabled: boolean;
  invalid: boolean;
  multiple: boolean;
  /** The enabled fixed choices, in order. A shortcut is a place in this list. */
  choices: string[];
  /** Whether the item holds a description and an error, so `aria-describedby` names only what is there. */
  described: boolean;
  explained: boolean;
}

interface QuestionnaireStore {
  item: string | null;
  entries: Entry[];
  values: Record<string, string[]>;
  text: Record<string, string>;
  skipped: string[];
  failed: string[];
  shortcuts: QuestionnaireShortcuts | null;
}

interface ItemProps {
  /** The item's name. It keys the part. */
  value: string;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  /** Whether the item is in a `t0QuestionnaireItems`, which fades an item out. `hidden` would take it away at once. */
  swap?: boolean;
}

interface ChoiceProps {
  /** The item's name and the choice's value, joined by `SEPARATOR`. It keys the part. */
  value: string;
  item: string;
  choice: string;
  disabled?: boolean;
  multiple?: boolean;
  /** Checks a radio or toggles a checkbox through its ui-sdk part. */
  onChoose?: (event?: Event) => void;
}

interface OfItem {
  item: string;
}

export interface QuestionnaireProgressState {
  current: number;
  total: number;
  first: boolean;
  last: boolean;
}

export interface QuestionnaireState extends QuestionnaireProgressState {
  /** The active item's name, or `null` when every item is disabled. */
  item: string | null;
  status: QuestionnaireItemStatus;
  required: boolean;
  shortcuts: QuestionnaireShortcuts | null;
}

export interface QuestionnaireItemState {
  active: boolean;
  status: QuestionnaireItemStatus;
  invalid: boolean;
  required: boolean;
  multiple: boolean;
  disabled: boolean;
}

export interface QuestionnaireChoiceState {
  type: 'radio' | 'checkbox';
  checked: boolean;
  disabled: boolean;
  invalid: boolean;
  shortcut: string | null;
}

// A unit separator cannot be typed into a name or a value.
const SEPARATOR = '\u001f';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const NUMBERS = '123456789';
const ANSWERS = '[role="radio"], [role="checkbox"], input, textarea';
const TEXT_ENTRY = 'input, textarea, select, [contenteditable]';

const flow = (state: QuestionnaireStore) => {
  const enabled = state.entries.filter((entry) => !entry.disabled);
  const found = enabled.findIndex((entry) => entry.name === state.item);
  const index = found === -1 ? 0 : found;
  return { enabled, index, active: enabled[index] as Entry | undefined };
};

const statusOf = (state: QuestionnaireStore, name: string): QuestionnaireItemStatus =>
  state.values[name]?.length || state.text[name] ? 'answered' : state.skipped.includes(name) ? 'skipped' : 'unanswered';

// A required item needs an answer. An optional one needs an answer or a skip.
const isValid = (state: QuestionnaireStore, entry: Entry) => {
  const status = statusOf(state, entry.name);
  return status === 'answered' || (status === 'skipped' && !entry.required);
};

const isInvalid = (state: QuestionnaireStore, entry: Entry | undefined) =>
  !!entry && (entry.invalid || state.failed.includes(entry.name));

const shortcutOf = (state: QuestionnaireStore, item: string, choice: string): string | null => {
  if (!state.shortcuts) return null;
  const at = state.entries.find((entry) => entry.name === item)?.choices.indexOf(choice) ?? -1;
  return (at === -1 ? undefined : (state.shortcuts === 'letters' ? LETTERS : NUMBERS)[at]) ?? null;
};

const progress = (state: QuestionnaireStore): QuestionnaireProgressState => {
  const { enabled, index } = flow(state);
  return { current: enabled.length ? index + 1 : 0, total: enabled.length, first: index === 0, last: index >= enabled.length - 1 };
};

const progressAttrs = (state: QuestionnaireStore) => {
  const { current, total, first, last } = progress(state);
  return {
    'data-current': String(current),
    'data-total': String(total),
    'data-first': first ? '' : undefined,
    'data-last': last ? '' : undefined,
  };
};

const sameEntries = (a: readonly Entry[], b: readonly Entry[]) => JSON.stringify(a) === JSON.stringify(b);

const fromDefinitions = (definitions: readonly QuestionnaireItemDefinition[] = []): Entry[] =>
  definitions.map((definition) => ({
    name: definition.name,
    required: definition.required ?? false,
    disabled: definition.disabled ?? false,
    invalid: false,
    multiple: false,
    choices: (definition.choices ?? []).filter((choice) => !choice.disabled).map((choice) => choice.value),
    described: false,
    explained: false,
  }));

// ui-sdk ships no questionnaire. This primitive holds the steps and their keys. The answers are ui-sdk
// radios, checkboxes and inputs that report here through `record`, `check` and `write`, an agent's too.
export const questionnaire = definePrimitive({
  name: 'questionnaire',
  options: {
    item: 'string',
    defaultItem: 'string',
    items: 'value',
    shortcuts: 'string',
    onItemChange: 'callback',
    onSubmit: 'callback',
  },
  controlled: ['item'],
  state: (options: QuestionnaireOptions): QuestionnaireStore => ({
    item: options.item ?? options.defaultItem ?? null,
    entries: fromDefinitions(options.items),
    values: {},
    text: {},
    skipped: [],
    failed: [],
    shortcuts: options.shortcuts ?? null,
  }),
  sync: (options) => ({
    ...(options.item === undefined ? {} : { item: options.item }),
    shortcuts: options.shortcuts ?? null,
  }),
  api: (context) => {
    const change = createChange(context);
    const { store } = context;
    let focusNext: 'item' | 'answer' | null = null;
    let frame = 0;
    // Counts the moves, so a key that already caused one is not handled twice. See `keydown`.
    let moves = 0;
    let movesBeforeKey = 0;

    const itemElement = (name: string) => context.element('item', name) as HTMLElement | null;
    const answersOf = (name: string) =>
      [...(itemElement(name)?.querySelectorAll<HTMLElement>(ANSWERS) ?? [])].filter(
        (el) => !el.matches(':disabled, [aria-disabled="true"], [aria-hidden="true"], [type="hidden"]') && !el.closest('[aria-hidden="true"]'),
      );
    // A radio group is one tab stop, so of its radios only the one in the tab order counts.
    const stopsOf = (name: string) => answersOf(name).filter((el) => el.getAttribute('role') !== 'radio' || el.tabIndex === 0);

    const applyFocus = () => {
      const wanted = focusNext;
      const { active } = flow(store.get());
      focusNext = null;
      if (!wanted || !active) return;
      // An item that fades in is still hidden on the first frame of its transition.
      for (const animation of itemElement(active.name)?.getAnimations?.() ?? []) {
        if ((animation as Partial<CSSTransition>).transitionProperty === 'visibility') animation.finish();
      }
      (wanted === 'answer' ? (stopsOf(active.name)[0] ?? itemElement(active.name)) : itemElement(active.name))?.focus();
    };
    // The item is hidden until the adapter has written its attributes, and a hidden element takes no focus.
    const focusSoon = (target: 'item' | 'answer') => {
      focusNext = target;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(applyFocus);
    };
    context.onDestroy(() => cancelAnimationFrame(frame));

    const refresh = () => {
      const definitions = context.options().items;
      const order = definitions?.map((definition) => definition.name);
      const choices = elements<ChoiceProps>(context, 'choice');
      const described = elements<OfItem>(context, 'description').map(({ props }) => props.item);
      const explained = elements<OfItem>(context, 'error').map(({ props }) => props.item);
      const entries = elements<ItemProps>(context, 'item').map(({ el, props }): Entry => ({
        name: props.value,
        required: props.required ?? false,
        disabled: props.disabled ?? false,
        invalid: props.invalid ?? false,
        multiple: choices.some((choice) => choice.props.item === props.value && choice.props.multiple) || el.hasAttribute('data-multiple-choices'),
        choices: choices.filter((choice) => choice.props.item === props.value && !choice.props.disabled).map((choice) => choice.props.choice),
        described: described.includes(props.value),
        explained: explained.includes(props.value),
      }));
      if (entries.length === 0) return;
      if (order) entries.sort((a, b) => (order.indexOf(a.name) + 1 || Infinity) - (order.indexOf(b.name) + 1 || Infinity));
      // The active item is a name from the first render on, so the state says where the flow is.
      const first = store.get().item === null ? entries.find((entry) => !entry.disabled)?.name : undefined;
      if (first !== undefined || !sameEntries(entries, store.get().entries)) {
        store.set(first === undefined ? { entries } : { entries, item: first });
      }
    };

    const fail = (names: string[]) => store.set({ failed: [...new Set([...store.get().failed, ...names])] });
    const clear = (name: string, patch: Partial<QuestionnaireStore>) => {
      const state = store.get();
      store.set({
        ...patch,
        skipped: state.skipped.filter((other) => other !== name),
        failed: state.failed.filter((other) => other !== name),
      });
    };

    const goTo = (name: string, details: { reason?: QuestionnaireItemChangeReason; event?: Event; focus?: 'item' | 'answer' } = {}) => {
      const state = store.get();
      const { enabled, active } = flow(state);
      if (!enabled.some((entry) => entry.name === name)) {
        throw new Error(`No item "${name}". Items: ${enabled.map((entry) => entry.name).join(', ')}.`);
      }
      if (active?.name === name) {
        if (details.focus) focusSoon(details.focus);
        return false;
      }
      const moved = change('item', name, { reason: details.reason ?? 'imperative', event: details.event });
      if (moved) focusSoon(details.focus ?? 'item');
      return moved;
    };

    const validateActive = () => {
      const state = store.get();
      const { active } = flow(state);
      if (!active || isValid(state, active)) return true;
      fail([active.name]);
      focusSoon('answer');
      return false;
    };

    const submission = (): QuestionnaireSubmission => {
      const state = store.get();
      const result: QuestionnaireSubmission = { answers: {}, statuses: {} };
      for (const entry of flow(state).enabled) {
        const all = [...(state.values[entry.name] ?? []), ...(state.text[entry.name] ? [state.text[entry.name]!] : [])];
        result.answers[entry.name] = entry.multiple ? all : (all[0] ?? null);
        result.statuses[entry.name] = statusOf(state, entry.name);
      }
      return result;
    };

    const submit = (event?: Event) => {
      moves++;
      const state = store.get();
      const { enabled } = flow(state);
      const failing = enabled.filter((entry) => !isValid(state, entry));
      if (failing.length > 0) {
        fail(failing.map((entry) => entry.name));
        goTo(failing[0]!.name, { reason: 'validation', event, focus: 'answer' });
        return false;
      }
      return !dispatch(context, 'onSubmit', submission(), { reason: 'submit-press', event });
    };

    const next = (event?: Event, reason: QuestionnaireItemChangeReason = 'next-press') => {
      moves++;
      if (!validateActive()) return false;
      const { enabled, index } = flow(store.get());
      const target = enabled[index + 1];
      return target ? goTo(target.name, { reason, event }) : false;
    };

    const previous = (event?: Event, reason: QuestionnaireItemChangeReason = 'previous-press') => {
      moves++;
      const { enabled, index } = flow(store.get());
      const target = enabled[index - 1];
      return target ? goTo(target.name, { reason, event }) : false;
    };

    const skip = (event?: Event) => {
      moves++;
      const state = store.get();
      const { enabled, index, active } = flow(state);
      if (!active) return false;
      if (active.required) throw new Error(`"${active.name}" is required and cannot be skipped.`);
      if (statusOf(state, active.name) !== 'answered') {
        store.set({
          skipped: [...new Set([...state.skipped, active.name])],
          failed: state.failed.filter((name) => name !== active.name),
        });
      }
      const target = enabled[index + 1];
      if (target) goTo(target.name, { reason: 'skip-press', event });
      return true;
    };

    // Next on every item but the last, Submit on the last.
    const advance = (event: Event, reason: QuestionnaireItemChangeReason) => {
      moves++;
      const { enabled, index } = flow(store.get());
      return index >= enabled.length - 1 ? validateActive() && submit(event) : next(event, reason);
    };

    const keydown = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      const target = event.target as HTMLElement;
      const state = store.get();
      const { active } = flow(state);
      if (!active) return;
      const typing = target.matches(TEXT_ENTRY);
      const role = target.getAttribute('role');
      const onChoice = role === 'radio' || role === 'checkbox';

      if (event.key === 'Enter') {
        // A ui-sdk radio or checkbox prevents Enter and submits a form of at most one text field, which
        // is a move already. With more text fields no submit comes, and the key still has to continue.
        if (moves !== movesBeforeKey || (event.defaultPrevented && !onChoice)) return;
        if (event.ctrlKey || event.metaKey || onChoice) {
          event.preventDefault();
          advance(event, 'enter-key');
        } else if (typing && !target.matches('textarea')) {
          // Enter in a text field would submit the form through the browser, past the validation.
          event.preventDefault();
          if ((target as HTMLInputElement).value !== '') advance(event, 'enter-key');
        }
        return;
      }
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        const empty = typing && (target as HTMLInputElement).value === '';
        if (role === 'radio' || (typing && !empty) || target.closest('button:not([role])')) return;
        const stops = stopsOf(active.name);
        if (stops.length === 0) return;
        const at = stops.indexOf(target);
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const to = at === -1 ? (step === 1 ? 0 : stops.length - 1) : Math.min(Math.max(at + step, 0), stops.length - 1);
        event.preventDefault();
        stops[to]!.focus();
        return;
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        if (role === 'radio' || typing) return;
        const forward = (event.key === 'ArrowRight') !== isRTL(target);
        event.preventDefault();
        if (!forward) previous(event, 'arrow-key');
        else if (statusOf(state, active.name) !== 'unanswered') next(event, 'arrow-key');
        return;
      }

      if (typing || !state.shortcuts || event.key.length !== 1) return;
      const choice = elements<ChoiceProps>(context, 'choice').find(
        ({ props }) => props.item === active.name && shortcutOf(state, props.item, props.choice) === event.key.toUpperCase(),
      );
      if (!choice) return;
      event.preventDefault();
      choice.props.onChoose?.(event);
    };

    return {
      refresh,
      goTo: (name: string, event?: Event) => goTo(name, { event }),
      next: (event?: Event) => next(event),
      previous: (event?: Event) => previous(event),
      skip,
      submit,
      keydown,
      /** A submit of the form that no `t0QuestionnaireSubmit` caused, such as Enter on a choice: Next, or Submit on the last item. */
      formSubmit: (event: Event) => advance(event, 'form-submit'),
      keyStarts: () => {
        movesBeforeKey = moves;
      },
      submission,
      /** The fixed answers of an item, as its ui-sdk radio group or checkboxes report them. */
      record(name: string, values: string[]) {
        const current = store.get().values[name] ?? [];
        if (current.length === values.length && current.every((value, index) => value === values[index])) return;
        clear(name, { values: { ...store.get().values, [name]: values } });
      },
      /** One checkbox of an item, checked or not. */
      check(name: string, value: string, checked: boolean) {
        const current = store.get().values[name] ?? [];
        if (current.includes(value) === checked) return;
        const order = store.get().entries.find((entry) => entry.name === name)?.choices ?? [];
        const values = checked ? [...current, value] : current.filter((other) => other !== value);
        values.sort((a, b) => order.indexOf(a) - order.indexOf(b));
        clear(name, { values: { ...store.get().values, [name]: values } });
      },
      /** The freeform answer of an item, as its ui-sdk input reports it. */
      write(name: string, text: string) {
        if ((store.get().text[name] ?? '') === text) return;
        clear(name, { text: { ...store.get().text, [name]: text } });
      },
      /** The answer controls reset themselves with the form. This puts the steps back. */
      reset() {
        store.set({ skipped: [], failed: [] });
        const first = context.options().defaultItem ?? flow({ ...store.get(), item: null }).active?.name;
        if (first !== undefined && flow(store.get()).enabled.some((entry) => entry.name === first)) {
          goTo(first, { reason: 'reset' });
        }
      },
      items: () => flow(store.get()).enabled.map((entry) => ({ value: entry.name, label: entry.name })),
    };
  },
  slots: (slot) => ({
    root: slot<object, QuestionnaireState>({
      state: (state) => {
        const { active } = flow(state);
        return {
          ...progress(state),
          item: active?.name ?? null,
          status: active ? statusOf(state, active.name) : 'unanswered',
          required: active?.required ?? false,
          shortcuts: state.shortcuts,
        };
      },
      attrs: (state) => ({
        novalidate: '',
        ...progressAttrs(state),
        'data-shortcuts': state.shortcuts ?? undefined,
      }),
      on: {
        submit: (event, { api }) => {
          event.preventDefault();
          // A `t0QuestionnaireSubmit` reports its own press, so the event it causes is not a second one.
          if (!(event as SubmitEvent).submitter?.hasAttribute('data-questionnaire')) api.formSubmit(event);
        },
        reset: (_event, { api }) => api.reset(),
      },
      // A handler under `on` never sees a key that a control inside has prevented, and a ui-sdk radio
      // or checkbox prevents Enter. The capture phase runs before that control handles the key.
      bind: (el, part) => {
        const start = () => part.api.keyStarts();
        const key = (event: KeyboardEvent) => part.api.keydown(event);
        el.addEventListener('keydown', start, true);
        el.addEventListener('keydown', key);
        return () => {
          el.removeEventListener('keydown', start, true);
          el.removeEventListener('keydown', key);
        };
      },
    }),
    progress: slot<object, QuestionnaireProgressState>({
      state: (state) => progress(state),
      attrs: (state) => progressAttrs(state),
    }),
    item: slot<ItemProps, QuestionnaireItemState>({
      props: { value: 'string', required: 'boolean', disabled: 'boolean', invalid: 'boolean', swap: 'boolean' },
      state: (state, part) => {
        const entry = state.entries.find((other) => other.name === part.props.value);
        return {
          active: flow(state).active?.name === part.props.value,
          status: statusOf(state, part.props.value),
          invalid: isInvalid(state, entry) || !!part.props.invalid,
          required: !!part.props.required,
          multiple: entry?.multiple ?? false,
          disabled: !!part.props.disabled,
        };
      },
      attrs: (state, part) => {
        const name = part.props.value;
        const entry = state.entries.find((other) => other.name === name);
        const active = flow(state).active?.name === name;
        const invalid = isInvalid(state, entry) || !!part.props.invalid;
        const base = `${part.id}-${idPart(name)}`;
        return {
          tabindex: '-1',
          hidden: active || part.props.swap ? undefined : '',
          inert: active ? undefined : '',
          'aria-hidden': !active && part.props.swap ? 'true' : undefined,
          disabled: part.props.disabled ? '' : undefined,
          'aria-invalid': invalid ? 'true' : undefined,
          'aria-describedby':
            [entry?.described && `${base}-description`, invalid && entry?.explained && `${base}-error`].filter(Boolean).join(' ') || undefined,
          'data-active': active ? '' : undefined,
          'data-status': statusOf(state, name),
          'data-required': part.props.required ? '' : undefined,
          'data-multiple': entry?.multiple ? '' : undefined,
          'data-disabled': part.props.disabled ? '' : undefined,
          'data-invalid': invalid ? '' : undefined,
        };
      },
      bind: (_el, part) => {
        part.api.refresh();
        return () => part.api.refresh();
      },
    }),
    title: slot<OfItem>({
      props: { item: 'string' },
      attrs: (_state, part) => ({ id: `${part.id}-${idPart(part.props.item)}-title` }),
    }),
    description: slot<OfItem>({
      props: { item: 'string' },
      attrs: (_state, part) => ({ id: `${part.id}-${idPart(part.props.item)}-description` }),
      bind: (_el, part) => {
        part.api.refresh();
        return () => part.api.refresh();
      },
    }),
    choices: slot<OfItem>({
      props: { item: 'string' },
      role: 'group',
      attrs: (state, part) => ({
        'aria-labelledby': `${part.id}-${idPart(part.props.item)}-title`,
        'data-shortcuts': state.shortcuts ?? undefined,
      }),
    }),
    choice: slot<ChoiceProps, QuestionnaireChoiceState>({
      props: { value: 'string', item: 'string', choice: 'string', disabled: 'boolean', multiple: 'boolean', onChoose: 'callback' },
      state: (state, part) => ({
        type: part.props.multiple ? 'checkbox' : 'radio',
        checked: (state.values[part.props.item] ?? []).includes(part.props.choice),
        disabled: !!part.props.disabled,
        invalid: isInvalid(state, state.entries.find((entry) => entry.name === part.props.item)),
        shortcut: part.props.disabled ? null : shortcutOf(state, part.props.item, part.props.choice),
      }),
      attrs: (state, part) => {
        const { item, choice, disabled, multiple } = part.props;
        return {
          'data-type': multiple ? 'checkbox' : 'radio',
          ...checkedAttrs((state.values[item] ?? []).includes(choice)),
          'data-disabled': disabled ? '' : undefined,
          'data-invalid': isInvalid(state, state.entries.find((entry) => entry.name === item)) ? '' : undefined,
          'data-shortcut': (disabled ? null : shortcutOf(state, item, choice)) ?? undefined,
        };
      },
      bind: (_el, part) => {
        part.api.refresh();
        return () => part.api.refresh();
      },
    }),
    error: slot<OfItem, { invalid: boolean }>({
      props: { item: 'string' },
      role: 'alert',
      state: (state, part) => ({ invalid: isInvalid(state, state.entries.find((entry) => entry.name === part.props.item)) }),
      attrs: (state, part) => {
        const invalid = isInvalid(state, state.entries.find((entry) => entry.name === part.props.item));
        return {
          id: `${part.id}-${idPart(part.props.item)}-error`,
          hidden: invalid ? undefined : '',
          'data-invalid': invalid ? '' : undefined,
        };
      },
      bind: (_el, part) => {
        part.api.refresh();
        return () => part.api.refresh();
      },
    }),
  }),
  agent: {
    actions: ['goTo', 'next', 'previous', 'skip', 'submit'],
    items: (api) => api.items(),
  },
});

@Directive({
  selector: 'form[t0Questionnaire]',
  exportAs: 't0Questionnaire',
  host: { '[class]': 'classes()' },
})
export class Questionnaire {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly item = input<string>();
  readonly defaultItem = input<string>();
  readonly items = input<readonly QuestionnaireItemDefinition[]>();
  readonly shortcuts = input<QuestionnaireShortcuts>();
  readonly itemChange = output<string>();
  readonly beforeItemChange = output<QuestionnaireItemChange>();
  readonly submitted = output<QuestionnaireSubmission>();

  readonly handle = usePrimitive(questionnaire, () => ({
    item: this.item(),
    defaultItem: this.defaultItem(),
    items: this.items(),
    shortcuts: this.shortcuts(),
    onItemChange: (item, details) => {
      this.beforeItemChange.emit({ ...details, value: item });
      if (!details.canceled) this.itemChange.emit(item);
    },
    onSubmit: (submission, details) => {
      if (!details.canceled) this.submitted.emit(submission);
    },
  }));
  /** The active item, its place among the enabled items and its status. */
  readonly state = usePart(this.handle, 'root').state;

  protected readonly classes = computed(() => override('cn-questionnaire flex w-full min-w-0 flex-col', this.userClass()));

  /** The answers and statuses as they are now, in the shape `(submitted)` emits. */
  submission(): QuestionnaireSubmission {
    return this.handle.api.submission();
  }

  goTo(item: string): void {
    this.handle.api.goTo(item);
  }

  next(): void {
    this.handle.api.next();
  }

  previous(): void {
    this.handle.api.previous();
  }

  skip(): void {
    this.handle.api.skip();
  }

  submit(): void {
    this.handle.api.submit();
  }
}

// The host carries shadcn's classes and the text. The progressbar is a ui-sdk Progress inside it,
// which takes its value from the questionnaire.
@Component({
  selector: '[t0QuestionnaireProgress]',
  exportAs: 't0QuestionnaireProgress',
  imports: [ProgressPrimitive],
  host: { '[class]': 'classes()' },
  template: `
    <span uiProgress [value]="state().current" [min]="0" [max]="state().total" [getValueLabel]="label" [attr.aria-label]="ariaLabel()">
      <ng-content>Question {{ state().current }} of {{ state().total }}</ng-content>
    </span>
  `,
})
export class QuestionnaireProgress {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly ariaLabel = input('Questionnaire progress', { alias: 'aria-label' });

  readonly state = usePart(inject(Questionnaire).handle, 'progress').state;

  protected readonly label = (): string => `Question ${this.state().current} of ${this.state().total}`;

  protected readonly classes = computed(() =>
    override('cn-questionnaire-progress min-h-[1lh] w-fit min-w-[14ch] font-medium text-muted-foreground tabular-nums', this.userClass()),
  );
}

// shadcn has no such part. An item in it leaves with a fade in place of `hidden`, so it is `inert` and
// out of the flow, and the item on show alone gives the height. `motion-swap` and `t0AutoSize` each
// need an element of their own. The height takes the timing of the fade, so an item is never clearer
// than the part of its room that is open. What slides is inside the item: Chromium starts no transition
// of the opacity on an element that has an animation of it. The old item goes first, and the new one
// starts when it has gone, so two forms are never read through each other. The padding, which the
// margin takes back, leaves room for the slide and for the focus ring of an answer at the edge.
@Component({
  selector: '[t0QuestionnaireItems]',
  hostDirectives: [AutoSize],
  host: { 'data-slot': 'questionnaire-items', '[attr.data-direction]': 'direction()', '[class]': 'classes()' },
  template: `
    <div #stack [class]="stackClasses" [attr.data-instant]="direction() ? null : ''" (animationend)="settle(stack)"><ng-content /></div>
  `,
})
export class QuestionnaireItems {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly root = inject(Questionnaire);

  /**
   * Which way the move goes, from the places of the two items. It is null when no item is on its way
   * in. Then nothing fades either, so the first item is there when the form is.
   */
  protected readonly direction = linkedSignal<{ item: string | null; current: number }, 'next' | 'previous' | null>({
    source: () => ({ item: this.root.state().item, current: this.root.state().current }),
    computation: (to, from) => {
      if (!from || from.source.item === null || to.item === from.source.item) return from?.value ?? null;
      return to.current < from.source.current ? 'previous' : 'next';
    },
  });

  protected readonly classes = computed(() =>
    override(
      'group/questionnaire-items motion-morph -m-1 grid min-w-0 grid-cols-1 items-start overflow-clip [--motion-duration:var(--motion-duration-moderate)] [--motion-ease:var(--motion-ease-effects)]',
      this.userClass(),
    ),
  );
  protected readonly stackClasses =
    'motion-swap relative min-w-0 grid-cols-1 items-start justify-items-stretch p-1 *:[--motion-swap-scale:1] [&>[inert]]:absolute [&>[inert]]:inset-x-0 [&>[inert]]:top-0 group-data-direction/questionnaire-items:[&>[inert]]:duration-motion-instant group-data-direction/questionnaire-items:[&>[inert]]:ease-motion-exit group-data-direction/questionnaire-items:[&>[data-active]]:[transition-delay:calc(var(--motion-duration-instant)*var(--motion-speed)),0s] group-data-direction/questionnaire-items:[&>[data-active]>:not([role=alert])]:motion-enter group-data-direction/questionnaire-items:[&>[data-active]>:not([role=alert])]:[--motion-delay:var(--motion-duration-instant)] group-data-direction/questionnaire-items:[&>[data-active]>:not([role=alert])]:motion-slide group-data-direction/questionnaire-items:[&>[data-active]>:not([role=alert])]:[--motion-slide-distance:var(--motion-distance-sm)] group-data-[direction=next]/questionnaire-items:[&>[data-active]>:not([role=alert])]:motion-slide-from-end group-data-[direction=previous]/questionnaire-items:[&>[data-active]>:not([role=alert])]:motion-slide-from-start';

  /** Ends the move once the new item is in its place. What the app adds to the item later does not slide. */
  protected settle(stack: HTMLElement): void {
    const entering = (animation: Animation) =>
      animation.playState !== 'finished' && !!(animation as Partial<CSSAnimation>).animationName?.startsWith('motion-enter');
    if (!stack.getAnimations({ subtree: true }).some(entering)) this.direction.set(null);
  }
}

@Directive({
  selector: 'fieldset[t0QuestionnaireItem]',
  exportAs: 't0QuestionnaireItem',
  host: { '[class]': 'classes()' },
})
export class QuestionnaireItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly name = input.required<string>();
  readonly required = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly statusChange = output<QuestionnaireItemStatus>();

  readonly root = inject(Questionnaire);
  private readonly swap = !!inject(QuestionnaireItems, { optional: true });
  /** `active`, `status`, `invalid`, `required`, `multiple` and `disabled`. */
  readonly state = usePart(this.root.handle, 'item', () => ({
    value: this.name(),
    required: this.required(),
    disabled: this.disabled(),
    invalid: this.invalid(),
    swap: this.swap,
  })).state;

  /** The single-answer radio group and the freeform input of this item, so that one clears the other. */
  radios: RadioGroupPrimitive | null = null;
  clearText: (() => void) | null = null;

  protected readonly classes = computed(() => override('cn-questionnaire-item min-w-0 border-0 p-0 outline-none', this.userClass()));

  constructor() {
    const { api } = this.root.handle;
    effect(() => {
      this.name();
      this.required();
      this.disabled();
      this.invalid();
      untracked(() => api.refresh());
    });
    let last: QuestionnaireItemStatus | undefined;
    effect(() => {
      const { status } = this.state();
      if (last !== undefined && last !== status) this.statusChange.emit(status);
      last = status;
    });
  }
}

@Directive({
  selector: '[t0QuestionnaireTitle]',
  host: { 'data-slot': 'questionnaire-title', '[class]': 'classes()' },
})
export class QuestionnaireTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-questionnaire-title font-heading text-pretty',
      this.userClass(),
    ),
  );

  constructor() {
    const item = inject(QuestionnaireItem);
    usePart(item.root.handle, 'title', () => ({ item: item.name() }));
  }
}

@Directive({
  selector: '[t0QuestionnaireDescription]',
  host: { 'data-slot': 'questionnaire-description', '[class]': 'classes()' },
})
export class QuestionnaireDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-questionnaire-description text-pretty text-muted-foreground', this.userClass()));

  constructor() {
    const item = inject(QuestionnaireItem);
    usePart(item.root.handle, 'description', () => ({ item: item.name() }));
  }
}

// The choices of a single answer. The host is a ui-sdk RadioGroup, so the radios share one tab stop
// and the arrow keys, and an agent sets the answer on one entry named by the title.
@Directive({
  selector: '[t0QuestionnaireChoices]',
  exportAs: 't0QuestionnaireChoices',
  hostDirectives: [
    {
      directive: RadioGroupPrimitive,
      inputs: ['value', 'defaultValue', 'disabled', 'readOnly', 'required', 'name', 'form', 'loop', 'controller', 'debug'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: {
    'data-questionnaire': 'choices',
    '(focusout)': 'touchWhenFocusLeaves($event)',
    '[attr.aria-labelledby]': 'titleId()',
    '[attr.data-shortcuts]': 'item.root.state().shortcuts',
    '[class]': 'classes()',
  },
})
export class QuestionnaireChoices {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(RadioGroupPrimitive).state;
  protected readonly item = inject(QuestionnaireItem);

  protected readonly titleId = computed(() => `${this.item.root.handle.instance.id}-${idPart(this.item.name())}-title`);
  protected readonly classes = computed(() => override('cn-questionnaire-choices group/questionnaire-choices grid min-w-0', this.userClass()));

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;

  constructor() {
    const group = inject(RadioGroupPrimitive);
    const { api } = this.item.root.handle;
    this.item.radios = group;
    effect(() => {
      const { value } = group.state();
      const name = this.item.name();
      untracked(() => {
        api.record(name, value === null ? [] : [value]);
        // One answer: a fixed choice replaces what was typed.
        if (value !== null) this.item.clearText?.();
      });
    });
  }

  // The group never has focus itself, so the field is touched when focus leaves it.
  protected touchWhenFocusLeaves(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget))) this.touch.emit();
  }
}

@Directive({
  selector: '[t0QuestionnaireChoicesMultiple]',
  host: { 'data-multiple-choices': '', '[class]': 'classes()' },
})
export class QuestionnaireChoicesMultiple {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-questionnaire-choices group/questionnaire-choices grid min-w-0', this.userClass()));

  constructor() {
    const item = inject(QuestionnaireItem);
    usePart(item.root.handle, 'choices', () => ({ item: item.name() }));
  }
}

const choiceInputClasses = 'absolute inset-0 z-10 size-full cursor-pointer opacity-0';

@Component({
  selector: 'label[t0QuestionnaireChoice]',
  exportAs: 't0QuestionnaireChoice',
  imports: [CheckboxPrimitive, LucideCheck, RadioPrimitive],
  host: { '[class]': 'classes()' },
  template: `
    @if (radios) {
      <button
        uiRadio
        data-questionnaire="choice-input"
        [value]="value()"
        [disabled]="disabled()"
        [attr.aria-labelledby]="labelId"
        [attr.aria-keyshortcuts]="state().shortcut"
        [class]="inputClasses"
      ></button>
    } @else {
      <button
        uiCheckbox
        data-questionnaire="choice-input"
        [name]="item.name()"
        [value]="value()"
        [defaultChecked]="defaultChecked()"
        [disabled]="disabled()"
        [attr.aria-labelledby]="labelId"
        [attr.aria-keyshortcuts]="state().shortcut"
        [class]="inputClasses"
      ></button>
    }
    <span
      aria-hidden="true"
      data-slot="questionnaire-choice-indicator"
      [class]="indicatorClasses"
    >
      <span
        data-slot="questionnaire-choice-indicator-dot"
        [class]="dotClasses"
      ></span>
      <svg
        lucideCheck
        data-slot="questionnaire-choice-indicator-check"
        class="cn-questionnaire-choice-indicator-check hidden group-data-checked/questionnaire-choice:block group-data-[type=radio]/questionnaire-choice:hidden"
      />
    </span>
    <span data-slot="questionnaire-choice-label" [id]="labelId" class="cn-questionnaire-choice-content flex min-w-0 flex-1 flex-col leading-snug">
      <ng-content />
    </span>
    <span
      data-slot="questionnaire-choice-shortcut"
      [class]="shortcutClasses"
      >{{ state().shortcut }}</span
    >
  `,
})
export class QuestionnaireChoice {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly value = input.required<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Checks a checkbox at first. A single answer starts from `defaultValue` on `t0QuestionnaireChoices`. */
  readonly defaultChecked = input(false, { transform: booleanAttribute });

  protected readonly item = inject(QuestionnaireItem);
  protected readonly radios = inject(RadioGroupPrimitive, { optional: true });
  private readonly checkbox = viewChild(CheckboxPrimitive);

  /** `type`, `checked`, `disabled`, `invalid` and `shortcut`. */
  readonly state = usePart(this.item.root.handle, 'choice', () => ({
    value: `${this.item.name()}${SEPARATOR}${this.value()}`,
    item: this.item.name(),
    choice: this.value(),
    disabled: this.disabled(),
    multiple: !this.radios,
    onChoose: (event?: Event) => this.choose(event),
  })).state;

  protected readonly labelId = `${this.item.root.handle.instance.id}-choice-${nextChoice++}`;
  protected readonly inputClasses = choiceInputClasses;
  protected readonly indicatorClasses =
    'cn-questionnaire-choice-indicator pointer-events-none relative flex shrink-0 items-center justify-center border group-data-[type=radio]/questionnaire-choice:rounded-full';
  protected readonly dotClasses =
    'cn-questionnaire-choice-indicator-dot hidden rounded-full group-data-checked/questionnaire-choice:block group-data-[type=checkbox]/questionnaire-choice:hidden';
  protected readonly shortcutClasses =
    'cn-questionnaire-shortcut pointer-events-none ms-auto hidden shrink-0 group-data-[shortcut]/questionnaire-choice:inline-flex';

  protected readonly classes = computed(() =>
    override(
      'cn-questionnaire-choice group/questionnaire-choice relative flex min-h-11 cursor-pointer items-start text-start transition-colors duration-motion-effects ease-motion-effects outline-none select-none data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50',
      this.userClass(),
    ),
  );

  constructor() {
    const { api } = this.item.root.handle;
    effect(() => {
      const checkbox = this.checkbox();
      if (!checkbox) return;
      const checked = checkbox.state().checked === true;
      const name = this.item.name();
      const value = this.value();
      untracked(() => api.check(name, value, checked));
    });
    effect(() => {
      this.value();
      this.disabled();
      untracked(() => api.refresh());
    });
  }

  private choose(event?: Event): void {
    if (this.disabled()) return;
    if (this.radios) this.radios.handle.api.setValue(this.value(), { reason: 'item-press', event });
    else this.checkbox()?.handle.api.toggle({ reason: 'press', event });
  }
}

let nextChoice = 0;

@Directive({
  selector: '[t0QuestionnaireChoiceDescription]',
  host: { 'data-slot': 'questionnaire-choice-description', '[class]': 'classes()' },
})
export class QuestionnaireChoiceDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-questionnaire-choice-description', this.userClass()));
}

// The freeform answer. The host is shadcn's wrapper, and the field inside it is a ui-sdk Input.
@Component({
  selector: '[t0QuestionnaireInput]',
  exportAs: 't0QuestionnaireInput',
  imports: [InputPrimitive],
  // The field takes these, so the wrapper drops the copies its own attributes leave on it.
  host: {
    'data-slot': 'questionnaire-input-wrapper',
    '[class]': 'classes()',
    '[attr.type]': 'null',
    '[attr.placeholder]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
  },
  template: `
    <input
      uiInput
      data-questionnaire="input"
      [type]="type()"
      [value]="value()"
      [defaultValue]="defaultValue()"
      [disabled]="disabled()"
      [attr.name]="item.name()"
      [attr.id]="inputId()"
      [attr.placeholder]="placeholder()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-invalid]="item.state().invalid ? 'true' : null"
      [attr.data-invalid]="item.state().invalid ? '' : null"
      [attr.data-filled]="filled() ? '' : null"
      [attr.data-empty]="filled() ? null : ''"
      [class]="fieldClasses()"
      (valueChange)="write($event)"
    />
  `,
})
export class QuestionnaireInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  /** Classes for the field. `class` goes to the wrapper around it. */
  readonly inputClass = input<ClassValue>('');
  readonly type = input('text');
  readonly value = input<string>();
  readonly defaultValue = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly placeholder = input<string>();
  readonly inputId = input<string>();
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' });
  readonly valueChange = output<string>();

  protected readonly item = inject(QuestionnaireItem);
  private readonly field = viewChild.required(InputPrimitive);

  private readonly text = signal('');
  protected readonly filled = computed(() => this.text() !== '');

  protected readonly classes = computed(() => override('cn-questionnaire-input-wrapper group/questionnaire-input relative min-w-0', this.userClass()));
  protected readonly fieldClasses = computed(() =>
    override(
      'cn-questionnaire-input min-h-11 w-full min-w-0 transition-[color,box-shadow,background-color] duration-motion-effects ease-motion-effects outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0',
      this.inputClass(),
    ),
  );

  constructor() {
    const { api } = this.item.root.handle;
    this.item.clearText = () => this.field().handle.api.setValue('');
    // `filled` flips on a change that emits nothing here, such as a form reset.
    effect(() => {
      const field = this.field();
      field.state();
      untracked(() => this.text.set(field.handle.api.getValue()));
    });
    effect(() => {
      const text = this.text();
      const name = this.item.name();
      untracked(() => {
        api.write(name, text);
        // One answer: what is typed replaces a fixed choice.
        if (text !== '') this.item.radios?.handle.api.setValue(null);
      });
    });
  }

  protected write(text: string): void {
    this.text.set(text);
    this.valueChange.emit(text);
  }
}

@Component({
  selector: '[t0QuestionnaireError]',
  host: { '[class]': 'classes()' },
  template: `<ng-content>Choose an answer to continue.</ng-content>`,
})
export class QuestionnaireError {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-questionnaire-error text-destructive', this.userClass()));

  constructor() {
    const item = inject(QuestionnaireItem);
    usePart(item.root.handle, 'error', () => ({ item: item.name() }));
  }
}

@Directive({
  selector: '[t0QuestionnaireActions]',
  host: { 'data-slot': 'questionnaire-actions', '[class]': 'classes()' },
})
export class QuestionnaireActions {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-questionnaire-actions grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center', this.userClass()),
  );
}

// Each action is a ui-sdk Button, so an agent can press it. ui-sdk sets `data-slot="button"` on it,
// and `data-questionnaire` keeps shadcn's name.
@Component({
  selector: 'button[t0QuestionnairePrevious]',
  exportAs: 't0QuestionnairePrevious',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    'data-questionnaire': 'previous',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.hidden]': 'visible() ? null : ""',
    '[attr.data-visible]': 'visible() ? "" : null',
    '[attr.data-hidden]': 'visible() ? null : ""',
    '[attr.data-status]': 'root.state().status',
    '[class]': 'classes()',
  },
  template: `<ng-content>Previous</ng-content>`,
})
export class QuestionnairePrevious {
  readonly variant = input<ButtonVariant>('outline');
  readonly size = input<ButtonSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;
  protected readonly root = inject(Questionnaire);
  protected readonly visible = computed(() => !this.root.state().first);

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: this.variant(), size: this.size() }),
        'col-start-1 row-start-1 min-h-11 justify-self-start sm:min-h-0',
      ),
      this.userClass(),
    ),
  );

  constructor() {
    const { api } = this.root.handle;
    inject(ButtonPrimitive).action.subscribe(() => api.previous());
  }
}

@Component({
  selector: 'button[t0QuestionnaireSkip]',
  exportAs: 't0QuestionnaireSkip',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    'data-questionnaire': 'skip',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.hidden]': 'visible() ? null : ""',
    '[attr.data-visible]': 'visible() ? "" : null',
    '[attr.data-hidden]': 'visible() ? null : ""',
    '[attr.data-status]': 'root.state().status',
    '[class]': 'classes()',
  },
  template: `<ng-content>Skip</ng-content>`,
})
export class QuestionnaireSkip {
  readonly variant = input<ButtonVariant>('outline');
  readonly size = input<ButtonSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;
  protected readonly root = inject(Questionnaire);
  protected readonly visible = computed(() => this.root.state().item !== null && !this.root.state().required);

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: this.variant(), size: this.size() }),
        'col-start-2 row-start-1 min-h-11 justify-self-end sm:min-h-0',
      ),
      this.userClass(),
    ),
  );

  constructor() {
    const { api } = this.root.handle;
    inject(ButtonPrimitive).action.subscribe(() => api.skip());
  }
}

@Component({
  selector: 'button[t0QuestionnaireNext]',
  exportAs: 't0QuestionnaireNext',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    'data-questionnaire': 'next',
    '[attr.data-shortcut]': 'visible() ? "Enter" : null',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.hidden]': 'visible() ? null : ""',
    '[attr.data-visible]': 'visible() ? "" : null',
    '[attr.data-hidden]': 'visible() ? null : ""',
    '[attr.data-status]': 'root.state().status',
    '[class]': 'classes()',
  },
  template: `<ng-content>Next</ng-content>`,
})
export class QuestionnaireNext {
  readonly variant = input<ButtonVariant>('default');
  readonly size = input<ButtonSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;
  protected readonly root = inject(Questionnaire);
  protected readonly visible = computed(() => !this.root.state().last);

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: this.variant(), size: this.size() }),
        'col-start-3 row-start-1 min-h-11 justify-self-end sm:min-h-0',
      ),
      this.userClass(),
    ),
  );

  constructor() {
    const { api } = this.root.handle;
    inject(ButtonPrimitive).action.subscribe(() => api.next());
  }
}

@Component({
  selector: 'button[t0QuestionnaireSubmit]',
  exportAs: 't0QuestionnaireSubmit',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    'data-questionnaire': 'submit',
    '[attr.data-shortcut]': 'visible() ? "Enter" : null',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.hidden]': 'visible() ? null : ""',
    '[attr.data-visible]': 'visible() ? "" : null',
    '[attr.data-hidden]': 'visible() ? null : ""',
    '[attr.data-status]': 'root.state().status',
    '[class]': 'classes()',
  },
  template: `<ng-content>Submit</ng-content>`,
})
export class QuestionnaireSubmit {
  readonly variant = input<ButtonVariant>('default');
  readonly size = input<ButtonSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;
  protected readonly root = inject(Questionnaire);
  protected readonly visible = computed(() => this.root.state().last && this.root.state().total > 0);

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: this.variant(), size: this.size() }),
        'col-start-3 row-start-1 min-h-11 justify-self-end sm:min-h-0',
      ),
      this.userClass(),
    ),
  );

  constructor() {
    const { api } = this.root.handle;
    inject(ButtonPrimitive).action.subscribe(() => api.submit());
  }
}
