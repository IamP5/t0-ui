import '../../../testing/jsdom';
import { provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { AuthenticationExample } from './authentication/authentication';
import { PlaygroundExample } from './playground/playground';
import { RtlExample } from './rtl/rtl';

// The three apps of upstream's examples that this file covers. jsdom has no layout, so the md:hidden
// screenshots and the app both render; the pixel check against ui.shadcn.com covers what shows where.
describe('authentication example', () => {
  it('draws the sign-up form and disables it while it submits', async () => {
    await render(AuthenticationExample, { providers: [provideRouter([])] });
    expect(screen.getByRole('heading', { level: 1, name: 'Create an account' })).toBeTruthy();
    expect(screen.getAllByRole('img', { name: 'Authentication' })).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Sign In with Email' }));
    expect(screen.getByRole('textbox', { name: 'Email' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: /GitHub/ }).matches(':disabled, [aria-disabled=true]')).toBe(true);
  });
});

describe('playground example', () => {
  it('draws the toolbar, the mode tabs and the three sliders', async () => {
    await render(PlaygroundExample);
    expect(screen.getByRole('heading', { level: 2, name: 'Playground' })).toBeTruthy();
    for (const name of ['Save', 'View code', 'Share', 'Actions']) expect(screen.getByRole('button', { name })).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Select a model' }).textContent).toContain('text-davinci-003');
    const mode = screen.getByRole('tablist', { name: 'Mode' });
    expect(within(mode).getAllByRole('tab').map((tab) => tab.textContent?.trim())).toEqual(['Complete', 'Insert', 'Edit']);
    for (const name of ['Temperature', 'Maximum Length', 'Top P']) expect(screen.getByRole('slider', { name })).toBeTruthy();
  });

  it('shows the edit panel from its tab', async () => {
    await render(PlaygroundExample);
    await userEvent.click(screen.getByRole('tab', { name: 'Edit' }));
    expect(screen.getByRole('textbox', { name: 'Instructions' })).toBeTruthy();
  });
});

describe('rtl example', () => {
  it('sets right to left on its own grid only, in Arabic', async () => {
    const { container } = await render(RtlExample);
    const grid = container.querySelector('[data-slot=rtl-components]');
    expect(grid?.getAttribute('dir')).toBe('rtl');
    expect(grid?.getAttribute('data-lang')).toBe('ar');
    expect(document.documentElement.getAttribute('dir')).not.toBe('rtl');
    expect(screen.getByText('طريقة الدفع')).toBeTruthy();
  });
});
