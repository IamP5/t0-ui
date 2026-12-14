// The demos of the icon morph page, as a reader sees them: the state of the icon after each press,
// the name of the button around it, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { IconMorphDemo } from '../icon-morph-demo';
import { IconMorphDisclosureDemo } from './disclosure-demo';
import { IconMorphMenuDemo } from './menu-demo';
import { IconMorphPairsDemo } from './pairs-demo';
import { IconMorphSizeDemo } from './size-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, pairs: readonly string[]])[] = [
  ['icon-morph', IconMorphDemo, ['play-pause', 'arrow-right-check']],
  ['icon-morph-pairs', IconMorphPairsDemo, ['menu-close', 'plus-minus', 'plus-close', 'play-pause', 'chevron-down-up', 'arrow-right-check']],
  ['icon-morph-menu', IconMorphMenuDemo, ['menu-close']],
  ['icon-morph-disclosure', IconMorphDisclosureDemo, ['plus-minus', 'chevron-down-up']],
  ['icon-morph-size', IconMorphSizeDemo, ['menu-close', 'menu-close', 'menu-close', 'menu-close']],
];
const icons = (container: Element) => [...container.querySelectorAll('svg[t0IconMorph]')];
const states = (container: Element) => icons(container).map((icon) => icon.getAttribute('data-state'));
const button = (name: string) => screen.getByRole('button', { name });

describe('icon morph demos', () => {
  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s draws its pairs in the first state and is agent-ready', async (key, demo, pairs) => {
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      expect(icons(fixture.nativeElement).map((icon) => icon.getAttribute('data-pair'))).toEqual(pairs);
      expect(new Set(states(fixture.nativeElement))).toEqual(new Set(['first']));
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('renames the play button with its icon, and keeps focus', async () => {
    const { container } = await render(IconMorphDemo);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(document.activeElement).toBe(button('Pause'));
    await userEvent.click(button('Continue'));
    expect(button('All set')).toBeTruthy();
    expect(states(container)).toEqual(['second', 'second']);
  });

  it('changes every pair', async () => {
    const { container } = await render(IconMorphPairsDemo);
    await userEvent.click(button('Change state'));
    expect(new Set(states(container))).toEqual(new Set(['second']));
  });

  it('shows the cross while the menu is open, and the menu again after Escape', async () => {
    const { container } = await render(IconMorphMenuDemo);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(states(container)).toEqual(['second']));
    expect(button('Menu').getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(states(container)).toEqual(['first']));
  });

  it('follows each collapsible on its own', async () => {
    const { container } = await render(IconMorphDisclosureDemo);
    await userEvent.click(button('Returns'));
    expect(states(container)).toEqual(['first', 'second']);
    expect(button('Returns').getAttribute('aria-expanded')).toBe('true');
  });
});
