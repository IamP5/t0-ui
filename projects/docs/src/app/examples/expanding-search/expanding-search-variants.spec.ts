// The demos of the expanding search page, as a reader sees them: a button with a name that opens the
// input, a list it filters, a key that opens it and a form, and each demo clean through ui-sdk's
// bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ExpandingSearchDemo } from '../expanding-search-demo';
import { ExpandingSearchFilterDemo } from './filter-demo';
import { ExpandingSearchFormDemo } from './form-demo';
import { ExpandingSearchHeaderDemo } from './header-demo';
import { ExpandingSearchShortcutDemo } from './shortcut-demo';

// Every demo that is closed at first, with the name of its search.
const CLOSED: readonly (readonly [key: string, demo: Type<unknown>, name: string])[] = [
  ['expanding-search', ExpandingSearchDemo, 'Search projects'],
  ['expanding-search-header', ExpandingSearchHeaderDemo, 'Search projects'],
  ['expanding-search-filter', ExpandingSearchFilterDemo, 'Search people'],
  ['expanding-search-shortcut', ExpandingSearchShortcutDemo, 'Search the docs'],
];
const DEMOS = [...CLOSED.map(([key, demo]) => [key, demo] as const), ['expanding-search-form', ExpandingSearchFormDemo] as const];

const field = () => screen.queryByRole('searchbox') as HTMLInputElement | null;
const people = () => screen.getAllByRole('listitem').map((item) => item.textContent?.trim());

describe('expanding search demos', () => {
  it.each(CLOSED)('%s opens with its button and closes with Escape', async (_key, demo, name) => {
    const user = userEvent.setup();
    await render(demo);
    expect(field()).toBeNull();
    await user.click(screen.getByRole('button', { name }));
    expect(document.activeElement).toBe(field());
    expect(screen.getByRole('searchbox', { name })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(field()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name }));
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

  it('filters the list, clears with its button and shows everybody again when it closes', async () => {
    const user = userEvent.setup();
    await render(ExpandingSearchFilterDemo);
    const all = people();
    await user.click(screen.getByRole('button', { name: 'Search people' }));
    await user.keyboard('grace');
    expect(people()).toEqual(['Grace Hopper']);
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(people()).toEqual(all);
    expect(document.activeElement).toBe(field());
    await user.keyboard('nobody');
    expect(people()).toEqual(['Nobody has that name.']);
    await user.keyboard('{Escape}');
    expect(people()).toEqual(all);
  });

  it('opens with the key it shows, and types the key in the open input', async () => {
    const user = userEvent.setup();
    await render(ExpandingSearchShortcutDemo);
    await user.keyboard('/');
    expect(document.activeElement).toBe(field());
    expect(field()!.value).toBe('');
    await user.keyboard('/');
    expect(field()!.value).toBe('/');
  });

  it('starts open in a form and searches with Enter', async () => {
    const user = userEvent.setup();
    await render(ExpandingSearchFormDemo);
    await user.type(field()!, '1042{Enter}');
    expect(screen.getByRole('status').textContent).toBe('Searched for 1042');
    expect(field()!.value).toBe('1042');
  });
});
