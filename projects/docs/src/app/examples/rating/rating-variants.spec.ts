// The demos of the rating page, as a reader sees them: the score of each rating, what a press and a
// missing score do, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { RatingDemo } from '../rating-demo';
import { RatingLab } from '../rating-lab';
import { RatingFieldDemo } from './field-demo';
import { RatingHalfDemo } from './half-demo';
import { RatingIconDemo } from './icon-demo';
import { RatingLabelDemo } from './label-demo';
import { RatingReadOnlyDemo } from './read-only-demo';
import { RatingSizesDemo } from './sizes-demo';

// Every demo with the number of stars each of its ratings fills.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, filled: readonly number[]])[] = [
  ['rating', RatingDemo, [3]],
  ['rating-half', RatingHalfDemo, [3.5]],
  ['rating-sizes', RatingSizesDemo, [3, 3, 3]],
  ['rating-read-only', RatingReadOnlyDemo, [4.2]],
  ['rating-label', RatingLabelDemo, [4]],
  ['rating-icon', RatingIconDemo, [4]],
  ['rating-field', RatingFieldDemo, [0]],
];

const filled = (container: Element) =>
  [...container.querySelectorAll('[t0Rating]')].map((rating) =>
    Number([...rating.querySelectorAll<HTMLElement>('[data-slot="rating-item"]')].reduce((sum, item) => sum + Number(item.style.getPropertyValue('--rating-fill')), 0).toFixed(2)),
  );

describe('rating demos', () => {
  it.each(DEMOS)('%s fills the stars of its score', async (_key, demo, scores) => {
    const { container } = await render(demo);
    expect(filled(container)).toEqual(scores);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each([...DEMOS, ['rating-lab', RatingLab, []] as const])('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent<unknown>(demo);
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

  it('reads an average as one image with its score', async () => {
    await render(RatingReadOnlyDemo);
    expect(screen.getByRole('img', { name: 'Rated 4.2 out of 5' })).toBeTruthy();
  });

  it('shows the word of the score, and clears it with a press on the picked star', async () => {
    const user = userEvent.setup();
    const { container } = await render(RatingLabelDemo);
    const word = () => container.querySelector('[t0ActionSwapItem]:not([inert])')!.textContent;
    expect(word()).toBe('Great');
    await user.click(screen.getByRole('radio', { name: 'Fair' }));
    await user.unhover(screen.getByRole('radio', { name: 'Fair' }));
    expect(word()).toBe('Fair');
    await user.click(screen.getByRole('radio', { name: 'Fair' }));
    await user.unhover(screen.getByRole('radio', { name: 'Fair' }));
    expect([word(), filled(container)]).toEqual(['Not rated', [0]]);
  });

  it('shows the error of a review without a score, until one is picked', async () => {
    const user = userEvent.setup();
    await render(RatingFieldDemo);
    const rating = screen.getByRole('radiogroup', { name: 'Rate your stay' });
    expect(rating.getAttribute('aria-invalid')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Send review' }));
    expect(rating.getAttribute('aria-invalid')).toBe('true');
    await user.click(screen.getByRole('radio', { name: '4 stars' }));
    expect(rating.getAttribute('aria-invalid')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Send review' }));
    expect(await screen.findByText('Sent: 4 of 5')).toBeTruthy();
  });
});
