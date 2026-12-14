// The variant demos of the attachment page, as a reader sees them: each attachment with its title, state,
// size and orientation, each control by role and name, the trigger demo's dialog opening from the card,
// and each demo usable by an agent through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { AttachmentGroupDemo } from './group-demo';
import { AttachmentImageDemo } from './image-demo';
import { AttachmentSizesDemo } from './sizes-demo';
import { AttachmentStatesDemo } from './states-demo';
import { AttachmentTriggerDemo } from './trigger-demo';
import { AttachmentUploadDemo } from './upload-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
beforeAll(() => document.head.append(shown));
afterAll(() => shown.remove());

interface Drawn {
  readonly title: string;
  readonly state: string;
  readonly size: string;
  readonly orientation: string;
  readonly controls: readonly string[];
}

const card = (title: string, controls: readonly string[], state = 'done', size = 'default', orientation = 'horizontal'): Drawn => ({
  title,
  state,
  size,
  orientation,
  controls,
});

const IMAGES = ['workspace.png', 'desk-reference.jpg', 'office-reference.jpg'];

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, cards: readonly Drawn[]])[] = [
  [
    'attachment-image',
    AttachmentImageDemo,
    IMAGES.map((name) => card(name, [`Remove ${name}`, `Open ${name}`], 'done', 'default', 'vertical')),
  ],
  [
    'attachment-states',
    AttachmentStatesDemo,
    [
      card('selected-file.pdf', ['Remove selected-file.pdf'], 'idle'),
      card('design-system.zip', ['Cancel upload of design-system.zip'], 'uploading'),
      card('market-research.pdf', ['Remove market-research.pdf'], 'processing'),
      card('financial-model.xlsx', ['Retry upload of financial-model.xlsx', 'Remove financial-model.xlsx'], 'error'),
      card('uploaded-report.pdf', ['Remove uploaded-report.pdf'], 'done'),
    ],
  ],
  [
    'attachment-sizes',
    AttachmentSizesDemo,
    [
      card('Default attachment', [], 'done', 'default'),
      card('Small attachment', [], 'done', 'sm'),
      card('Extra small attachment', [], 'done', 'xs'),
    ],
  ],
  [
    'attachment-group',
    AttachmentGroupDemo,
    ['briefing-notes.pdf', 'workspace.png', 'customers.csv', 'renderer.tsx'].map((name) => card(name, [`Remove ${name}`])),
  ],
  [
    'attachment-trigger',
    AttachmentTriggerDemo,
    [
      card('research-summary.pdf', [
        'Copy link to research-summary.pdf',
        'Remove research-summary.pdf',
        'Preview research-summary.pdf',
      ]),
    ],
  ],
  ['attachment-upload', AttachmentUploadDemo, [card('brand-guidelines.pdf', ['Remove brand-guidelines.pdf'])]],
];

const drawn = (attachment: HTMLElement): Drawn => ({
  title: attachment.querySelector('[data-slot=attachment-title]')!.textContent!.trim(),
  state: attachment.getAttribute('data-state')!,
  size: attachment.getAttribute('data-size')!,
  orientation: attachment.getAttribute('data-orientation')!,
  controls: [...attachment.querySelectorAll('button, a')].map((control) => control.getAttribute('aria-label')!),
});

describe('attachment variant demos', () => {
  it.each(DEMOS)('%s draws its attachments with their state, size and controls', async (_key, demo, cards) => {
    const { container } = await render(demo);
    expect([...container.querySelectorAll<HTMLElement>('[data-slot=attachment]')].map(drawn)).toEqual(cards);
    for (const name of cards.flatMap((each) => each.controls)) {
      expect(screen.getByRole(name.startsWith('Open') ? 'link' : 'button', { name })).toBeTruthy();
    }
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, cards) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      // The sizes demo has no control, so the bridge has nothing to list for it.
      expect(result.entries > 0).toBe(cards.some((each) => each.controls.length > 0));
    } finally {
      fixture.destroy();
    }
  });

  it('opens each image of the image demo in a new tab from a trigger that covers its card', async () => {
    await render(AttachmentImageDemo);
    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\/images\.unsplash\.com\//);
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noreferrer');
      expect(link.classList).toContain('absolute');
      expect(link.classList).toContain('inset-0');
    }
  });

  it('crops the images of the image and group demos in image media', async () => {
    const { container } = await render(AttachmentGroupDemo);
    const media = [...container.querySelectorAll('[data-slot=attachment-media]')];
    expect(media.map((each) => each.getAttribute('data-variant'))).toEqual(['icon', 'image', 'icon', 'icon']);
    expect(media[1].querySelector('img')!.getAttribute('alt')).toBe('workspace.png');
    expect(container.querySelector('[data-slot=attachment-group]')!.classList).toContain('snap-x');
  });

  it('draws a spinner in the uploading attachment of the states demo', async () => {
    const { container } = await render(AttachmentStatesDemo);
    const uploading = container.querySelector('[data-state=uploading]')!;
    expect(uploading.querySelector('[data-slot=spinner]')).not.toBeNull();
  });

  it('opens the dialog of the trigger demo from the card, and gives focus back to the trigger on Escape', async () => {
    const user = userEvent.setup();
    await render(AttachmentTriggerDemo);
    const trigger = screen.getByRole('button', { name: 'Preview research-summary.pdf' });
    expect(trigger.classList).toContain('inset-0');

    await user.click(trigger);
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'research-summary.pdf preview' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('keeps the dialog of the trigger demo closed when an action is pressed', async () => {
    const user = userEvent.setup();
    await render(AttachmentTriggerDemo);
    await user.click(screen.getByRole('button', { name: 'Copy link to research-summary.pdf' }));
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  describe('upload demo', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    const bar = () => screen.queryByRole('progressbar', { name: 'Upload of launch-plan.docx' });

    it('adds a file, moves its progress, and says when it is uploaded', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const view = await render(AttachmentUploadDemo);
      await user.click(screen.getByRole('button', { name: 'Attach a file' }));
      expect(bar()!.getAttribute('aria-valuenow')).toBe('0');
      expect(bar()!.hasAttribute('inert')).toBe(false);

      await vi.advanceTimersByTimeAsync(1000);
      view.fixture.detectChanges();
      expect(bar()!.getAttribute('aria-valuenow')).toBe('40');
      expect(bar()!.textContent!.trim()).toBe('40%');
      expect(screen.getByRole('status').textContent).toBe('');

      await vi.advanceTimersByTimeAsync(2000);
      view.fixture.detectChanges();
      // Full for one step, and then out of reach while it fades.
      expect(bar()!.getAttribute('aria-valuenow')).toBe('100');
      expect(bar()!.hasAttribute('inert')).toBe(true);
      expect(screen.getByText('Uploaded · 860 KB').hasAttribute('inert')).toBe(false);
      expect(screen.getByRole('button', { name: 'Remove launch-plan.docx' })).toBeTruthy();
      expect(screen.getByRole('status').textContent).toBe('launch-plan.docx uploaded');
    });

    it('cancels an upload, which then says nothing, and offers the file again', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const view = await render(AttachmentUploadDemo);
      await user.click(screen.getByRole('button', { name: 'Attach a file' }));
      await user.click(screen.getByRole('button', { name: 'Cancel upload of launch-plan.docx' }));
      await vi.advanceTimersByTimeAsync(5000);
      view.fixture.detectChanges();
      expect(screen.getAllByRole('listitem')).toHaveLength(1);
      expect(screen.getByRole('status').textContent).toBe('');
      await user.click(screen.getByRole('button', { name: 'Attach a file' }));
      expect(bar()!.getAttribute('aria-valuenow')).toBe('0');
    });
  });
});
