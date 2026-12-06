import '../testing/jsdom';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import { App, NAV } from './app';
import { routes } from './app.routes';

describe('App shell', () => {
  it('names the site, links every page and offers a color scheme switch', async () => {
    await render(App, { providers: [provideRouter(routes)] });
    expect(screen.getByRole('link', { name: 't0-ui' })).toBeTruthy();
    const nav = screen.getByRole('navigation', { name: 'Main' });
    for (const item of NAV) {
      expect(within(nav).getByRole('link', { name: item.label }).getAttribute('href')).toBe(
        item.path,
      );
    }
    const scheme = screen.getByRole('radiogroup', { name: 'Color scheme' });
    expect(
      within(scheme)
        .getAllByRole('radio')
        .map((r) => r.getAttribute('aria-label')),
    ).toEqual(['Light', 'Dark', 'System']);
  });
});

describe('App routes', () => {
  it('serves the components lab at /lab/components', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create('/lab/components');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(
      'Components lab',
    );
  });
});
