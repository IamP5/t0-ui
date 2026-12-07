import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { PopupLazy } from '@/lib/popup';
import {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from './popover';

const imports = [
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
];

const dimensions = (contentAttrs = '') => `
  <ng-container t0Popover>
    <button t0PopoverTrigger variant="outline">Dimensions</button>
    <div t0PopoverContent ${contentAttrs}>
      <div t0PopoverArrow></div>
      <div t0PopoverHeader>
        <h2 t0PopoverTitle>Size</h2>
        <p t0PopoverDescription>Set the layer size.</p>
      </div>
      <input aria-label="Width" />
      <button t0PopoverClose variant="secondary">Done</button>
    </div>
  </ng-container>`;

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Popover', () => {
  it('opens a dialog named by its title and described by its description', async () => {
    const user = userEvent.setup();
    await render(dimensions(), { imports });
    const trigger = screen.getByRole('button', { name: 'Dimensions' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(trigger);
    const popover = screen.getByRole('dialog', { name: 'Size' });
    expect(popover).toHaveAccessibleDescription('Set the layer size.');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', popover.id);
    expect(screen.getByRole('textbox', { name: 'Width' })).toHaveFocus();
    expect(popover.querySelector('[data-slot="popover-arrow"]')).toBeInTheDocument();
  });

  it('opens with Enter and Space, and Escape returns focus to the trigger', async () => {
    const user = userEvent.setup();
    await render(dimensions(), { imports });
    const trigger = screen.getByRole('button', { name: 'Dimensions' });
    for (const key of ['{Enter}', ' ']) {
      trigger.focus();
      await user.keyboard(key);
      expect(screen.getByRole('dialog', { name: 'Size' })).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    }
  });

  it('closes when Tab moves focus past its last field', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Popover>
        <button t0PopoverTrigger variant="outline">Dimensions</button>
        <div t0PopoverContent>
          <h2 t0PopoverTitle>Size</h2>
          <input aria-label="Width" />
          <input aria-label="Height" />
        </div>
      </ng-container>
      <button>Next</button>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'Dimensions' });
    await user.click(trigger);
    screen.getByRole('textbox', { name: 'Height' }).focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes from its close button and returns focus', async () => {
    const user = userEvent.setup();
    await render(dimensions(), { imports });
    const trigger = screen.getByRole('button', { name: 'Dimensions' });
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('styles its trigger and close as buttons, and lets a user class win', async () => {
    const user = userEvent.setup();
    await render(dimensions('class="w-96 p-4"'), { imports });
    const trigger = screen.getByRole('button', { name: 'Dimensions' });
    expect(trigger).toHaveAttribute('data-variant', 'outline');
    expect(trigger).toHaveClass('border-border');
    await user.click(trigger);
    const popover = screen.getByRole('dialog', { name: 'Size' });
    expect(popover).toHaveClass('w-96', 'p-4', 'motion-presence', 'motion-zoom', 'motion-slide');
    expect(popover).not.toHaveClass('w-72');
    expect(popover).not.toHaveClass('p-2.5');
    expect(screen.getByRole('button', { name: 'Done' })).toHaveAttribute('data-variant', 'secondary');
  });

  it('leaves a trigger without a variant unstyled', async () => {
    await render(
      `<ng-container t0Popover>
        <button t0PopoverTrigger class="underline">Info</button>
        <div t0PopoverContent><h2 t0PopoverTitle>Info</h2></div>
      </ng-container>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'Info' });
    expect(trigger.getAttribute('class')).toBe('underline');
    expect(trigger).not.toHaveAttribute('data-variant');
  });

  it('builds lazy content on first open and still names the popover by its title', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Popover>
        <button t0PopoverTrigger>Filters</button>
        <div t0PopoverContent class="w-80">
          <ng-template t0PopupLazy>
            <h2 t0PopoverTitle>Filter rows</h2>
            <input aria-label="Status" />
          </ng-template>
        </div>
      </ng-container>`,
      { imports: [...imports, PopupLazy] },
    );
    expect(screen.queryByText('Filter rows')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    expect(screen.getByRole('dialog', { name: 'Filter rows' })).toHaveClass('w-80');
    expect(await screen.findByRole('textbox', { name: 'Status' })).toHaveFocus();
  });

  it('lets an agent open it by its trigger name and close it by pressing Done', async () => {
    await render(dimensions(), { imports });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['popover', 'Dimensions', ['setOpen', 'press']],
    ]);
    const trigger = screen.getByRole('button', { name: 'Dimensions' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    const opened = await agent.act({ steps: [{ ref: 'Dimensions', action: 'press' }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    expect(screen.getByRole('dialog', { name: 'Size' })).toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // An open popover is named by its title, not by its trigger.
    const closed = await agent.act({ steps: [{ ref: 'Size', action: 'press', args: ['Done'] }] });
    expect(closed.ok, closed.error?.message).toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});
