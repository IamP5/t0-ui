import '../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { motionUtilities } from '@t0/theme';
import { routes } from '../app.routes';
import { LIB_DEMOS } from './lib-demos';

const selectorOf = (name: string) => `docs-${name}-demo`;

describe('/motion', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create('/motion');
    await harness.fixture.whenStable();
  });

  it('sets data-motion on the root when the level changes', async () => {
    const root = document.documentElement;
    expect(root.getAttribute('data-motion')).toBe('default');
    const level = screen.getByRole('radiogroup', { name: 'Level' });

    await userEvent.click(within(level).getByRole('radio', { name: 'Expressive' }));
    TestBed.tick();

    expect(root.getAttribute('data-motion')).toBe('expressive');
    expect(root.style.getPropertyValue('--motion-speed')).toBe('1.1');
    expect(root.style.getPropertyValue('--motion-intensity')).toBe('1.5');
  });

  it('shows a card for every motion utility', () => {
    for (const name of Object.keys(motionUtilities)) {
      expect(screen.getByRole('heading', { name, level: 3 })).toBeTruthy();
    }
  });

  it('draws a live demo for every motion file of @/lib', () => {
    for (const name of Object.keys(LIB_DEMOS)) {
      const card = screen.getByRole('article', { name: `@/lib/${name}` });
      expect(card.querySelector(`[aria-busy="false"] > ${selectorOf(name)}`), name).toBeTruthy();
    }
    // The other way round: no card without a demo.
    const cards = screen
      .getAllByRole('article')
      .filter((card) => card.getAttribute('aria-labelledby')!.startsWith('lib-'));
    expect(cards).toHaveLength(Object.keys(LIB_DEMOS).length);
  });

  it('follows the settings of the page in the demo of the policy', async () => {
    const card = screen.getByRole('article', { name: '@/lib/motion-policy' });
    const level = screen.getByRole('radiogroup', { name: 'Level' });
    await userEvent.click(within(level).getByRole('radio', { name: 'None' }));
    TestBed.tick();
    TestBed.tick();
    expect(within(card).getByText('mode').nextElementSibling?.textContent).toBe('instant');
    await userEvent.click(within(level).getByRole('radio', { name: 'Default' }));
    TestBed.tick();
    TestBed.tick();
    expect(within(card).getByText('mode').nextElementSibling?.textContent).toBe('full');
  });

  it('moves and confirms a gesture without a pointer', async () => {
    const card = within(screen.getByRole('article', { name: '@/lib/gesture' }));
    await userEvent.click(card.getByRole('button', { name: 'Hold to archive' }));
    TestBed.tick();
    await userEvent.click(card.getByRole('button', { name: 'Yes, do it now' }));
    TestBed.tick();
    expect(card.getByText(/Archived 1 time\./)).toBeTruthy();

    card.getByRole('slider', { name: 'Opacity' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    TestBed.tick();
    expect(card.getByRole('slider', { name: 'Opacity' }).textContent).toContain('61%');
  });

  it('keeps a removed file of the presence demo until its exit is over, and then drops it', async () => {
    const card = within(screen.getByRole('article', { name: '@/lib/presence' }));
    await userEvent.click(card.getByRole('button', { name: 'Remove file-1.txt' }));
    TestBed.tick();
    await vi.waitFor(() => {
      TestBed.tick();
      expect(card.queryByText('file-1.txt')).toBeNull();
    });
    expect(card.getByText('file-2.txt')).toBeTruthy();
  });
});
