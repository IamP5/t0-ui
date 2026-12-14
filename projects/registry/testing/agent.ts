// The K5 rule: what ui-sdk's agent-ready checklist asks of a rendered page, asked of the bridge.
// Shared by the K5 spec in the docs project and by any component spec that reads a snapshot.
// Never shipped: the registry build reads src/ui and src/lib only.
import { getDebugNode, type DebugElement } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import * as uiSdk from '@ui-sdk/angular';
import { createAgent, type AgentAction, type AgentComponent } from '@ui-sdk/angular/agent';
import { elementOf } from '@ui-sdk/angular/observe';

type Agent = ReturnType<typeof createAgent>;

/** `more` and `closed` end a snapshot to say what it left out. They are not controls. */
const SUMMARIES: readonly string[] = ['more', 'closed'];

/** The entries of one snapshot an agent can use now: on the page, and not a summary. At most 100: `pageEntries` reads them all. */
export const agentEntries = (agent: Pick<Agent, 'snapshot'>): AgentComponent[] =>
  agent.snapshot().filter((entry) => !entry.offPage && !SUMMARIES.includes(entry.component));

/** The mark ui-sdk documents for a region an agent must not see. A snapshot leaves out what is inside it. */
const HIDE = 'data-agent-hidden';

export interface PageEntries {
  /** Every entry on the page an agent can use, past the 100 a snapshot lists. */
  readonly entries: AgentComponent[];
  /** Components the bridge counted and no read reached. Zero unless the read failed. */
  readonly unread: number;
}

/**
 * Reads every entry of the page. A snapshot and a `query` both stop at 100 components and end with
 * a `more` entry, and ui-sdk has no paging for components. So this marks the elements of the
 * entries it has read with `data-agent-hidden`, reads the next snapshot, and repeats until none
 * ends with `more`. It takes every mark off before it returns, and makes no other change.
 *
 * A mark on an element also hides what is inside it. When the count the bridge gives falls by more
 * than the entries marked, an unread component was inside one, so the marks go on one element at a
 * time and such an element stays unmarked.
 */
export function pageEntries(agent: Pick<Agent, 'snapshot'>): PageEntries {
  const read = () => {
    const all = agent.snapshot();
    const listed = all.filter((entry) => !SUMMARIES.includes(entry.component));
    const more = all.find((entry) => entry.component === 'more');
    return { listed, capped: more !== undefined, left: listed.length + (Number(more?.['more']) || 0) };
  };
  const seen = new Map<string, AgentComponent>();
  const marked: Element[] = [];
  let page = read();
  const total = page.left;
  try {
    for (;;) {
      const fresh = page.listed.filter((entry) => !seen.has(entry.ref));
      for (const entry of fresh) seen.set(entry.ref, entry);
      if (!page.capped || fresh.length === 0) break;
      const counts = new Map<Element, number>();
      for (const entry of fresh) {
        const element: Element | undefined = elementOf(entry.ref);
        if (element) counts.set(element, (counts.get(element) ?? 0) + 1);
      }
      for (const element of counts.keys()) element.setAttribute(HIDE, 'k5');
      if (read().left === page.left - fresh.filter((entry) => elementOf(entry.ref)).length) {
        marked.push(...counts.keys());
      } else {
        for (const element of counts.keys()) element.removeAttribute(HIDE);
        for (const [element, count] of counts) {
          const left = read().left;
          element.setAttribute(HIDE, 'k5');
          if (read().left === left - count) marked.push(element);
          else element.removeAttribute(HIDE);
        }
      }
      page = read();
    }
  } finally {
    for (const element of marked) element.removeAttribute(HIDE);
  }
  return { entries: [...seen.values()].filter((entry) => !entry.offPage), unread: total - seen.size };
}

/** One line per entry with no label. An agent cannot find such a control by name. */
export const unnamedEntries = (entries: readonly AgentComponent[]): string[] =>
  entries.filter((entry) => !entry.label).map((entry) => `${entry.component} ${entry.ref} has no name`);

/** How the bridge resolved a step that names an entry by its label. */
export type Resolution =
  | { readonly to: 'one' }
  | { readonly to: 'many'; readonly count: number }
  | { readonly to: 'another'; readonly ref: string }
  | { readonly to: 'unknown'; readonly message: string };

export interface ProbeBridge {
  /** The file's one bridge. Its `allow` refuses every step while a probe runs, and none otherwise. */
  readonly agent: Agent;
  /**
   * Sends `action` to the entry by its label and says what the bridge resolved the label to. The
   * step never runs: the bridge either refuses the label as naming several components, or resolves
   * it and asks `allow`, which says no.
   */
  resolve(entry: AgentComponent, action: string): Promise<Resolution>;
}

/** A value `expect` never matches, so the step fails after the bridge resolved its label. */
const NO_VALUE = '\u0000k5';

/**
 * A `set<Key>` step needs its value. The value the entry has now changes nothing even if it ran.
 * A secret entry shows `[redacted]` in its place, so the step takes the empty value: `allow`
 * refuses it before it runs, and `send` reports a step that ran without asking.
 */
function probeArgs(entry: AgentComponent, action: string): unknown[] | undefined {
  if (action === 'expect') return [NO_VALUE];
  const key = /^set([A-Z]\w*)$/.exec(action)?.[1];
  if (key === undefined) return [];
  const value = entry[key[0]!.toLowerCase() + key.slice(1)];
  if (value === '[redacted]') return [''];
  return value === undefined ? undefined : [value];
}

/** Builds the one bridge of a spec file. A bridge has no `destroy`, so never build a second. */
export function probeBridge(): ProbeBridge {
  let probing = false;
  let asked: AgentAction | undefined;
  const agent = createAgent({
    allow: (step) => {
      if (probing) asked = step;
      return !probing;
    },
  });

  const send = async (entry: AgentComponent, action: string, args: unknown[]): Promise<Resolution> => {
    probing = true;
    asked = undefined;
    try {
      const result = await agent.act({ steps: [{ ref: entry.label!, action, args }] });
      const message = result.error?.message ?? '';
      const many = /names (\d+) components/.exec(message);
      if (many) return { to: 'many', count: Number(many[1]) };
      const resolved = asked as AgentAction | undefined;
      if (resolved) return resolved.ref === entry.ref ? { to: 'one' } : { to: 'another', ref: resolved.ref };
      // A step refused for its arguments names the component it resolved to, as "Label (c3)".
      if (!result.ok && message.includes(`(${entry.ref})`)) return { to: 'one' };
      return { to: 'unknown', message: result.ok ? 'the step ran without asking allow' : message };
    } finally {
      probing = false;
    }
  };

  return {
    agent,
    async resolve(entry, action) {
      const args = probeArgs(entry, action);
      const first: Resolution = args ? await send(entry, action, args) : { to: 'unknown', message: 'no value to send' };
      // `expect` changes nothing and takes any component, so it settles what an action could not.
      return first.to === 'unknown' && action !== 'expect' ? send(entry, 'expect', [NO_VALUE]) : first;
    },
  };
}

// ---- ui-sdk parts in the DOM ---------------------------------------------------------------

const NATIVE_INTERACTIVE = 'button, a[href], input:not([type="hidden"]), select, textarea';
const HIDDEN_FROM_AGENTS = '[aria-hidden="true"], [data-agent-hidden]';

/**
 * The roles WAI-ARIA 1.2 places under its abstract `widget` role, sections 5.3.2 and 5.3.3: the
 * standalone widgets and the composite ones that hold them. Every other role is document
 * structure, a landmark, a live region or a window, and makes no control. Compared on 2026-12-06
 * with aria-query 5.3.2: its concrete roles with `widget` in a superclass chain are these 30.
 */
const WIDGET_ROLES: ReadonlySet<string> = new Set(
  (
    'button checkbox columnheader combobox grid gridcell link listbox menu menubar menuitem menuitemcheckbox ' +
    'menuitemradio option progressbar radio radiogroup row rowheader scrollbar searchbox slider spinbutton ' +
    'switch tab tablist textbox tree treegrid treeitem'
  ).split(' '),
);

/** Whether a template or a host binding listens for a click on the element. Angular's debug node lists both. */
function listensForClick(element: Element): boolean {
  const node = getDebugNode(element) as DebugElement | null;
  return (node?.listeners ?? []).some((listener) => listener.name === 'click');
}

/**
 * How an element that is not a native control acts as one, or `undefined`. A widget role does, and
 * so does a place in the tab order with no role to say what it is. A link that states it is
 * disabled cannot be used, as the current page of a breadcrumb. With neither, the element still is
 * a control when the browser or the page makes it one: the `summary` that opens its `details`,
 * an element a person can type in through `contenteditable`, and one that listens for a click.
 */
function claim(element: Element): string | undefined {
  // The first token is the role. The rest are fallbacks for a browser that does not know it.
  const role = element.getAttribute('role')?.trim().split(/\s+/)[0]?.toLowerCase();
  if (role && WIDGET_ROLES.has(role)) {
    return role === 'link' && element.getAttribute('aria-disabled') === 'true' ? undefined : `has role="${role}"`;
  }
  const tabindex = element.getAttribute('tabindex');
  if (!role && tabindex !== null && Number.parseInt(tabindex, 10) >= 0) return `takes focus with tabindex="${tabindex}" and has no role`;
  if (element.matches('details > summary')) return 'is a summary, which opens and closes its details,';
  const editable = element.getAttribute('contenteditable');
  if (editable !== null && editable.toLowerCase() !== 'false') return 'takes typing through contenteditable';
  return listensForClick(element) ? 'listens for a click' : undefined;
}

/**
 * Every directive and component class `@ui-sdk/angular` exports. An element that carries one is a
 * ui-sdk part. A component, such as SliderThumb, has `ɵcmp` and no `ɵdir`.
 */
const UI_SDK_DIRECTIVES: ReadonlySet<unknown> = new Set(
  Object.values(uiSdk).filter((value) => typeof value === 'function' && ('ɵdir' in value || 'ɵcmp' in value)),
);
// agent-ready.md, item 2: an agent cannot fill a bare control that only carries FieldControl.
const NOT_A_CONTROL: ReadonlySet<unknown> = new Set([uiSdk.FieldControl]);

/** The ui-sdk directives Angular created on an element, its own or through `hostDirectives`. */
function uiSdkDirectives(element: Element): unknown[] {
  const node = getDebugNode(element) as DebugElement | null;
  return (node?.providerTokens ?? []).filter((token) => UI_SDK_DIRECTIVES.has(token));
}

/**
 * Whether the template that wrote the element belongs to a ui-sdk component, as the range input
 * inside SliderThumb does. Content an app projects into a ui-sdk component is the app's: Angular
 * gives the component whose template declared the element, not the one that shows it.
 */
function writtenByUiSdk(element: Element): boolean {
  const node = getDebugNode(element) as DebugElement | null;
  const owner: unknown = node?.componentInstance;
  return typeof owner === 'object' && owner !== null && UI_SDK_DIRECTIVES.has(owner.constructor);
}

/**
 * The roles WAI-ARIA 1.2 names from content, section 5.2.8.5, and the native elements that have
 * one of them. The text inside such an element is its accessible name.
 */
const NAMED_FROM_CONTENT_ROLES: ReadonlySet<string> = new Set(
  (
    'button cell checkbox columnheader gridcell heading link menuitem menuitemcheckbox menuitemradio option radio row ' +
    'rowheader switch tab tooltip treeitem'
  ).split(' '),
);
const NAMED_FROM_CONTENT_TAGS = 'button, a[href], summary, option, label, th, td, tr, h1, h2, h3, h4, h5, h6';
/** The native elements that are a landmark with no `role` written. */
const LANDMARK_TAGS = 'nav, main, aside, section, form, search';
/** The child element HTML takes the name of its parent from. */
const NAMING_CHILD = ':scope > legend, :scope > caption, :scope > figcaption';

const words = (value: string | null | undefined): string => (value ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Whether `label` is text the bridge found inside an element that has a role and no accessible name.
 * An element has one from `aria-label`, `aria-labelledby`, a `<label>`, `title`, a `legend`, `caption`
 * or `figcaption` child, or from its content when its role is named from content.
 */
function borrowsItsName(element: Element, label: string): boolean {
  const role = element.getAttribute('role')?.trim().split(/\s+/)[0]?.toLowerCase();
  if (role ? NAMED_FROM_CONTENT_ROLES.has(role) : element.matches(NAMED_FROM_CONTENT_TAGS)) return false;
  // An element with no role is a container, and ui-sdk names its entry after a part inside it by
  // design: a collapsible after its trigger, a field after its label.
  if (!role && !element.matches(LANDMARK_TAGS)) return false;
  if (words(element.getAttribute('aria-label')) || words(element.getAttribute('title'))) return false;
  const root = element.ownerDocument;
  if ((element.getAttribute('aria-labelledby') ?? '').split(/\s+/).some((id) => id && words(root.getElementById(id)?.textContent))) return false;
  if (((element as Partial<HTMLInputElement>).labels?.length ?? 0) > 0 || element.querySelector(NAMING_CHILD)) return false;
  return words(element.textContent).includes(words(label));
}

const usable = (entry: AgentComponent): boolean => Boolean(entry.label) && entry.actions.length > 0;

/**
 * Says which native elements the bridge itself shows to an agent, for a control built on a primitive
 * this repo defines. `elementOf` is ui-sdk's own answer to which element an entry stands for. The
 * element passes when its entry has a name and takes an action now. A disabled entry takes none, so
 * it passes only when another entry of the same kind on the page shows that the kind takes one.
 * Returns `undefined` for a pass, and why not otherwise. `null` means no entry stands for the element.
 */
function bridgeView(entries: readonly AgentComponent[]): (element: Element) => string | null | undefined {
  const byElement = new Map<Element, AgentComponent[]>();
  for (const entry of entries) {
    const element: Element | undefined = elementOf(entry.ref);
    if (element) byElement.set(element, [...(byElement.get(element) ?? []), entry]);
  }
  const takesActions = new Set(entries.filter(usable).map((entry) => entry.component));
  return (element) => {
    const own = byElement.get(element);
    if (!own) return null;
    if (own.some((entry) => usable(entry) || (Boolean(entry.label) && entry['disabled'] === true && takesActions.has(entry.component)))) {
      return undefined;
    }
    const entry = own[0]!;
    if (!entry.label) return `is the element of a ${entry.component} entry with no name`;
    return entry['disabled'] === true
      ? `is the element of a disabled ${entry.component} entry, and no ${entry.component} entry on the page takes an action`
      : `is the element of a ${entry.component} entry that offers no action`;
  };
}

const describeElement = (element: Element): string => {
  const tag = element.tagName.toLowerCase();
  const named = ['aria-label', 'placeholder', 'name', 'id'].map((name) => element.getAttribute(name)).find(Boolean);
  const text = (named ?? element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const t0 = [...element.attributes].find((attribute) => attribute.name.startsWith('t0'))?.name;
  return `<${tag}${t0 ? ` ${t0}` : ''}>${text ? ` "${text}"` : ''}`;
};

/** A t0 attribute on a ui-sdk part, and the kind of the bridge entry its `data-slot` belongs to. */
export interface BoundPart {
  readonly attribute: string;
  readonly kind: string | null;
}

export interface AgentReady {
  /** Entries an agent can use now. */
  readonly entries: number;
  /** Steps sent by label to ask the bridge what the label names. */
  readonly probes: number;
  /** `button`, `a[href]`, `input`, `select` and `textarea` elements outside hidden regions. */
  readonly natives: number;
  /**
   * Other elements outside hidden regions that act as a control: a widget role, a place in the tab
   * order and no role, a `summary` of a `details`, `contenteditable`, or a click listener.
   */
  readonly claimed: number;
  readonly failures: readonly string[];
  readonly parts: readonly BoundPart[];
}

/** What the K5 spec leaves under `meta.t0` of a test, for scripts/verify.ts to read from the JSON report. */
export interface AgentReadyMeta {
  readonly kind: 'K5';
  readonly proof: boolean;
  readonly summary: string;
  /** Failures the rule found. A passing test has them only when each is recorded. */
  readonly failures?: readonly string[];
  /** The ui-sdk parts of the demo and of the lab, for the check that a component's own parts reached the bridge. */
  readonly parts?: readonly BoundPart[];
}

/**
 * The parts check 4 reads: those of the demo, then those only the lab renders. A component whose
 * shadcn demo has no interactive part, such as a badge with no link, shows it to an agent in its lab.
 */
export function shownParts(demo: Pick<AgentReady, 'parts'>, lab?: Pick<AgentReady, 'parts'>): BoundPart[] {
  const shown = new Map<string, BoundPart>();
  for (const part of [...demo.parts, ...(lab?.parts ?? [])]) shown.set(`${part.attribute} ${part.kind}`, part);
  return [...shown.values()];
}

const sameWords = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' }) === 0;

/**
 * Whether one name names a text field, its Trigger Menu and the Field around it, and nothing else.
 * ui-sdk names a Trigger Menu after its field and takes no other name, and its docs/agents.md gives the
 * pair as one that a name may fit. Only `press` is ambiguous, which neither needs: the other actions of
 * the two have names of their own, and K5 still asks what each of those names.
 */
function areOneField(matches: readonly { readonly component: string; readonly offPage?: boolean }[]): boolean {
  const kinds = matches.filter((match) => !match.offPage).map((match) => match.component);
  const only = (...names: string[]) => kinds.filter((kind) => names.includes(kind)).length;
  return only('trigger-menu') === 1 && only('textarea', 'input') === 1 && only('field') <= 1 && kinds.length === only('trigger-menu', 'textarea', 'input', 'field');
}

/**
 * Runs K5 on one rendered fixture. `where` starts each failure, as in `demo: ...`. A failure states
 * the fact and no advice, so a recorded one stays short. The verify-component skill says what to do.
 *
 * It reads every entry of the page with `pageEntries`, and fails when the bridge counts a component
 * that no read reached, so a page is never passed on its first 100 components.
 *
 * 1. Every entry an agent can use has a label, and the label is not text the bridge found inside an
 *    element that has no accessible name.
 * 2. Every label names its entry alone, for every action the entry offers. The bridge decides.
 * 3. Every native interactive element is a ui-sdk part, or one a ui-sdk component renders in its own
 *    template, or the element of an entry of the bridge that has a name and takes an action, or sits
 *    in a region hidden from agents. The same is asked of every other element that acts as a control:
 *    one with a widget role, a place in the tab order and no role, a `summary` of a `details`,
 *    `contenteditable`, or a click listener of a template or a host binding.
 *
 * It also lists the t0 attributes on ui-sdk parts with the entry kind each belongs to, so the
 * caller can tell whether a component's own parts reached the bridge in the demo or the lab.
 */
export async function checkAgentReady(bridge: ProbeBridge, fixture: ComponentFixture<unknown>, where: string): Promise<AgentReady> {
  const root = fixture.nativeElement as HTMLElement;
  const failures: string[] = [];
  const fail = (message: string) => failures.push(`${where}: ${message}`);
  const { entries, unread } = pageEntries(bridge.agent);
  if (unread > 0) {
    fail(`the bridge counts ${unread} more ${unread > 1 ? 'components' : 'component'} than K5 could read, so the page was not checked whole.`);
  }
  const before = JSON.stringify(entries);

  // Counted by kind and without refs, so the same page always fails with the same words.
  const unnamed = new Map<string, number>();
  for (const entry of entries) if (!entry.label) unnamed.set(entry.component, (unnamed.get(entry.component) ?? 0) + 1);
  for (const [kind, count] of unnamed) {
    fail(`${count} ${kind} ${count > 1 ? 'entries have' : 'entry has'} no name.`);
  }
  // The bridge gives a component with no accessible name a label from the text inside it. That
  // label is not the component's: it changes with the content, and a screen reader does not say it.
  for (const entry of entries) {
    const element: Element | undefined = elementOf(entry.ref);
    if (entry.label && element && borrowsItsName(element, entry.label)) {
      fail(
        `${entry.component} "${entry.label}" has no name of its own: its <${element.tagName.toLowerCase()}> has no aria-label, ` +
          'aria-labelledby or label, and takes no name from its content, so the bridge took the label from the text inside it.',
      );
    }
  }

  let probes = 0;
  const collided = new Set<string>();
  for (const entry of entries) {
    if (!entry.label) continue;
    for (const action of entry.actions) {
      probes++;
      const resolution = await bridge.resolve(entry, action);
      if (resolution.to === 'one') continue;
      if (resolution.to === 'unknown') {
        fail(`HARNESS: the bridge did not say what "${entry.label}" names for ${action}: ${resolution.message}`);
        continue;
      }
      const key = entry.label.toLowerCase();
      if (collided.has(key)) break;
      const matches = await bridge.agent.query({ text: entry.label });
      if (action === 'press' && !('error' in matches) && areOneField(matches)) continue;
      collided.add(key);
      const rivals =
        'error' in matches
          ? []
          : matches.filter((match) => !match.offPage && match.label).map((match) => `${match.component} "${match.label}"`).sort();
      const said = resolution.to === 'many' ? `names ${resolution.count} components` : 'names another component';
      fail(`"${entry.label}" ${said} when a step sends ${action}${rivals.length ? `: ${rivals.join(', ')}` : ''}.`);
      break;
    }
  }
  await fixture.whenStable();
  if (JSON.stringify(pageEntries(bridge.agent).entries) !== before) fail('HARNESS: the page changed while the bridge was asked what each label names.');

  const natives = [...root.querySelectorAll(NATIVE_INTERACTIVE)].filter((element) => !element.closest(HIDDEN_FROM_AGENTS));
  const plain = new Map<string, number>();
  const shownByBridge = bridgeView(entries);
  for (const element of natives) {
    const directives = uiSdkDirectives(element);
    if (directives.some((directive) => !NOT_A_CONTROL.has(directive)) || writtenByUiSdk(element)) continue;
    const refused = shownByBridge(element);
    if (refused === undefined) continue;
    const message =
      refused === null
        ? `${describeElement(element)} is a plain ${element.tagName.toLowerCase()}, which an agent cannot see.` +
          (directives.length ? ' FieldControl alone is not a control.' : '')
        : `${describeElement(element)} ${refused}, so an agent cannot use it.`;
    plain.set(message, (plain.get(message) ?? 0) + 1);
  }
  // An element that says it is a control without being a native one: a hand-written widget.
  let claimed = 0;
  // Every element is asked, because a click listener leaves no attribute to select by.
  for (const element of root.querySelectorAll('*')) {
    if (element.matches(NATIVE_INTERACTIVE) || element.closest(HIDDEN_FROM_AGENTS)) continue;
    const says = claim(element);
    if (says === undefined) continue;
    claimed++;
    if (uiSdkDirectives(element).some((directive) => !NOT_A_CONTROL.has(directive)) || writtenByUiSdk(element)) continue;
    const refused = shownByBridge(element);
    if (refused === undefined) continue;
    const message =
      refused === null
        ? `${describeElement(element)} ${says} and is not a ui-sdk part, so an agent cannot see it.`
        : `${describeElement(element)} ${refused}, so an agent cannot use it.`;
    plain.set(message, (plain.get(message) ?? 0) + 1);
  }
  for (const [message, count] of plain) fail(count > 1 ? `${count} elements: ${message}` : message);

  // Which entry kind a data-slot belongs to: `dialog-trigger` belongs to `dialog`.
  const kinds = new Set(entries.map((entry) => entry.component));
  const asked = new Set<string>();
  const kindOf = async (slot: string): Promise<string | null> => {
    const words = slot.split('-');
    for (let length = words.length; length > 0; length--) {
      const kind = words.slice(0, length).join('-');
      // The snapshot leaves out a component that does not matter now, such as a closed tooltip.
      if (!kinds.has(kind) && !asked.has(kind)) {
        asked.add(kind);
        const found = await bridge.agent.query({ kind });
        if (!('error' in found) && found.some((entry) => !entry.offPage && sameWords(entry.component, kind))) kinds.add(kind);
      }
      if (kinds.has(kind)) return kind;
    }
    return null;
  };
  const parts = new Map<string, BoundPart>();
  for (const element of root.querySelectorAll('[data-slot]')) {
    if (element.closest(HIDDEN_FROM_AGENTS) || uiSdkDirectives(element).length === 0) continue;
    const kind = await kindOf(element.getAttribute('data-slot')!);
    for (const attribute of element.attributes) {
      if (attribute.name.startsWith('t0')) parts.set(`${attribute.name} ${kind}`, { attribute: attribute.name, kind });
    }
  }

  return { entries: entries.length, probes, natives: natives.length, claimed, failures, parts: [...parts.values()] };
}
