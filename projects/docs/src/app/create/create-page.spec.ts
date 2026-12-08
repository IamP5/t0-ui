import '../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { DEFAULT_PRESET, encodePreset } from '@t0/theme';
import { CreatePage } from './create-page';

// The page alone, without app.routes: the site shell starts lazy imports of the command menu and
// the mobile nav on an idle timer, which can still be loading when the file's environment closes.
async function open(url: string) {
  TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'create', component: CreatePage }])] });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return harness;
}

const code = () => screen.getByTestId('preset-code').textContent?.trim();
const radius = () => screen.getByRole('radiogroup', { name: 'Radius' });
const previewVar = (name: string) =>
  (document.querySelector('[data-slot="theme-preview"]') as HTMLElement).style.getPropertyValue(
    name,
  );

describe('/create', () => {
  it('changes the preview variables and the code when an axis changes', async () => {
    const harness = await open('/create');
    expect(code()).toBe('a');
    expect(previewVar('--radius')).toBe('0.625rem');

    await userEvent.click(within(radius()).getByRole('radio', { name: 'Large' }));
    await harness.fixture.whenStable();

    expect(previewVar('--radius')).toBe('0.875rem');
    expect(code()).toBe(encodePreset({ ...DEFAULT_PRESET, radius: 'large' }));
  });

  it('restores the preset from a code in the URL', async () => {
    const shared = encodePreset({ ...DEFAULT_PRESET, radius: 'none', shadow: 'hard' });
    const harness = await open(`/create?preset=${shared}`);
    expect(code()).toBe(shared);
    expect(within(radius()).getByRole('radio', { name: 'None' })).toHaveProperty(
      'ariaChecked',
      'true',
    );
    expect(previewVar('--radius')).toBe('0');
    expect(within(harness.routeNativeElement!).queryByRole('alert')).toBeNull();
  });

  it('shows an error for a malformed code and keeps the default theme', async () => {
    const harness = await open('/create?preset=zz!');
    expect(within(harness.routeNativeElement!).getByRole('alert').textContent).toContain('“zz!” is not a preset code');
    expect(code()).toBe('a');
    expect(previewVar('--radius')).toBe('0.625rem');
  });
});
