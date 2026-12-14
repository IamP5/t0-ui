// The demos of the reactions page, as a reader sees them: each reaction with its name, its count and
// its state, a press that counts the person in, the picker, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ReactionsDemo } from '../reactions-demo';
import { ReactionsDisabledDemo } from './disabled-demo';
import { ReactionsIconsDemo } from './icons-demo';
import { ReactionsPickerDemo } from './picker-demo';
import { ReactionsSingleDemo } from './single-demo';

// Every demo with the name and the count of each of its reactions, `*` after one given at first.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, reactions: readonly string[]])[] = [
  ['reactions', ReactionsDemo, ['Thumbs up 9', 'Heart 5*', 'Party 2', 'Eyes 19']],
  ['reactions-single', ReactionsSingleDemo, ['Helpful 118', 'So-so 23', 'Not helpful 9']],
  ['reactions-picker', ReactionsPickerDemo, ['Thumbs up 3', 'Party 1']],
  ['reactions-icons', ReactionsIconsDemo, ['Like 12', 'Love 8*', 'Save 1']],
  ['reactions-disabled', ReactionsDisabledDemo, ['Heart 31*', 'Party 8']],
];

const shown = (container: Element): string[] =>
  [...container.querySelectorAll('button[t0Reaction]')].map((reaction) => {
    const name = reaction.querySelector('[role="img"]')!.getAttribute('aria-label');
    const count = reaction.querySelector('[t0ReactionCount] .sr-only')!.textContent;
    return `${name} ${count}${reaction.getAttribute('aria-pressed') === 'true' ? '*' : ''}`;
  });
const press = async (name: string) => userEvent.setup().click(await screen.findByRole('button', { name }));

// jsdom has no top layer and hides each `popover` element in its default stylesheet.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

describe('reactions demos', () => {
  it.each(DEMOS)('%s draws its reactions with their names, counts and state', async (_key, demo, reactions) => {
    const { container } = await render(demo);
    expect(shown(container)).toEqual(reactions);
    for (const reaction of reactions) expect(screen.getByRole('button', { name: reaction.replace('*', '') })).toBeTruthy();
    expect(screen.getByRole('group', { name: /Reactions|Was this page helpful\?/ })).toBeTruthy();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('counts the person in and out', async () => {
    const { container, fixture } = await render(ReactionsDemo);
    await press('Thumbs up 9');
    await press('Heart 5');
    await fixture.whenStable();
    expect(shown(container)).toEqual(['Thumbs up 10*', 'Heart 4', 'Party 2', 'Eyes 19']);
  });

  it('moves the one answer of a person', async () => {
    const { container, fixture } = await render(ReactionsSingleDemo);
    await press('Helpful 118');
    await press('So-so 23');
    await fixture.whenStable();
    expect(shown(container)).toEqual(['Helpful 118', 'So-so 24*', 'Not helpful 9']);
  });

  it('adds a reaction from the picker, and takes it away with the last person', async () => {
    const { container, fixture } = await render(ReactionsPickerDemo);
    await press('Add a reaction');
    await press('Rocket');
    await fixture.whenStable();
    expect(shown(container)).toEqual(['Thumbs up 3', 'Party 1', 'Rocket 1*']);
    await press('Rocket 1');
    await vi.waitFor(() => expect(shown(container)).toEqual(['Thumbs up 3', 'Party 1']));
  });

  it('changes nothing in the disabled group', async () => {
    const { container } = await render(ReactionsDisabledDemo);
    await userEvent.setup({ pointerEventsCheck: 0 }).click(screen.getByRole('button', { name: 'Party 8' }));
    expect(shown(container)).toEqual(['Heart 31*', 'Party 8']);
  });
});
