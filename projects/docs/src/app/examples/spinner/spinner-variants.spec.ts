// The demos of the spinner page, as a reader sees them: each spinner a screen reader announces is a status
// named "Loading", each spinner beside text that says what is loading is hidden from it, each control has its
// name, every demo is usable by an agent through ui-sdk's bridge (K5), and the RTL demo follows the frame's language.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, within } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { SpinnerDemo } from '../spinner-demo';
import { SpinnerBadgeDemo } from './badge-demo';
import { SpinnerButtonDemo } from './button-demo';
import { SpinnerCustomDemo } from './custom-demo';
import { SpinnerEmptyDemo } from './empty-demo';
import { SpinnerInputGroupDemo } from './input-group-demo';
import { SpinnerRtlDemo } from './rtl-demo';
import { SpinnerSizeDemo } from './size-demo';

interface Expected {
  /** Spinners a screen reader announces, each a status named "Loading". */
  readonly announced: number;
  /** Spinners hidden from a screen reader, because the text beside them says what is loading. */
  readonly hidden: number;
  /** The buttons of the demo by name, each with whether it is disabled. */
  readonly buttons: readonly (readonly [name: string, disabled: boolean])[];
}

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, expected: Expected])[] = [
  ['spinner', SpinnerDemo, { announced: 1, hidden: 0, buttons: [] }],
  ['spinner-custom', SpinnerCustomDemo, { announced: 1, hidden: 0, buttons: [] }],
  ['spinner-size', SpinnerSizeDemo, { announced: 4, hidden: 0, buttons: [] }],
  [
    'spinner-button',
    SpinnerButtonDemo,
    {
      announced: 0,
      hidden: 3,
      buttons: [
        ['Loading...', true],
        ['Please wait', true],
        ['Processing', true],
      ],
    },
  ],
  ['spinner-badge', SpinnerBadgeDemo, { announced: 0, hidden: 3, buttons: [] }],
  ['spinner-input-group', SpinnerInputGroupDemo, { announced: 1, hidden: 1, buttons: [['Send', false]] }],
  ['spinner-empty', SpinnerEmptyDemo, { announced: 1, hidden: 0, buttons: [['Cancel', false]] }],
  ['spinner-rtl', SpinnerRtlDemo, { announced: 1, hidden: 0, buttons: [] }],
];

const spinnersOf = (container: Element) => [...container.querySelectorAll<SVGElement>('svg[data-slot="spinner"]')];

describe('spinner page demos', () => {
  it.each(DEMOS)('%s draws its spinners turning, announced or hidden as their text needs', async (_key, demo, expected) => {
    const { container } = await render(demo);
    const view = within(container as HTMLElement);
    const spinners = spinnersOf(container);
    expect(spinners).toHaveLength(expected.announced + expected.hidden);
    for (const spinner of spinners) expect(spinner.classList).toContain('animate-spin');
    expect(view.queryAllByRole('status', { name: 'Loading' })).toHaveLength(expected.announced);
    expect(spinners.filter((spinner) => spinner.getAttribute('aria-hidden') === 'true')).toHaveLength(expected.hidden);
    expect(view.queryAllByRole('button').map((button) => [button.getAttribute('aria-label') ?? button.textContent!.trim(), button.hasAttribute('disabled')])).toEqual(
      expected.buttons,
    );
  });

  it('sizes the spinners of the size demo from small to large', async () => {
    const { container } = await render(SpinnerSizeDemo);
    const sizes = spinnersOf(container).map((spinner) => [...spinner.classList].find((token) => token.startsWith('size-')));
    expect(sizes).toEqual(['size-3', 'size-4', 'size-6', 'size-8']);
  });

  // loader-circle, the registry Spinner's icon, is one arc; lucide's loader is eight strokes.
  it('draws another icon in the custom demo: lucide loader in place of loader-circle', async () => {
    const { container } = await render(SpinnerCustomDemo);
    expect(spinnersOf(container)[0].querySelectorAll('path')).toHaveLength(8);
  });

  it.each([
    ['spinner-button', SpinnerButtonDemo, 'button'],
    ['spinner-badge', SpinnerBadgeDemo, 'badge'],
  ] as const)('%s puts each spinner before the label', async (_key, demo, slot) => {
    const { container } = await render(demo);
    const hosts = container.querySelectorAll(`[data-slot="${slot}"]`);
    expect(hosts).toHaveLength(3);
    for (const host of hosts) {
      expect(host.firstElementChild?.getAttribute('data-slot')).toBe('spinner');
      expect(host.firstElementChild?.getAttribute('data-icon')).toBe('inline-start');
    }
  });

  it('draws the input group demo with both fields disabled while the spinners turn', async () => {
    const { container } = await render(SpinnerInputGroupDemo);
    const view = within(container as HTMLElement);
    expect(view.getByRole<HTMLInputElement>('textbox', { name: 'Message' }).disabled).toBe(true);
    expect(view.getByRole<HTMLTextAreaElement>('textbox', { name: 'Message to validate' }).disabled).toBe(true);
    expect(container.querySelector('[data-align="block-end"]')!.textContent).toContain('Validating...');
  });

  it('draws the empty demo spinner in the muted icon tile', async () => {
    const { container } = await render(SpinnerEmptyDemo);
    expect(container.querySelector('[data-slot="empty-icon"][data-variant="icon"] > svg[data-slot="spinner"]')).not.toBeNull();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, expected) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      if (expected.buttons.length === 0) expect(result.entries).toBe(0);
    } finally {
      fixture.destroy();
    }
  });

  it('draws the RTL demo right to left by default, and follows the language of its frame', async () => {
    const preview = new PreviewLanguage();
    const { container, fixture } = await render(SpinnerRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('div')!;
    const view = within(container as HTMLElement);
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(view.getByText('جاري معالجة الدفع...')).toBeTruthy();

    preview.language.set('he');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(view.getByText('מעבד תשלום...')).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(view.getByText('Processing payment...')).toBeTruthy();
  });
});
