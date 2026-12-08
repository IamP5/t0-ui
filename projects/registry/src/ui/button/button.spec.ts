import { signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import { Button } from './button';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Button', () => {
  it('renders a native button with its name and a button type', async () => {
    await render(`<button t0Button>Save</button>`, { imports: [Button] });
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('data-slot', 'button');
    expect(button).not.toHaveAttribute('aria-disabled');
  });

  it('sets data-variant and data-size hooks, with default and given values', async () => {
    await render(
      `<button t0Button>Default</button>
       <button t0Button variant="outline" size="sm">Outline</button>`,
      { imports: [Button] },
    );
    const plain = screen.getByRole('button', { name: 'Default' });
    expect(plain).toHaveAttribute('data-variant', 'default');
    expect(plain).toHaveAttribute('data-size', 'default');
    const outline = screen.getByRole('button', { name: 'Outline' });
    expect(outline).toHaveAttribute('data-variant', 'outline');
    expect(outline).toHaveAttribute('data-size', 'sm');
    expect(outline).toHaveClass('border-border', 'h-7');
  });

  it('trims its padding beside an inline icon, and takes the group radius inside a button group', async () => {
    await render(
      `<button t0Button>Default</button>
       <button t0Button size="xs">Small</button>
       <button t0Button size="icon-sm" aria-label="Add">+</button>`,
      { imports: [Button] },
    );
    expect(screen.getByRole('button', { name: 'Default' })).toHaveClass(
      'has-data-[icon=inline-start]:ps-2',
      'has-data-[icon=inline-end]:pe-2',
    );
    expect(screen.getByRole('button', { name: 'Small' })).toHaveClass(
      'has-data-[icon=inline-start]:ps-1.5',
      'has-data-[icon=inline-end]:pe-1.5',
      'in-data-[slot=button-group]:rounded-lg',
    );
    expect(screen.getByRole('button', { name: 'Add' })).toHaveClass('in-data-[slot=button-group]:rounded-lg');
  });

  it('lets a user class win over a conflicting variant class', async () => {
    await render(`<button t0Button class="px-8 bg-red-500">Wide</button>`, { imports: [Button] });
    const button = screen.getByRole('button', { name: 'Wide' });
    expect(button).toHaveClass('px-8', 'bg-red-500', 'motion-press');
    expect(button).not.toHaveClass('px-2.5');
    expect(button).not.toHaveClass('bg-primary');
  });

  it('keeps a link a link, and a disabled link leaves the tab order', async () => {
    await render(
      `<a t0Button variant="link" href="/docs">Docs</a>
       <a t0Button href="/changelog" disabled>Changelog</a>`,
      { imports: [Button] },
    );
    expect(screen.getByRole('link', { name: 'Docs' })).toHaveAttribute('href', '/docs');
    const disabled = screen.getByRole('link', { name: 'Changelog' });
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    expect(disabled).toHaveAttribute('data-disabled');
  });

  it('emits action on click, Enter and Space', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    await render(`<button t0Button (action)="action($event.source)">Run</button>`, {
      imports: [Button],
      componentProperties: { action },
    });
    const button = screen.getByRole('button', { name: 'Run' });
    await user.click(button);
    button.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    // jsdom events are untrusted, so ui-sdk reports their source as "programmatic".
    expect(action).toHaveBeenCalledTimes(3);
  });

  it('stays pending while the action runs, and ignores presses meanwhile', async () => {
    const user = userEvent.setup();
    let resolve!: () => void;
    const action = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    await render(
      `<button t0Button #save="t0Button" (action)="$event.waitUntil(action())">
         <span data-show="idle">Save</span><span data-show="pending">Saving</span>
       </button>
       <output>{{ save.state().pending ? 'pending' : 'idle' }}</output>`,
      { imports: [Button], componentProperties: { action } },
    );
    const button = screen.getByRole('button', { name: /Save/ });
    await user.click(button);
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('data-pending');
    expect(await screen.findByText('pending', { selector: 'output' })).toBeInTheDocument();
    await user.click(button);
    expect(action).toHaveBeenCalledTimes(1);
    resolve();
    await settle();
    expect(button).not.toHaveAttribute('data-pending');
    expect(button).not.toHaveAttribute('aria-busy');
    expect(await screen.findByText('idle', { selector: 'output' })).toBeInTheDocument();
  });

  it('forwards disabled to the native button', async () => {
    await render(`<button t0Button disabled>Off</button>`, { imports: [Button] });
    const button = screen.getByRole('button', { name: 'Off' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('data-disabled');
  });

  it('lets an agent find and press it by name', async () => {
    const draft = signal('Draft');
    await render(
      `<button t0Button (action)="draft.set('Published by the ' + $event.source)">Publish</button>
       <button t0Button variant="ghost" size="icon" aria-label="Delete draft">x</button>
       <output aria-label="Post">{{ draft() }}</output>`,
      { imports: [Button], componentProperties: { draft } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => entry.label)).toEqual(
      expect.arrayContaining(['Publish', 'Delete draft']),
    );
    const post = screen.getByRole('status', { name: 'Post' });
    expect(post).toHaveTextContent('Draft');
    const result = await agent.act({ steps: [{ ref: 'Publish', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    await waitFor(() => expect(post).toHaveTextContent('Published by the agent'));
  });
});
