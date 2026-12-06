import '../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { motionUtilities } from '@t0/theme';
import { routes } from '../app.routes';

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
});
