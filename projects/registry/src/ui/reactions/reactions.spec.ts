import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createToggleGroupController, type ToggleGroupValueChange } from '@ui-sdk/angular/toggle';
import { Reaction, ReactionCount, Reactions } from './reactions';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [Reaction, ReactionCount, Reactions];
const row = (attributes = 'multiple') => `
  <div t0Reactions aria-label="Reactions" ${attributes}>
    <button t0Reaction value="up"><span role="img" aria-label="Thumbs up">👍</span> <span t0ReactionCount [value]="3"></span></button>
    <button t0Reaction value="heart"><span role="img" aria-label="Heart">❤️</span> <span t0ReactionCount [value]="12"></span></button>
    <button t0Reaction value="eyes"><span role="img" aria-label="Eyes">👀</span></button>
  </div>`;
const reaction = (name: RegExp) => screen.getByRole('button', { name });
const pressed = () =>
  screen
    .getAllByRole('button')
    .filter((element) => element.getAttribute('aria-pressed') === 'true')
    .map((element) => element.getAttribute('value'));
const emoji = (name: RegExp) => reaction(name).firstElementChild!;

@Component({
  imports,
  template: `
    <div t0Reactions multiple [(value)]="mine" (beforeValueChange)="before($event)" aria-label="Reactions">
      <button t0Reaction value="up">
        <span role="img" aria-label="Thumbs up">👍</span>
        <span t0ReactionCount [value]="9 + (mine().includes('up') ? 1 : 0)"></span>
      </button>
      <button t0Reaction value="heart">
        <span role="img" aria-label="Heart">❤️</span>
        <span t0ReactionCount [value]="1 + (mine().includes('heart') ? 1 : 0)"></span>
      </button>
    </div>
  `,
})
class Host {
  readonly mine = signal<string[]>(['heart']);
  refuse = false;

  before(change: ToggleGroupValueChange) {
    if (this.refuse) change.cancel();
  }
}

describe('Reactions', () => {
  it('takes several reactions from one person with `multiple`', async () => {
    const user = userEvent.setup();
    const values: string[][] = [];
    await render(row('multiple (valueChange)="values.push($event)"'), { imports, componentProperties: { values } });
    await user.click(reaction(/Heart/));
    await user.click(reaction(/Thumbs up/));
    await user.click(reaction(/Heart/));
    expect(values).toEqual([['heart'], ['up', 'heart'], ['up']]);
    expect(pressed()).toEqual(['up']);
  });

  it('takes one without `multiple`, and a second press takes it back', async () => {
    const user = userEvent.setup();
    await render(row(''), { imports });
    await user.click(reaction(/Heart/));
    await user.click(reaction(/Eyes/));
    expect(pressed()).toEqual(['eyes']);
    await user.click(reaction(/Eyes/));
    expect(pressed()).toEqual([]);
  });

  it('names a reaction by its emoji and its count, and counts with the person', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    expect(reaction(/^Thumbs up 9$/)).toHaveAttribute('aria-pressed', 'false');
    await user.click(reaction(/Thumbs up/));
    await fixture.whenStable();
    expect(reaction(/^Thumbs up 10$/)).toHaveAttribute('aria-pressed', 'true');
    expect(fixture.componentInstance.mine()).toEqual(['up', 'heart']);
  });

  it('keeps the reaction and the count when the app refuses the change', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    fixture.componentInstance.refuse = true;
    await user.click(reaction(/Thumbs up/));
    await fixture.whenStable();
    expect(reaction(/^Thumbs up 9$/)).toHaveAttribute('aria-pressed', 'false');
    expect(emoji(/Thumbs up/)).not.toHaveClass('motion-pop');
  });

  it('pops an emoji that becomes pressed, not one that is pressed at first or let go of', async () => {
    const user = userEvent.setup();
    await render(Host);
    expect(emoji(/Heart/)).not.toHaveClass('motion-pop');
    await user.click(reaction(/Heart/));
    expect(emoji(/Heart/)).not.toHaveClass('motion-pop');
    await user.click(reaction(/Heart/));
    expect(emoji(/Heart/)).toHaveClass('motion-pop');
    expect(emoji(/Thumbs up/)).not.toHaveClass('motion-pop');
  });

  it('is one tab stop, and the arrow keys move without pressing', async () => {
    const user = userEvent.setup();
    await render(`${row()}<button>After</button>`, { imports });
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(reaction(/Heart/)).toHaveFocus();
    expect(pressed()).toEqual([]);
    await user.keyboard('{Enter}');
    expect(pressed()).toEqual(['heart']);
    await user.tab();
    expect(reaction(/After/)).toHaveFocus();
  });

  it('writes a count short, or in the format and the language it is given', async () => {
    await render(
      `<span id="short" t0ReactionCount [value]="1234"></span>
       <span id="full" t0ReactionCount [value]="1234" [format]="{}" locale="de-DE"></span>`,
      { imports },
    );
    const text = (id: string) => document.querySelector(`#${id} .sr-only`)!.textContent;
    expect([text('short'), text('full')]).toEqual(['1.2K', '1.234']);
  });

  it('works alone, without a group', async () => {
    const user = userEvent.setup();
    const seen: unknown[] = [];
    await render(`<button t0Reaction defaultPressed (pressedChange)="seen.push($event)">🌱 Alone</button>`, {
      imports,
      componentProperties: { seen },
    });
    await user.click(reaction(/Alone/));
    expect(seen).toEqual([false]);
  });

  it('is driven by a controller', async () => {
    const controller = createToggleGroupController();
    const { fixture } = await render(row('multiple [controller]="controller"'), { imports, componentProperties: { controller } });
    controller.setValue(['up', 'eyes']);
    await fixture.whenStable();
    expect(pressed()).toEqual(['up', 'eyes']);
  });

  it('lets a user class win on each part', async () => {
    await render(
      `<div t0Reactions class="gap-4" aria-label="R"><button t0Reaction class="h-10 rounded-none">A <span t0ReactionCount class="flex" [value]="1"></span></button></div>`,
      { imports },
    );
    expect(screen.getByRole('group')).toHaveClass('gap-4');
    expect(screen.getByRole('group')).not.toHaveClass('gap-1.5');
    expect(reaction(/A/)).toHaveClass('h-10', 'rounded-none');
    expect(reaction(/A/)).not.toHaveClass('h-7');
    expect(document.querySelector('[data-slot="reaction-count"]')).not.toHaveClass('inline-flex');
  });

  it('lets an agent find the group by name and react by the values', async () => {
    await render(row(), { imports });
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    const result = await agent.act({ steps: [{ ref: 'Reactions', action: 'setValue', args: [['up', 'heart']] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(pressed()).toEqual(['up', 'heart']);
  });
});
