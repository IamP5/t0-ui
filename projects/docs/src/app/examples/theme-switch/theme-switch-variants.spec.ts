// The demos of the theme switch page, as a reader sees them: the mode each press gives, the card
// that takes it, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ThemeSwitchDemo } from '../theme-switch-demo';
import { ThemeSwitchSizesDemo } from './sizes-demo';

/** `entries` counts every part the bridge sees, such as the field and the switch of the card. */
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, switches: number, entries: number])[] = [
  ['theme-switch', ThemeSwitchDemo, 1, 3],
  ['theme-switch-sizes', ThemeSwitchSizesDemo, 4, 4],
];
const pressed = (container: Element) => within(container as HTMLElement).getAllByRole('button').map((button) => button.getAttribute('aria-pressed'));

describe('theme switch demos', () => {
  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s starts in light mode and is agent-ready', async (key, demo, switches, entries) => {
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      expect(pressed(fixture.nativeElement)).toEqual(Array(switches).fill('false'));
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBe(entries);
    } finally {
      fixture.destroy();
    }
  });

  it('puts the card in dark mode and back with the keyboard', async () => {
    const { container } = await render(ThemeSwitchDemo);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(container.querySelector('.dark')?.textContent).toContain('This card is in dark mode.');
    await userEvent.keyboard(' ');
    expect(container.querySelector('.dark')).toBeNull();
  });

  it('keeps the four sizes in one mode', async () => {
    const { container, getAllByRole } = await render(ThemeSwitchSizesDemo);
    await userEvent.click(screen.getByRole('button', { name: 'Dark mode, small' }));
    expect(pressed(container)).toEqual(['true', 'true', 'true', 'true']);
    expect(getAllByRole('button').map((button) => button.getAttribute('data-size'))).toEqual(['icon-xs', 'icon-sm', 'icon', 'icon-lg']);
  });
});
