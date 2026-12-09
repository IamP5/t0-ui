// K5, agent-ready. Property: an agent that reads the page through ui-sdk's bridge finds every
// control of a component's demo and lab by name, each name means one control, and no control is a
// plain element the bridge cannot see. Harm when it breaks: an agent cannot fill or press the
// control, or acts on the wrong one.
import '../../testing/jsdom';
import { Component, Directive, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Button as UiButton } from '@ui-sdk/angular/button';
import { Field, FieldControl } from '@ui-sdk/angular/field';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { Slider, SliderControl, SliderThumb } from '@ui-sdk/angular/slider';
import { definePrimitive } from '@ui-sdk/core';
import { BreadcrumbPage } from '@/components/ui/breadcrumb/breadcrumb';
import { Button } from '@/components/ui/button/button';
import { Field as T0Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu/navigation-menu';
import { OTPInput, OTPInputGroup, OTPInputSlot } from '@/components/ui/input-otp/input-otp';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select/native-select';
import { agentEntries, checkAgentReady, probeBridge, shownParts, type AgentReady, type AgentReadyMeta } from '../../../../registry/testing/agent';
import { RECORDED } from '../../../../../verification/agent-ready/recorded';
import { componentNames, examples } from './index';
import { scaled } from '../../../../registry/testing/timeouts';

// Each test pays for its lazy imports, which take over 5s when other suites run beside it.
const TIMEOUT_MS = scaled(20_000);

// One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
const bridge = probeBridge();

async function run(component: Type<unknown>, where: string): Promise<AgentReady> {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  await fixture.whenStable();
  try {
    return await checkAgentReady(bridge, fixture, where);
  } finally {
    fixture.destroy();
  }
}

const record = (task: { meta: object }, meta: AgentReadyMeta) => {
  (task.meta as { t0?: AgentReadyMeta }).t0 = meta;
};

describe('K5 agent-ready', () => {
  it.for(componentNames)('%s is agent-ready in its demo and its lab', { timeout: TIMEOUT_MS }, async (name, { task }) => {
    const example = examples[name];
    const demo = await run(await example.component(), 'demo');
    const lab = 'lab' in example ? await run(await example.lab!(), 'lab') : undefined;
    const failures = [...demo.failures, ...(lab?.failures ?? [])];
    const recorded = RECORDED[name] ?? [];
    record(task, {
      kind: 'K5',
      proof: false,
      summary:
        `K5 ${name}: ${demo.entries} entries of the bridge in the demo and ${lab?.entries ?? 0} in the lab, ` +
        `${demo.probes + (lab?.probes ?? 0)} steps sent by label, one for each action an entry offers and each refused before it ran, ` +
        `${demo.natives + (lab?.natives ?? 0)} native interactive elements, and ${demo.claimed + (lab?.claimed ?? 0)} other elements with a widget role, a place in the tab order, a summary, contenteditable or a click listener. First render in jsdom. ` +
        (failures.length
          ? `${failures.length} failed.`
          : 'Every entry has a name of its own that means it alone, and every one of those elements is a ui-sdk part, one that ui-sdk renders itself, or the element of an entry that has a name and takes an action.'),
      failures,
      parts: shownParts(demo, lab),
    });

    const found = failures.filter((failure) => !recorded.includes(failure));
    const stale = recorded.filter((failure) => !failures.includes(failure));
    expect(
      [...found, ...stale.map((failure) => `STALE, no longer happens, so delete it from verification/agent-ready/recorded.ts: ${failure}`)],
      `K5 ${name}`,
    ).toEqual([]);
  });

  it('records only components that exist', () => {
    expect(Object.keys(RECORDED).filter((name) => !(componentNames as readonly string[]).includes(name))).toEqual([]);
  });
});

// ---- Fail proofs: the same rule on a small page of real t0 parts, broken in one way -----------

@Component({
  imports: [Button, Input],
  template: `
    <button t0Button>Save draft</button>
    <label>Title <input t0Input /></label>
    <div aria-hidden="true"><button>Decoration</button></div>
  `,
})
class Sound {}

const broken = (template: string, imports: Type<unknown>[] = [Button, Input]): Type<unknown> =>
  Component({ imports, template })(
    class {
      protected go(): void {}
    },
  );

// ui-sdk's SliderThumb is a component whose own template renders the range input that takes focus.
const SLIDER = [Slider, SliderControl, SliderThumb];
const sliderWith = (inside: string, beside: string) => `
  <div uiSlider [defaultValue]="[40]">
    <div uiSliderControl><div uiSliderThumb aria-label="Volume">${inside}</div></div>
    ${beside}
  </div>
`;
const OwnSlider = broken(sliderWith('', ''), SLIDER);

// A native control on a primitive of this repo, which no class of `@ui-sdk/angular` sits on. The
// bridge shows NativeSelect as an entry with a name and `setValue`.
const OWN = [NativeSelect, NativeSelectOption];
const PLANS = `<option value="free">Free</option><option value="pro">Pro</option>`;
const OwnSelect = broken(
  `<select t0NativeSelect aria-label="Plan">${PLANS}</select>
   <select t0NativeSelect disabled aria-label="Region">${PLANS}</select>`,
  OWN,
);

// A primitive with no `agent` key, whose api has no method the bridge takes for an action by its name.
const mute = definePrimitive({
  name: 'mute-select',
  options: {},
  state: () => ({ value: 'free' }),
  api: () => ({ describe: () => 'free' }),
  slots: (slot) => ({ root: slot({}) }),
});

@Directive({ selector: 'select[muteSelect]' })
class MuteSelect {
  readonly handle = usePrimitive(mute, () => ({}));
  readonly state = usePart(this.handle, 'root').state;
}

// Elements with a role or a tabindex that are no hand-written control: a ui-sdk part that renders
// the role itself, a link that says it is disabled, a live region, and an element out of the tab order.
const Roles = broken(
  `<div uiButton>Open</div>
   <span t0BreadcrumbPage>Settings</span>
   <div role="status">Saved</div>
   <div tabindex="-1">Panel</div>`,
  [UiButton, BreadcrumbPage],
);

// The navigation menu of navigation-menu-demo.ts, cut to one trigger and one link.
const NAV = [NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger];
const nav = (attributes: string) => `
  <nav t0NavigationMenu ${attributes}>
    <ul t0NavigationMenuList>
      <li t0NavigationMenuItem>
        <button t0NavigationMenuTrigger>Getting started</button>
        <div t0NavigationMenuContent><a t0NavigationMenuLink href="/intro">Introduction</a></div>
      </li>
      <li t0NavigationMenuItem><a t0NavigationMenuLink href="/docs">Docs</a></li>
    </ul>
  </nav>
`;
const NamedNav = broken(nav('aria-label="Main"'), NAV);

// Elements that listen for a click and are no hand-written control: a ui-sdk part, and a native
// control that is one. A summary outside a details opens nothing, and contenteditable="false" takes no typing.
const Clicks = broken(
  `<button t0Button (click)="go()">Save</button>
   <div uiButton (click)="go()">Open</div>
   <summary>Totals</summary>
   <p contenteditable="false">Fixed</p>`,
  [Button, UiButton],
);

// An OTP input is secret, so the bridge shows its value as "[redacted]" and the rule has no value
// to send with setValue. Its field shows as an entry of its own while it has an error.
const OTP = [T0Field, FieldError, FieldLabel, OTPInput, OTPInputGroup, OTPInputSlot];
const otp = (attributes: string) =>
  `<div t0OTPInput ${attributes} [maxLength]="2"><ng-template><div t0OTPInputGroup><div t0OTPInputSlot [index]="0"></div><div t0OTPInputSlot [index]="1"></div></div></ng-template></div>`;
const SECRET_LABEL = 'Rejected coupon';
const SecretInField = broken(
  `<div t0Field [invalid]="true"><label t0FieldLabel>${SECRET_LABEL}</label>${otp('defaultValue="90"')}<p t0FieldError>That coupon has run out.</p></div>`,
  OTP,
);
const SecretTwins = broken(`${otp('aria-label="Passcode"')} ${otp('aria-label="Backup passcode"')}`, OTP);

const BREAKS: readonly (readonly [what: string, fixture: Type<unknown>, expected: RegExp])[] = [
  ['an unnamed control', broken(`<button t0Button></button>`), /^page: 1 button entry has no name/],
  [
    'two controls whose names collide',
    broken(`<button t0Button>Save</button> <button t0Button>Save draft</button>`),
    /^page: "Save" names 2 components when a step sends press: button "Save draft", button "Save"/,
  ],
  [
    'a control whose name is inside the name of another kind of control',
    broken(`<button t0Button>Tip</button> <input t0Input aria-label="Custom tip" />`),
    /^page: "Tip" names 2 components/,
  ],
  ['a plain button', broken(`<button t0Button>Save</button> <button>Publish</button>`), /^page: <button> "Publish" is a plain button/],
  ['a plain link', broken(`<a t0Button href="/docs">Docs</a> <a href="/blog">Blog</a>`), /^page: <a> "Blog" is a plain a/],
  [
    'a bare input that only carries FieldControl',
    broken(`<div uiField><input uiFieldControl aria-label="Email" /></div>`, [Field, FieldControl]),
    /^page: <input> "Email" is a plain input.*FieldControl alone/,
  ],
  [
    'an input a component writes in its own template beside a ui-sdk part',
    broken(sliderWith('', `<input type="range" aria-label="Balance" />`), SLIDER),
    /^page: <input> "Balance" is a plain input/,
  ],
  [
    'an input a component writes as the content of a ui-sdk component',
    broken(sliderWith(`<input type="range" aria-label="Balance" />`, ''), SLIDER),
    /^page: <input> "Balance" is a plain input/,
  ],
  ['a bare select', broken(`<select aria-label="Plan">${PLANS}</select>`), /^page: <select> "Plan" is a plain select/],
  [
    'a select that writes the data-slot of a primitive by hand',
    broken(`<select data-slot="native-select" aria-label="Plan">${PLANS}</select>`),
    /^page: <select> "Plan" is a plain select/,
  ],
  [
    'a select whose primitive has no agent key and no method the bridge takes for an action',
    broken(`<select muteSelect aria-label="Plan">${PLANS}</select>`, [MuteSelect]),
    /^page: <select> "Plan" is the element of a mute-select entry that offers no action/,
  ],
  [
    'a div that writes the role of a button by hand',
    broken(`<button t0Button>Save</button> <div role="button" tabindex="0">Plain</div>`),
    /^page: <div> "Plain" has role="button" and is not a ui-sdk part/,
  ],
  [
    'a span in the tab order with no role',
    broken(`<button t0Button>Save</button> <span tabindex="0">Hint</span>`),
    /^page: <span> "Hint" takes focus with tabindex="0" and has no role and is not a ui-sdk part/,
  ],
  [
    'p12, a div with a click listener and no role or tabindex',
    broken(`<button t0Button>Save</button> <div (click)="go()" class="cursor-pointer">Click me</div>`),
    /^page: <div> "Click me" listens for a click and is not a ui-sdk part/,
  ],
  [
    'p13, a div a person types in through contenteditable',
    broken(`<input t0Input aria-label="Title" /> <div contenteditable="true">Type</div>`),
    /^page: <div> "Type" takes typing through contenteditable and is not a ui-sdk part/,
  ],
  [
    'a div with a bare contenteditable attribute',
    broken(`<div contenteditable>Type</div>`),
    /^page: <div> "Type" takes typing through contenteditable and is not a ui-sdk part/,
  ],
  [
    'p14, a native details with its summary',
    broken(`<button t0Button>Save</button> <details><summary>More</summary>text</details>`),
    /^page: <summary> "More" is a summary, which opens and closes its details, and is not a ui-sdk part/,
  ],
  [
    'a click listener on an element with a role of structure',
    broken(`<div role="group" (click)="go()">Row</div>`),
    /^page: <div> "Row" listens for a click and is not a ui-sdk part/,
  ],
  [
    'n10, a navigation menu with no aria-label, which the bridge names after text inside it',
    broken(nav(''), NAV),
    /^page: navigation-menu "Getting started" has no name of its own: its <nav> has no aria-label, aria-labelledby or label/,
  ],
  [
    'a select of our own primitive with no name',
    broken(`<select t0NativeSelect>${PLANS}</select>`, OWN),
    /^page: <select t0nativeselect> "FreePro" is the element of a native-select entry with no name/,
  ],
  [
    'a disabled select of our own primitive with no enabled one on the page',
    broken(`<select t0NativeSelect disabled aria-label="Region">${PLANS}</select>`, OWN),
    /^page: <select t0nativeselect> "Region" is the element of a disabled native-select entry/,
  ],
];

// Check 4 passes when one of these has an entry kind. scripts/verify.ts judges that from the meta.
describe('K5 parts that reach the bridge', () => {
  const Plain = broken(`<span>New</span>`, []);
  const Linked = broken(`<a t0Button href="/docs">Open docs</a>`);
  const button = { attribute: 't0button', kind: 'button' };

  it('counts a part that only the lab renders', async () => {
    expect(shownParts(await run(Plain, 'demo'), await run(Linked, 'lab'))).toEqual([button]);
  });

  it('counts a part once when the demo and the lab both render it', async () => {
    expect(shownParts(await run(Linked, 'demo'), await run(Linked, 'lab'))).toEqual([button]);
  });

  it('finds none when neither the demo nor the lab renders a part, so check 4 still fails', async () => {
    expect(shownParts(await run(Plain, 'demo'), await run(Plain, 'lab'))).toEqual([]);
    expect(shownParts(await run(Plain, 'demo'))).toEqual([]);
  });
});

describe('K5 fail proofs', () => {
  it('holds on a sound page, so each proof fails for its break alone', async () => {
    const result = await run(Sound, 'page');
    expect(result.failures).toEqual([]);
    expect([result.entries, result.natives]).toEqual([2, 2]);
  });

  it('passes the input ui-sdk renders in its own template, which the bridge shows as a named entry', async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(OwnSlider);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const inputs = [...(fixture.nativeElement as HTMLElement).querySelectorAll('input:not([type="hidden"])')];
      expect(inputs.map((input) => [input.getAttribute('type'), input.getAttribute('aria-label')])).toEqual([['range', 'Volume']]);
      const sliders = agentEntries(bridge.agent).filter((entry) => entry.component === 'slider');
      expect(sliders.map((entry) => entry.label)).toEqual(['Volume']);
      expect(sliders[0]!.actions).toContain('setValue');
      const result = await checkAgentReady(bridge, fixture, 'page');
      expect(result.failures).toEqual([]);
      expect([result.entries, result.natives]).toEqual([1, 1]);
    } finally {
      fixture.destroy();
    }
  });

  it('passes a native select on a primitive of this repo, which the bridge shows as a named entry that takes an action', async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(OwnSelect);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const selects = agentEntries(bridge.agent).filter((entry) => entry.component === 'native-select');
      expect(selects.map((entry) => [entry.label, entry.actions])).toEqual([
        ['Plan', ['setValue']],
        ['Region', []],
      ]);
      const result = await checkAgentReady(bridge, fixture, 'page');
      expect(result.failures).toEqual([]);
      expect([result.entries, result.natives]).toEqual([2, 2]);
    } finally {
      fixture.destroy();
    }
  });

  it('passes a ui-sdk part that renders a role, a disabled link, a live region and an element out of the tab order', async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(Roles);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const page = fixture.nativeElement as HTMLElement;
      expect([...page.querySelectorAll('[role]')].map((element) => [element.getAttribute('role'), element.getAttribute('aria-disabled')])).toEqual([
        ['button', null],
        ['link', 'true'],
        ['status', null],
      ]);
      const result = await checkAgentReady(bridge, fixture, 'page');
      expect(result.failures).toEqual([]);
      expect([result.natives, result.claimed]).toEqual([0, 1]);
    } finally {
      fixture.destroy();
    }
  });

  it('passes a navigation menu with a name of its own, and counts its links and trigger', async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(NamedNav);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const menus = agentEntries(bridge.agent).filter((entry) => entry.component === 'navigation-menu');
      expect(menus.map((entry) => [entry.label, (entry['items'] as { label: string }[]).map((item) => item.label)])).toEqual([
        ['Main', ['Getting started']],
      ]);
      expect((await checkAgentReady(bridge, fixture, 'page')).failures).toEqual([]);
    } finally {
      fixture.destroy();
    }
  });

  it('passes a click listener on a ui-sdk part, a summary outside a details and contenteditable="false"', async () => {
    const result = await run(Clicks, 'page');
    expect(result.failures).toEqual([]);
    // The div with uiButton is counted for its role. The summary and the paragraph act as no control.
    expect([result.natives, result.claimed]).toEqual([1, 1]);
  });

  it('passes a control whose value the bridge redacts, in a field that shows an error under the same label', async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(SecretInField);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const page = fixture.nativeElement as HTMLElement;
      const labels = agentEntries(bridge.agent).map((entry) => [entry.component, entry.label, entry['value']]);
      expect(labels).toEqual([
        ['field', SECRET_LABEL, undefined],
        ['otp-input', SECRET_LABEL, '[redacted]'],
      ]);
      const result = await checkAgentReady(bridge, fixture, 'page');
      expect(result.failures).toEqual([]);
      expect(result.probes).toBeGreaterThan(0);
      fixture.detectChanges();
      expect(page.querySelector('input')!.value).toBe('90');
    } finally {
      fixture.destroy();
    }
  });

  it('catches two controls with redacted values whose names collide', async () => {
    const result = await run(SecretTwins, 'page');
    expect(result.failures).toEqual(['page: "Passcode" names 2 components when a step sends setValue: otp-input "Backup passcode", otp-input "Passcode".']);
  });

  it.for(BREAKS)('catches a broken page: %s', async ([what, fixture, expected], { task }) => {
    const result = await run(fixture, 'page');
    const caught = result.failures.find((failure) => expected.test(failure));
    expect(caught, `K5 did NOT catch ${what}. It reported: ${result.failures.join(' | ') || 'nothing'}`).toBeDefined();
    expect(result.failures.filter((failure) => failure.includes('HARNESS'))).toEqual([]);
    record(task, { kind: 'K5', proof: true, summary: `caught ${what}: ${caught}` });
  });
});
