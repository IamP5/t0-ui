// The demos of the card stack page, as a reader without a pointer uses them: each swipe is also behind
// a visible button, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { CardStackDemo } from '../card-stack-demo';
import { CardStackChoiceDemo } from './choice-demo';
import { CardStackControlledDemo } from './controlled-demo';
import { CardStackListDemo } from './list-demo';
import { PAGE_TEXT } from '../../../../../registry/testing/announcers';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, stack: string, top: string])[] = [
  ['card-stack', CardStackDemo, 'Places to visit', 'Lisbon'],
  ['card-stack-choice', CardStackChoiceDemo, 'Invitations', 'Design review'],
  ['card-stack-controlled', CardStackControlledDemo, 'Candidates', 'Marco Bianchi'],
  ['card-stack-list', CardStackListDemo, 'Tips', 'Press ? to see every shortcut'],
];
const cards = () => [...document.querySelectorAll('[data-card-stack-item]')];
const top = () => cards().filter((card) => !card.hasAttribute('inert')).map((card) => card.getAttribute('aria-label')).join();
const button = (name: string) => screen.getByRole('button', { name });

describe('card stack demos', () => {
  it.each(DEMOS)('%s names its stack and its cards, and has a button outside the cards', async (_key, demo, stack, first) => {
    const { container } = await render(demo);
    expect(screen.getByRole('group', { name: stack }).getAttribute('data-slot')).toBe('card-stack');
    expect(top()).toBe(first);
    for (const card of cards()) expect(card.getAttribute('aria-label')).toBe(card.querySelector('[data-slot="card-title"]')!.textContent!.trim());
    expect([...container.querySelectorAll('button')].filter((each) => !each.closest('[data-card-stack-item]')).length).toBeGreaterThan(0);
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

  it('goes through the places, brings one back, and starts over', async () => {
    const user = userEvent.setup();
    await render(CardStackDemo);
    await user.click(button('Skip'));
    await user.click(button('Save'));
    expect(top()).toBe('Oaxaca');
    await user.click(button('Undo'));
    expect(top()).toBe('Kyoto');
    for (let card = 0; card < 3; card++) await user.click(button('Save'));
    expect([top(), button('Save').getAttribute('aria-disabled'), document.activeElement]).toEqual(['', 'true', button('Save')]);
    await user.click(button('Start over'));
    expect([top(), document.activeElement?.getAttribute('aria-label')]).toEqual(['Lisbon', 'Lisbon']);
    expect(screen.queryByText('That was the last place', PAGE_TEXT)).toBeNull();
  });

  it('writes the shortlist from the cards that went right', async () => {
    const user = userEvent.setup();
    await render(CardStackControlledDemo);
    expect(screen.queryByText('Ada Osei', { selector: 'p' })).not.toBeNull();
    await user.click(button('Pass'));
    await user.click(button('Shortlist'));
    expect(screen.queryByText('Ada Osei, Yuki Tanaka')).not.toBeNull();
  });

  it('never runs out of tips, and keeps few of them on the page', async () => {
    const user = userEvent.setup();
    await render(CardStackListDemo);
    const seen = [top()];
    for (let tip = 0; tip < 6; tip++) {
      await user.click(button('Next tip'));
      seen.push(top());
    }
    expect(seen.slice(4)).toEqual(seen.slice(0, 3));
    expect(cards()).toHaveLength(5);
  });
});
