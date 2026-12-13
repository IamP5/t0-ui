import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import { Button } from '@/components/ui/button/button';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';
import { scaled } from '../../../testing/timeouts';

const imports = [Button, Tooltip, TooltipContent, TooltipTrigger];

const toolbar = (contentAttrs = '') => `
  <ng-container t0Tooltip>
    <button t0Button t0TooltipTrigger variant="outline" size="icon">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
    </button>
    <div t0TooltipContent ${contentAttrs}>Add to library</div>
  </ng-container>
  <ng-container t0Tooltip>
    <button t0Button t0TooltipTrigger>Share</button>
    <div t0TooltipContent>Anyone with the link can view</div>
  </ng-container>`;

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Tooltip', () => {
  it('names an icon-only trigger and describes a trigger with text', async () => {
    await render(toolbar(), { imports });
    await settle();
    const add = await screen.findByRole('button', { name: 'Add to library' });
    expect(add).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Share' })).toHaveAccessibleDescription(
      'Anyone with the link can view',
    );
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens on keyboard focus, and Escape closes it while focus stays', async () => {
    const user = userEvent.setup();
    await render(toolbar(), { imports });
    await user.tab();
    const add = screen.getByRole('button', { name: 'Add to library' });
    expect(add).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Add to library');

    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Anyone with the link can view');

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Share' })).toHaveFocus();
  });

  it('waits for the ui-sdk delay under the pointer, and opens at once when `delay` is 0', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Tooltip>
         <button t0TooltipTrigger>Share</button>
         <div t0TooltipContent>Anyone with the link can view</div>
       </ng-container>
       <ng-container t0Tooltip [delay]="0">
         <button t0TooltipTrigger>Export</button>
         <div t0TooltipContent>Download a copy</div>
       </ng-container>`,
      { imports },
    );
    // For 400ms after a tooltip closes, also one of an earlier test, the next opens at once.
    const forgets = () => new Promise((resolve) => setTimeout(resolve, 450));
    await forgets();
    await user.hover(screen.getByRole('button', { name: 'Share' }));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(await screen.findByRole('tooltip', undefined, { timeout: scaled(3000) })).toHaveTextContent(
      'Anyone with the link can view',
    );

    await user.pointer({ target: document.body, coords: { clientX: 500, clientY: 500 } });
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    await forgets();

    await user.hover(screen.getByRole('button', { name: 'Export' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Download a copy');
  });

  it('animates with effects timing, carries an arrow, and lets a user class win', async () => {
    const user = userEvent.setup();
    await render(toolbar('class="px-2 text-sm"'), { imports });
    await user.tab();
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveClass('motion-effects', 'motion-zoom', 'px-2', 'text-sm');
    expect(tooltip).not.toHaveClass('px-3');
    expect(tooltip).not.toHaveClass('text-xs');
    expect(tooltip.querySelector('[data-slot="tooltip-arrow"]')).toBeInTheDocument();
  });

  it('lets an agent find an icon button by its tooltip, show the tooltip, hide it and press the button', async () => {
    await render(
      `${toolbar().replace('size="icon"', 'size="icon" (action)="addedBy = $event.source"')}
       <output>Added by {{ addedBy }}</output>`,
      { imports, componentProperties: { addedBy: 'nobody' } },
    );
    await settle();
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    // A closed tooltip on a button is not listed. The button carries its name.
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['button', 'Add to library', ['press']],
      ['button', 'Share', ['press']],
    ]);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // A label the button shares with its tooltip names the button, so the tooltip goes by its ref.
    const tooltips = await agent.query({ kind: 'tooltip' });
    if ('error' in tooltips) throw new Error(tooltips.error);
    const tooltip = tooltips.find((entry) => entry.label === 'Add to library');
    const shown = await agent.act({ steps: [{ ref: tooltip!.ref, action: 'setOpen', args: [true] }] });
    expect(shown.ok, shown.error?.message).toBe(true);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Add to library');

    const hidden = await agent.act({ steps: [{ ref: tooltip!.ref, action: 'setOpen', args: [false] }] });
    expect(hidden.ok, hidden.error?.message).toBe(true);
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());

    expect(screen.getByText('Added by nobody')).toBeInTheDocument();
    const pressed = await agent.act({ steps: [{ ref: 'Add to library', action: 'press' }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    expect(await screen.findByText('Added by agent')).toBeInTheDocument();
  });
});
