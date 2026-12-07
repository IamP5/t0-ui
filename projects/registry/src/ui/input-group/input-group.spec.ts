import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Input } from '@/components/ui/input/input';
import { Textarea } from '@/components/ui/textarea/textarea';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from './input-group';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const imports = [
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
];

const classesOf = (element: Element) => [...element.classList].sort();

describe('InputGroup', () => {
  it('focuses its field when its text is pressed, and leaves a pressed button alone', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    await render(
      `<div t0InputGroup>
         <div t0InputGroupAddon><span t0InputGroupText>https://</span></div>
         <input t0InputGroupInput aria-label="Website" />
         <div t0InputGroupAddon align="inline-end">
           <button t0InputGroupButton (action)="action()">Copy</button>
         </div>
       </div>`,
      { imports, componentProperties: { action } },
    );
    const box = screen.getByRole('textbox', { name: 'Website' });
    await user.click(screen.getByText('https://'));
    expect(box).toHaveFocus();

    const copy = screen.getByRole('button', { name: 'Copy' });
    await user.click(copy);
    expect(action).toHaveBeenCalledTimes(1);
    expect(copy).toHaveFocus();
  });

  it('focuses a textarea when an addon under it is pressed', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0InputGroup>
         <textarea t0InputGroupTextarea aria-label="Prompt"></textarea>
         <div t0InputGroupAddon align="block-end"><span t0InputGroupText>52% used</span></div>
       </div>`,
      { imports },
    );
    await user.click(screen.getByText('52% used'));
    expect(screen.getByRole('textbox', { name: 'Prompt' })).toHaveFocus();
  });

  it('marks the group filled and disabled from its field', async () => {
    const user = userEvent.setup();
    const { container } = await render(
      `<div t0InputGroup id="open"><input t0InputGroupInput aria-label="Name" /></div>
       <div t0InputGroup id="off"><input t0InputGroupInput aria-label="Locked" disabled /></div>`,
      { imports },
    );
    const open = container.querySelector('#open')!;
    expect(open).toHaveAttribute('data-slot', 'input-group');
    expect(open).not.toHaveAttribute('data-filled');
    expect(open).not.toHaveAttribute('data-disabled');
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Ada');
    expect(open).toHaveAttribute('data-filled', '');

    expect(screen.getByRole('textbox', { name: 'Locked' })).toBeDisabled();
    expect(container.querySelector('#off')).toHaveAttribute('data-disabled', '');
  });

  it('reports typing through valueChange, for the input and the textarea', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(
      `<div t0InputGroup><input t0InputGroupInput aria-label="City" (valueChange)="change('city', $event)" /></div>
       <div t0InputGroup><textarea t0InputGroupTextarea aria-label="Note" (valueChange)="change('note', $event)"></textarea></div>`,
      { imports, componentProperties: { change } },
    );
    await user.type(screen.getByRole('textbox', { name: 'City' }), 'Oslo');
    expect(change).toHaveBeenLastCalledWith('city', 'Oslo');
    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Hi');
    expect(change).toHaveBeenLastCalledWith('note', 'Hi');
  });

  it('gives a button the ghost look at size xs unless told otherwise, and never submits by default', async () => {
    await render(
      `<div t0InputGroup>
         <input t0InputGroupInput aria-label="Query" />
         <div t0InputGroupAddon align="inline-end">
           <button t0InputGroupButton>Clear</button>
           <button t0InputGroupButton variant="secondary" size="icon-sm" aria-label="Go"></button>
         </div>
       </div>`,
      { imports },
    );
    const clear = screen.getByRole('button', { name: 'Clear' });
    expect(clear).toHaveAttribute('type', 'button');
    expect(clear).toHaveAttribute('data-variant', 'ghost');
    expect(clear).toHaveAttribute('data-size', 'xs');
    expect(clear).toHaveClass('h-6', 'hover:bg-muted');
    const go = screen.getByRole('button', { name: 'Go' });
    expect(go).toHaveAttribute('data-variant', 'secondary');
    expect(go).toHaveAttribute('data-size', 'icon-sm');
    expect(go).toHaveClass('size-8', 'bg-secondary');
  });

  it('places an addon by its align input, at the start by default', async () => {
    await render(
      `<div t0InputGroup>
         <input t0InputGroupInput aria-label="Amount" />
         <div t0InputGroupAddon>$</div>
         <div t0InputGroupAddon align="block-end">USD</div>
       </div>`,
      { imports },
    );
    const start = screen.getByText('$');
    expect(start).toHaveAttribute('data-slot', 'input-group-addon');
    expect(start).toHaveAttribute('data-align', 'inline-start');
    expect(start).toHaveClass('order-first', 'pl-2');
    const end = screen.getByText('USD');
    expect(end).toHaveAttribute('data-align', 'block-end');
    expect(end).toHaveClass('order-last', 'w-full');
  });

  it('lets a user class win on every part', async () => {
    const { container } = await render(
      `<div t0InputGroup class="h-10">
         <input t0InputGroupInput aria-label="Wide" class="px-4" />
         <div t0InputGroupAddon class="gap-4"><span t0InputGroupText class="text-xs">kg</span></div>
       </div>`,
      { imports },
    );
    const group = container.querySelector('[data-slot="input-group"]')!;
    expect(group).toHaveClass('h-10');
    expect(group).not.toHaveClass('h-8');
    const box = screen.getByRole('textbox', { name: 'Wide' });
    expect(box).toHaveClass('px-4');
    expect(box).not.toHaveClass('px-2.5');
    const addon = container.querySelector('[data-slot="input-group-addon"]')!;
    expect(addon).toHaveClass('gap-4');
    expect(addon).not.toHaveClass('gap-2');
    expect(screen.getByText('kg')).toHaveClass('text-xs');
    expect(screen.getByText('kg')).not.toHaveClass('text-sm');
  });

  // The group's field is a t0Input or a t0Textarea with its border, radius, ring and fill taken
  // off. Everything else it draws must stay what those parts draw.
  it('draws its field as t0Input and t0Textarea do, without their border, radius, ring and fill', async () => {
    await render(
      `<input t0Input aria-label="Plain input" />
       <textarea t0Textarea aria-label="Plain textarea"></textarea>
       <div t0InputGroup>
         <input t0InputGroupInput aria-label="Grouped input" />
         <textarea t0InputGroupTextarea aria-label="Grouped textarea"></textarea>
       </div>`,
      { imports: [...imports, Input, Textarea] },
    );
    const named = (name: string) => screen.getByRole('textbox', { name });
    const stripped = [
      'rounded-lg',
      'border',
      'focus-visible:ring-3',
      'aria-invalid:ring-3',
      'disabled:bg-input/50',
      'dark:bg-input/30',
      'dark:disabled:bg-input/80',
    ];
    const added = [
      'flex-1',
      'rounded-none',
      'border-0',
      'shadow-none',
      'ring-0',
      'focus-visible:ring-0',
      'aria-invalid:ring-0',
      'disabled:bg-transparent',
      'dark:bg-transparent',
      'dark:disabled:bg-transparent',
    ];
    const expected = (plain: Element, more: string[] = []) =>
      [...classesOf(plain).filter((name) => !stripped.includes(name)), ...added, ...more].sort();

    expect(classesOf(named('Grouped input'))).toEqual(expected(named('Plain input')));
    expect(classesOf(named('Grouped textarea'))).toEqual(expected(named('Plain textarea'), ['resize-none']));
  });

  it('lets an agent find the field, the textarea and the button by name, fill them and press', async () => {
    const change = vi.fn();
    const action = vi.fn();
    await render(
      `<div t0InputGroup>
         <div t0InputGroupAddon><span t0InputGroupText>https://</span></div>
         <input t0InputGroupInput aria-label="Website" (valueChange)="change('website', $event)" />
         <div t0InputGroupAddon align="inline-end">
           <button t0InputGroupButton (action)="action($event.source)">Copy</button>
         </div>
       </div>
       <div t0InputGroup>
         <textarea t0InputGroupTextarea aria-label="Prompt" (valueChange)="change('prompt', $event)"></textarea>
       </div>`,
      { imports, componentProperties: { change, action } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => `${entry.component} ${entry.label}`).sort()).toEqual([
      'button Copy',
      'input Website',
      'textarea Prompt',
    ]);

    const result = await agent.act({
      steps: [
        { ref: 'Website', action: 'setValue', args: ['example.com'] },
        { ref: 'Prompt', action: 'setValue', args: ['Summarize this page'] },
        { ref: 'Copy', action: 'press' },
        { ref: 'Website', action: 'clear' },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(change).toHaveBeenCalledWith('website', 'example.com');
    expect(screen.getByRole('textbox', { name: 'Website' })).toHaveValue('');
    expect(screen.getByRole('textbox', { name: 'Prompt' })).toHaveValue('Summarize this page');
    expect(change).toHaveBeenCalledWith('prompt', 'Summarize this page');
    expect(action).toHaveBeenCalledExactlyOnceWith('agent');
  });
});
