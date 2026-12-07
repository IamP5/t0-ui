// The preview block: seven columns of cards in shadcn's order, the ui-elements card shown once by
// breakpoint, and every card usable by an agent through ui-sdk's bridge.
//
// jsdom has no layout, no canvas and no stylesheet, so this file stubs:
//   the chart layout                     -> stubChartLayout(), a 400 by 250 box for the Unovis cards
//   HTMLCanvasElement.prototype.getContext -> null, as a browser with no 2D canvas returns; the
//                                           live-waveform card draws nothing then
//   Element.prototype.checkVisibility    -> false inside the wrapper the `md:` breakpoint hides at
//                                           the width under test, which is what the stylesheet does
// The microphone and Web Audio are not stubbed: the live-waveform card asks for them only on a press.
// Not covered: the painted layout (column widths, the gap per breakpoint, content-visibility, the
// horizontal scroll), the charts' marks, and the cards' own behavior, which their specs test.
import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { stubChartLayout } from '../../../testing/chart-layout';
import { Preview } from './index';

stubChartLayout();

const bridge = probeBridge();

const COLUMNS = [
  ['t0-style-overview', 't0-typography-specimen', 'md:hidden > t0-ui-elements', 't0-codespaces-card', 't0-invoice'],
  ['t0-icon-preview-grid', 'hidden w-full md:flex > t0-ui-elements', 't0-observability-card', 't0-shipping-address'],
  ['t0-environment-variables', 't0-bar-chart-card', 't0-invite-team', 't0-activate-agent-dialog'],
  ['t0-skeleton-loading', 't0-pie-chart-card', 't0-no-team-members', 't0-report-bug', 't0-contributors'],
  ['t0-feedback-form', 't0-book-appointment', 't0-sleep-report', 't0-github-profile'],
  ['t0-weekly-fitness-summary', 't0-file-upload', 't0-analytics-card', 't0-usage-card', 't0-shortcuts'],
  ['t0-anomaly-alert', 't0-live-waveform', 't0-visitors', 't0-contributions-activity', 't0-not-found'],
];

const HIDDEN_BELOW_MD = '[class~="md:flex"][class~="hidden"]';
const HIDDEN_FROM_MD = '[class~="md:hidden"]';

const describeSlot = (child: Element) =>
  child.tagName === 'DIV' ? `${child.getAttribute('class')} > ${child.firstElementChild?.tagName.toLowerCase()}` : child.tagName.toLowerCase();

async function renderPreview() {
  const { fixture } = await render(Preview);
  await fixture.whenStable();
  const target = fixture.nativeElement.querySelector('[data-slot="capture-target"]') as HTMLElement;
  return { fixture, target };
}

describe('Preview', () => {
  let canvas: typeof HTMLCanvasElement.prototype.getContext;
  let visibility: typeof Element.prototype.checkVisibility;
  beforeAll(() => {
    canvas = HTMLCanvasElement.prototype.getContext;
    visibility = Element.prototype.checkVisibility;
    HTMLCanvasElement.prototype.getContext = (() => null) as typeof canvas;
  });
  afterAll(() => {
    HTMLCanvasElement.prototype.getContext = canvas;
    Element.prototype.checkVisibility = visibility;
  });
  const atWidth = (hidden: string) => {
    Element.prototype.checkVisibility = function (this: Element) {
      return this.closest(hidden) === null;
    };
  };

  it('lays the cards out in seven columns, in shadcn order', async () => {
    const { target } = await renderPreview();
    expect(target).toHaveClass('grid', 'grid-cols-7', 'w-[2400px]', 'md:w-[3000px]');
    const columns = [...target.children];
    expect(columns.map((column) => [...column.children].map(describeSlot))).toEqual(COLUMNS);
    for (const column of columns) expect(column).toHaveClass('flex', 'flex-col', '[content-visibility:auto]');
  });

  it('shows the ui-elements card in the first column below md and in the second from md', async () => {
    const { target } = await renderPreview();
    const [narrow, wide] = [...target.querySelectorAll('t0-ui-elements')].map((card) => card.parentElement!);
    expect(narrow).toBe(target.children[0]!.querySelector(HIDDEN_FROM_MD));
    expect(wide).toBe(target.children[1]!.querySelector(HIDDEN_BELOW_MD));
  });

  it('renders a filled card in every slot', async () => {
    const { target } = await renderPreview();
    const hosts = [...target.querySelectorAll(':scope > div > *')].map((slot) =>
      slot.tagName === 'DIV' ? slot.firstElementChild! : slot,
    );
    expect(hosts).toHaveLength(COLUMNS.flat().length);
    const empty = hosts.filter((host) => {
      const card = host.querySelector('[data-slot="card"]');
      return !card?.textContent?.trim() && !card?.querySelector('svg, [data-slot="skeleton"]');
    });
    expect(empty.map((host) => host.tagName.toLowerCase())).toEqual([]);
  });

  // Each card passes alone. Together, five labels repeat across cards, and the bridge cannot tell
  // the two apart by label. Recorded here exactly, so a new collision or a fixed one fails.
  const COLLISIONS = [
    '"Name" names 2 components when a step sends setValue: input "Name", input "Name".',
    '"Cancel" names 2 components when a step sends press: button "Cancel", button "Cancel".',
    '"Submit" names 2 components when a step sends press: button "Submit Bug", button "Submit".',
    '"Details" names 2 components when a step sends press: button "Details", button "View details".',
  ];
  const ENABLE = '"Enable" names 2 components when a step sends press: button "Enable with $100 credits", button "Enable".';

  it.for([
    ['below md', HIDDEN_BELOW_MD, COLLISIONS, [118, 129]],
    ['from md', HIDDEN_FROM_MD, [ENABLE, ...COLLISIONS], [119, 130]],
  ] as const)('is agent-ready as a whole %s, but for labels that repeat across cards', async ([where, hidden, collisions, counts]) => {
    atWidth(hidden);
    const { fixture } = await renderPreview();
    const ready = await checkAgentReady(bridge, fixture, `preview ${where}`);
    expect([ready.entries, ready.probes]).toEqual(counts);
    expect(ready.failures).toEqual(collisions.map((failure) => `preview ${where}: ${failure}`));
  });

  it('has every card agent-ready on its own', async () => {
    Element.prototype.checkVisibility = visibility;
    const { fixture } = await renderPreview();
    const cards = [
      ...new Set(
        fixture.debugElement
          .queryAll((node) => node.nativeElement.tagName?.startsWith('T0-'))
          .map((node) => node.componentInstance.constructor as Type<unknown>),
      ),
    ];
    fixture.destroy();
    expect(cards).toHaveLength(new Set(COLUMNS.flat().map((slot) => slot.split(' > ').at(-1))).size);
    const failures: string[] = [];
    for (const card of cards) {
      TestBed.resetTestingModule();
      const { fixture: alone } = await render(card);
      await alone.whenStable();
      failures.push(...(await checkAgentReady(bridge, alone, card.name)).failures);
      alone.destroy();
    }
    expect(failures).toEqual([]);
  });
});
