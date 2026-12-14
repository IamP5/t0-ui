import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createCollapsibleController } from '@ui-sdk/angular/collapsible';
import { ExpandableText, ExpandableTextContent, ExpandableTextTrigger } from './expandable-text';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await agent.act({ steps: [{ ref, action, args }] });
  expect(result.ok, result.error?.message).toBe(true);
};

const imports = [ExpandableText, ExpandableTextContent, ExpandableTextTrigger];
const text = (attributes = '', trigger = '', content = '') => `
  <div t0ExpandableText ${attributes}>
    <p t0ExpandableTextContent ${content}>The whole text.</p>
    <button t0ExpandableTextTrigger ${trigger}></button>
  </div>`;
const root = () => document.querySelector<HTMLElement>('[t0ExpandableText]')!;
const content = () => document.querySelector<HTMLElement>('[t0ExpandableTextContent]')!;
const trigger = () => document.querySelector<HTMLButtonElement>('button[t0ExpandableTextTrigger]')!;
const clip = () => content().querySelector<HTMLElement>('.motion-collapse')!;
const open = () => trigger().getAttribute('aria-expanded') === 'true';

/** jsdom has no layout, so the heights are written here: the text, and the lines that show. */
function heights(text: number, shown: number): void {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const height = this.classList.contains('flow-root') ? text : shown;
    return { x: 0, y: 0, top: 0, left: 0, right: 100, bottom: height, width: 100, height } as DOMRect;
  });
}

describe('ExpandableText', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows three lines and a trigger that says it is closed', async () => {
    await render(text(), { imports });
    expect(root().style.getPropertyValue('--expandable-text-lines')).toBe('3');
    expect(content()).toHaveTextContent('The whole text.');
    expect(trigger()).toHaveAccessibleName('Show more');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens and closes with a press, Enter and Space, and says so in its label', async () => {
    const user = userEvent.setup();
    const states: boolean[] = [];
    await render(text('(openChange)="states.push($event)" (openChangeComplete)="states.push($event)"'), { imports, componentProperties: { states } });
    await user.click(trigger());
    expect([open(), content().hasAttribute('data-open')]).toEqual([true, true]);
    expect(trigger()).toHaveAccessibleName('Show less');
    await user.keyboard('{Enter}');
    expect([open(), content().hasAttribute('data-closed')]).toEqual([false, true]);
    await user.keyboard(' ');
    expect(open()).toBe(true);
    expect(states).toEqual([true, true, false, false, true, true]);
  });

  it('keeps the trigger in a page without layout', async () => {
    await render(text(), { imports });
    expect([trigger().hidden, content().hasAttribute('data-fade')]).toEqual([false, false]);
  });

  it('hides the trigger when the text fits', async () => {
    heights(60, 60);
    await render(text(), { imports });
    expect([trigger().hidden, content().hasAttribute('data-fade'), clip().hasAttribute('hidden')]).toEqual([true, false, false]);
  });

  it('fades text that does not fit, which the browser can find and open', async () => {
    heights(200, 60);
    await render(text(), { imports });
    expect([trigger().hidden, content().hasAttribute('data-fade'), clip().getAttribute('hidden')]).toEqual([false, true, 'until-found']);
    clip().dispatchEvent(new Event('beforematch', { bubbles: true }));
    await vi.waitFor(() => expect(open()).toBe(true));
    await vi.waitFor(() => expect([content().hasAttribute('data-fade'), clip().hasAttribute('hidden')]).toEqual([false, false]));
  });

  it('is driven by its input and by a controller', async () => {
    const shown = signal(false);
    const controller = createCollapsibleController();
    const { fixture } = await render(text('[(open)]="shown" [controller]="controller"'), { imports, componentProperties: { shown, controller } });
    shown.set(true);
    await fixture.whenStable();
    expect(open()).toBe(true);
    controller.close();
    await fixture.whenStable();
    expect([shown(), open()]).toEqual([false, false]);
  });

  it('is open at first with defaultOpen', async () => {
    await render(text('defaultOpen'), { imports });
    expect([open(), content().hasAttribute('data-open')]).toEqual([true, true]);
    await vi.waitFor(() => expect(trigger()).toHaveAttribute('aria-controls', content().id));
  });

  it('does not open for a press while it is disabled', async () => {
    const user = userEvent.setup();
    await render(text('disabled'), { imports });
    await user.click(trigger());
    expect([open(), trigger().getAttribute('aria-disabled')]).toEqual([false, 'true']);
  });

  it('takes lines, labels and classes', async () => {
    await render(text('[lines]="5" class="gap-4"', 'more="Read on" less="Stop" variant="outline" size="sm" class="mt-2"', 'class="text-lg"'), { imports });
    expect(root().style.getPropertyValue('--expandable-text-lines')).toBe('5');
    expect(root()).toHaveClass('gap-4');
    expect(root()).not.toHaveClass('gap-1');
    expect(trigger()).toHaveAccessibleName('Read on');
    expect(trigger()).toHaveAttribute('data-variant', 'outline');
    expect(trigger()).toHaveClass('mt-2');
    expect(content()).toHaveClass('text-lg');
  });

  it('is found by its label and driven by an agent', async () => {
    await render(text(), { imports });
    expect(entries()).toEqual([expect.objectContaining({ component: 'collapsible', label: 'Show more', open: false })]);
    await act('Show more', 'setOpen', true);
    await vi.waitFor(() => expect(open()).toBe(true));
    expect(entries()).toEqual([expect.objectContaining({ component: 'collapsible', label: 'Show less', open: true })]);
  });
});
