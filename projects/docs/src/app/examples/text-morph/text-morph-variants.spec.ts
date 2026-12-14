// The demos of the text morph page, as a reader sees them: the text after each press, the name of the
// button around it, what is announced, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { scaled } from '../../../../../registry/testing/timeouts';
import { TextMorphDemo } from '../text-morph-demo';
import { TextMorphHeadingDemo } from './heading-demo';
import { TextMorphIconDemo } from './icon-demo';
import { TextMorphStatusDemo } from './status-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>])[] = [
  ['text-morph', TextMorphDemo],
  ['text-morph-icon', TextMorphIconDemo],
  ['text-morph-status', TextMorphStatusDemo],
  ['text-morph-heading', TextMorphHeadingDemo],
];
const text = (container: Element) => container.querySelector('[t0TextMorph]')!.textContent.trim();
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('text morph demos', () => {
  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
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

  it('publishes: the button is pending and named Publishing, then Published, and keeps focus', { timeout: scaled(8000) }, async () => {
    await render(TextMorphDemo);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(button('Publishing').hasAttribute('data-pending')).toBe(true);
    await waitFor(() => expect(button('Published').hasAttribute('data-pending')).toBe(false), { timeout: scaled(4000) });
    expect(document.activeElement).toBe(button('Published'));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeNull(), { timeout: scaled(4000) });
  });

  it('stars, and counts the star', async () => {
    // A browser puts a space between the items of a flex box. jsdom has no layout.
    await render(TextMorphIconDemo);
    await userEvent.click(button(/^Star ?128$/));
    await userEvent.click(button(/^Starred ?129$/));
    expect(button(/^Star ?128$/)).toBeTruthy();
  });

  it('reports each status inside a live region', async () => {
    const { container } = await render(TextMorphStatusDemo);
    const seen = [];
    for (let step = 0; step < 4; step++) {
      seen.push(text(container));
      await userEvent.click(button('Next status'));
    }
    expect(seen).toEqual(['Connecting', 'Connected', 'Disconnected', 'Connecting']);
    expect(container.querySelectorAll('[aria-live="polite"] [t0TextMorph]')).toHaveLength(1);
  });

  it('names the range in the heading', async () => {
    await render(TextMorphHeadingDemo);
    await userEvent.click(screen.getByRole('radio', { name: 'Week' }));
    expect(screen.getByRole('heading', { name: 'Active this week' })).toBeTruthy();
  });
});
