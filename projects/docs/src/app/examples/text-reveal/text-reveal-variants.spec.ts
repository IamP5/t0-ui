// The demos of the text reveal page, as a reader sees them: each headline reads as one text, its
// button plays it again, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { TextRevealDemo } from '../text-reveal-demo';
import { TextRevealPartsDemo } from './parts-demo';
import { TextRevealVariantsDemo } from './variants-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, headlines: readonly string[], button: string])[] = [
  ['text-reveal', TextRevealDemo, ['Ship the parts your users see'], 'Play again'],
  ['text-reveal-variants', TextRevealVariantsDemo, ['Rise from the line below', 'Fade in without moving', 'Blur that clears up'], 'Play the variants again'],
  ['text-reveal-parts', TextRevealPartsDemo, ['Word after word', 'Letter after letter', 'Line after line, where you break them'], 'Play the parts again'],
];

describe('text reveal demos', () => {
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

  it.each(DEMOS)('%s reads each headline as one text, and plays it again', async (_key, demo, headlines, button) => {
    const { container, getAllByRole } = await render(demo);
    // The name keeps the newline of the third one, and a screen reader reads it as a space.
    expect(getAllByRole('heading').map((heading) => heading.querySelector('.sr-only')!.textContent.replace('\n', ' '))).toEqual(headlines);
    const hosts = [...container.querySelectorAll('[data-slot="text-reveal"]')];
    const played: Element[] = [];
    for (const host of hosts) Object.assign(host, { getAnimations: () => (played.push(host), []) });
    await userEvent.click(screen.getByRole('button', { name: button }));
    expect(played).toEqual(hosts);
  });
});
