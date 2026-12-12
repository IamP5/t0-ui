// The variant demos of the marker page, as a reader sees them: each marker with its text, variant and role,
// the link and button markers as controls an agent can press, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { Toaster, toast } from '@/components/ui/toast/toast';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { MarkerBorderDemo } from './border-demo';
import { MarkerIconDemo } from './icon-demo';
import { MarkerLinkButtonDemo } from './link-button-demo';
import { MarkerSeparatorDemo } from './separator-demo';
import { MarkerShimmerDemo } from './shimmer-demo';
import { MarkerStatusDemo } from './status-demo';
import { MarkerVariantsDemo } from './variants-demo';

interface Drawn {
  readonly text: string;
  readonly variant: string;
  readonly role: string | null;
  readonly icon: boolean;
}

const line = (text: string, variant = 'default', role: string | null = null, icon = false): Drawn => ({ text, variant, role, icon });

// Every marker of each demo, in the order the demo draws them, and whether the demo has a control an agent can use.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, markers: readonly Drawn[], usable: boolean])[] = [
  [
    'marker-variants',
    MarkerVariantsDemo,
    [line('A default marker for inline notes.'), line('A separator marker', 'separator'), line('A border marker for row boundaries.', 'border')],
    false,
  ],
  [
    'marker-status',
    MarkerStatusDemo,
    [line('Compacting conversation', 'default', 'status', true), line('Running tests', 'separator', 'status', true)],
    false,
  ],
  ['marker-shimmer', MarkerShimmerDemo, [line('Thinking...', 'default', 'status'), line('Reading 4 files', 'separator', 'status')], false],
  ['marker-separator', MarkerSeparatorDemo, ['Today', 'Worked for 42s', 'Conversation compacted'].map((text) => line(text, 'separator')), false],
  [
    'marker-border',
    MarkerBorderDemo,
    ['Switched to release-candidate', 'Reviewed 8 related files', 'Opened implementation notes'].map((text) => line(text, 'border', null, true)),
    false,
  ],
  [
    'marker-icon',
    MarkerIconDemo,
    [line('Switched to a new branch', 'default', null, true), line('Explored 4 files', 'separator', null, true), line('Syncing completed', 'default', null, true)],
    false,
  ],
  [
    'marker-link-button',
    MarkerLinkButtonDemo,
    [line('View the pull request', 'default', null, true), line('Revert this change', 'default', null, true)],
    true,
  ],
];

const markersOf = (container: Element): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('[t0Marker]')];

const drawn = (marker: HTMLElement): Drawn => ({
  text: marker.querySelector('[data-slot=marker-content]')!.textContent!.trim(),
  variant: marker.getAttribute('data-variant')!,
  role: marker.getAttribute('role'),
  icon: marker.querySelector('[data-slot=marker-icon] svg') !== null,
});

describe('marker variant demos', () => {
  it.each(DEMOS)('%s draws its markers with their text, variant, role and icon', async (_key, demo, markers) => {
    const { container } = await render(demo);
    expect(markersOf(container).map(drawn)).toEqual(markers);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, _markers, usable) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries > 0).toBe(usable);
    } finally {
      fixture.destroy();
    }
  });

  it('hides every icon from assistive tech, so the content carries the meaning', async () => {
    const { container } = await render(MarkerIconDemo);
    const icons = [...container.querySelectorAll('[data-slot=marker-icon]')];
    expect(icons).toHaveLength(3);
    for (const icon of icons) expect(icon.getAttribute('aria-hidden')).toBe('true');
  });

  it('announces the in-progress markers of the status demo as status updates', async () => {
    const { container } = await render(MarkerStatusDemo);
    const statuses = within(container).getAllByRole('status').filter((element) => element.hasAttribute('t0Marker'));
    expect(statuses.map((status) => status.textContent!.trim())).toEqual(['Compacting conversation', 'Running tests']);
  });

  it('puts the shimmer utility on the content of each shimmer marker', async () => {
    const { container } = await render(MarkerShimmerDemo);
    const contents = [...container.querySelectorAll('[data-slot=marker-content]')];
    expect(contents.map((content) => content.classList.contains('shimmer'))).toEqual([true, true]);
  });

  it('stacks the icon above the content of the last icon marker', async () => {
    const { container } = await render(MarkerIconDemo);
    const last = markersOf(container).at(-1)!;
    expect(last.classList).toContain('flex-col');
    expect(last.classList).toContain('items-center');
  });

  it('draws the link marker as a real link to its href', async () => {
    await render(MarkerLinkButtonDemo);
    const link = screen.getByRole('link', { name: 'View the pull request' });
    expect(link.getAttribute('href')).toBe('#links-and-buttons');
    expect(link.getAttribute('data-variant')).toBe('default');
  });

  // The toast shows in the app's toaster, so the test renders one beside the demo, as the shell does.
  it('shows a toast when the revert button marker is pressed', async () => {
    await render('<docs-marker-link-button-demo /><div t0Toaster></div>', { imports: [MarkerLinkButtonDemo, Toaster] });
    await userEvent.click(screen.getByRole('button', { name: 'Revert this change' }));
    expect(await screen.findByText('You clicked the revert button')).toBeTruthy();
    toast.dismiss();
  });
});
