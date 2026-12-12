import '../../testing/jsdom';
import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterOutlet, provideRouter, type Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { DEFAULT_PRESET, encodePreset } from '@t0/theme';
import { viewNames } from '../pages/preview/views';
import { removeAnnouncers } from '../../../../registry/testing/announcers';
import { HeaderActions } from '../site/header-actions';
import { CreatePage } from './create-page';
import { DEFAULT_ITEM, EXPLORER_GROUPS, EXPLORER_ITEMS, PREVIEW_SWITCH, SAMPLE, parseItem } from './items';
import { scaled } from '../../../../registry/testing/timeouts';

// A lazy import takes over 5s when other suites run beside it.
const LOAD_TIMEOUT_MS = scaled(30_000);

// Stands for the site header: it draws what a page puts in the header's slot.
@Component({
  imports: [NgTemplateOutlet, RouterOutlet],
  template: `
    <div data-testid="header-actions"><ng-container [ngTemplateOutlet]="actions.template()" /></div>
    <router-outlet />
  `,
})
class Shell {
  protected readonly actions = inject(HeaderActions);
}

@Component({ template: 'Another page' })
class OtherPage {}

const routes: Routes = [
  {
    path: '',
    component: Shell,
    children: [
      { path: 'create', component: CreatePage },
      { path: 'other', component: OtherPage },
    ],
  },
];

// The page alone, without app.routes: the site shell starts lazy imports of the command menu and
// the mobile nav on an idle timer, which can still be loading when the file's environment closes.
async function open(url: string) {
  TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return harness;
}

const code = () => screen.getByTestId('preset-code').textContent?.trim();
const radius = () => screen.getByRole('radiogroup', { name: 'Radius' });
// A previewed block draws alerts of its own, so the builder's alert is looked for in its card.
const settings = (harness: RouterTestingHarness) =>
  within(within(harness.routeNativeElement!).getByRole('complementary', { name: 'Settings' }));
const surface = () => document.querySelector('[data-slot="theme-preview"]') as HTMLElement;
const previewVar = (name: string) => surface().style.getPropertyValue(name);

// The docs test target runs the files of one worker in one document and does not load the
// registry's cleanup. The live regions ui-sdk adds for a previewed block would give a later spec
// file a second alert. They are taken away after the last fixture is destroyed.
afterAll(() => removeAnnouncers());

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
    expect(settings(harness).queryByRole('alert')).toBeNull();
  });

  it('shows an error for a malformed code and keeps the default theme', async () => {
    const harness = await open('/create?preset=zz!');
    expect(settings(harness).getByRole('alert').textContent).toContain('“zz!” is not a preset code');
    expect(code()).toBe('a');
    expect(previewVar('--radius')).toBe('0.625rem');
  });

  it('draws the item the URL names on the themed surface', async () => {
    const harness = await open('/create?item=tooltip-example');
    await vi.waitFor(() => expect(surface().querySelector('t0-tooltip-example')).not.toBeNull(), LOAD_TIMEOUT_MS);
    expect(harness.routeNativeElement?.querySelector('[data-slot="designer"]')).not.toBeNull();
  }, LOAD_TIMEOUT_MS);

  it('hands a previewed block the fonts of the preset', async () => {
    const preset = encodePreset({ ...DEFAULT_PRESET, font: 'inter', fontHeading: 'lora' });
    await open(`/create?item=preview&preset=${preset}`);
    expect(await within(surface()).findByText('Nova - Lora', undefined, { timeout: LOAD_TIMEOUT_MS })).toBeTruthy();
  }, LOAD_TIMEOUT_MS);

  it('keeps its own page of components as an item', async () => {
    await open(`/create?item=${SAMPLE}`);
    expect(within(surface()).getByRole('heading', { name: 'Create an account' })).toBeTruthy();
  });

  it('draws its actions in the site header and takes them away when it leaves', async () => {
    const harness = await open('/create');
    const banner = () => within(screen.getByTestId('header-actions'));
    const link = banner().getAllByRole('link', { name: 'Open in v0' })[0] as HTMLAnchorElement;
    expect(new URL(link.href).searchParams.get('url')).toMatch(/\/r\/theme\.json$/);
    expect(banner().getByRole('button', { name: 'Get Code' })).toBeTruthy();

    await harness.navigateByUrl('/other');
    expect(banner().queryByRole('link', { name: 'Open in v0' })).toBeNull();
    expect(banner().queryByRole('button', { name: 'Get Code' })).toBeNull();
  });
});

describe('the item explorer', () => {
  it('lists every block and example of the registry, then the sample', () => {
    expect(EXPLORER_GROUPS.map((group) => group.label)).toEqual(['Blocks', 'Examples', 'Theme']);
    expect(EXPLORER_ITEMS.map((item) => item.value).sort()).toEqual([...viewNames, SAMPLE].sort());
    expect(EXPLORER_ITEMS.map((item) => item.label)).toEqual([
      'Preview 01',
      'Preview 02',
      'Dashboard 01',
      ...Array.from({ length: 16 }, (_, index) => `Sidebar ${String(index + 1).padStart(2, '0')}`),
      'Login 01',
      'Login 02',
      'Login 03',
      'Login 04',
      'Login 05',
      'Signup 01',
      'Signup 02',
      'Signup 03',
      'Signup 04',
      'Signup 05',
      'Button',
      'Dialog',
      'Dropdown Menu',
      'Select',
      'Tabs',
      'Tooltip',
      'Components',
    ]);
  });

  it("lists the switcher's blocks first, in its order and under its numbers", () => {
    const blocks = EXPLORER_GROUPS[0].items.slice(0, PREVIEW_SWITCH.length);
    expect(blocks).toEqual(PREVIEW_SWITCH.map((item) => ({ value: item.value, label: `Preview ${item.label}` })));
    expect(blocks[0].value).toBe(DEFAULT_ITEM);
  });

  it('opens on the block upstream opens on, also for a name it does not know', () => {
    expect(DEFAULT_ITEM).toBe('preview-02');
    expect(parseItem(null)).toBe(DEFAULT_ITEM);
    expect(parseItem('constructor')).toBe(DEFAULT_ITEM);
    expect(parseItem('tabs-example')).toBe('tabs-example');
  });
});
