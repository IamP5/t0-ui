import '../../testing/jsdom';
import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterOutlet, provideRouter, type Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { fireEvent, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { DEFAULT_PRESET, STYLE_PRESETS, encodePreset } from '@t0/theme';
import { viewNames } from '../pages/preview/views';
import { removeAnnouncers } from '../../../../registry/testing/announcers';
import { HeaderActions } from '../site/header-actions';
import { shuffle } from './builder';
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

// The preset button shows the code as the flag `shadcn apply` takes.
const code = () => screen.getByTestId('preset-code').textContent?.trim().replace(/^--preset /, '');
// A row of the panel is a button that names its option and its value. It opens a menu of radio items.
// jsdom does not open a popover, so the parts of one are asked for with `hidden`.
const row = (label: string) => screen.getByRole('button', { name: new RegExp(`^${label}\\b`) });
async function pick(harness: RouterTestingHarness, label: string, option: string) {
  await userEvent.click(row(label));
  await userEvent.click(await screen.findByRole('menuitemradio', { name: option, hidden: true }));
  await harness.fixture.whenStable();
}
// A previewed block draws alerts of its own, so the builder's alert is looked for in its card.
const settings = (harness: RouterTestingHarness) =>
  within(within(harness.routeNativeElement!).getByRole('complementary', { name: 'Settings' }));
const surface = () => document.querySelector('[data-slot="theme-preview"]') as HTMLElement;
const previewVar = (name: string) => surface().style.getPropertyValue(name);
const DEFAULT_CODE = encodePreset(DEFAULT_PRESET);
/** The styles whose stylesheet the page has put in the document. */
/** The dialog that asks to reset. Its title is read: jsdom computes no accessible name for it. */
async function resetDialog(): Promise<HTMLElement> {
  const dialog = await screen.findByRole('alertdialog', { hidden: true });
  expect(within(dialog).getByRole('heading', { hidden: true }).textContent?.trim()).toBe('Reset to defaults?');
  return dialog;
}
const styleSheets = () => [...document.querySelectorAll<HTMLStyleElement>('style[data-preview-style]')].map((sheet) => sheet.dataset['previewStyle']);

// The docs test target runs the files of one worker in one document and does not load the
// registry's cleanup. The live regions ui-sdk adds for a previewed block would give a later spec
// file a second alert. They are taken away after the last fixture is destroyed.
afterAll(() => removeAnnouncers());

describe('/create', () => {
  it('changes the preview variables and the code when an axis changes', async () => {
    const harness = await open('/create');
    expect(code()).toBe(DEFAULT_CODE);
    expect(previewVar('--radius')).toBe('0.625rem');

    await pick(harness, 'Radius', 'Small');

    expect(previewVar('--radius')).toBe('0.45rem');
    expect(code()).toBe(encodePreset({ ...DEFAULT_PRESET, radius: 'small' }));
    expect(row('Radius').textContent).toContain('Small');
  });

  it("opens on upstream's default: the rhea style in Inter, drawn with the stylesheet of rhea", async () => {
    await open('/create');
    expect(row('Style').textContent).toContain('Rhea');
    expect(row('Font').textContent).toContain('Inter');
    expect(previewVar('--font-sans')).toContain('Inter Variable');
    // Nothing shows in a preview that has no style yet.
    await vi.waitFor(() => expect(surface().classList.contains('style-rhea')).toBe(true), LOAD_TIMEOUT_MS);
    expect(surface().style.visibility).toBe('');
    expect(styleSheets()).toEqual(['rhea']);
  }, LOAD_TIMEOUT_MS);

  it('draws the style that is picked and changes nothing else of the preset', async () => {
    const harness = await open(`/create?preset=${encodePreset({ ...DEFAULT_PRESET, font: 'lora' })}`);
    await pick(harness, 'Style', 'Nova');
    expect(code()).toBe(encodePreset({ ...DEFAULT_PRESET, font: 'lora', style: 'nova' }));
    expect(row('Style').textContent).toContain('Nova');
    await vi.waitFor(() => expect(surface().classList.contains('style-nova')).toBe(true), LOAD_TIMEOUT_MS);
    expect(surface().classList.contains('style-rhea')).toBe(false);
    expect(styleSheets()).toContain('nova');

    await harness.navigateByUrl('/other');
    expect(styleSheets()).toEqual([]);
  }, LOAD_TIMEOUT_MS);

  it('gives a style with square corners no radius to pick, as upstream does', async () => {
    const harness = await open('/create');
    await pick(harness, 'Style', 'Lyra');
    expect(code()).toBe(encodePreset({ ...DEFAULT_PRESET, style: 'lyra', radius: 'none' }));
    expect(previewVar('--radius')).toBe('0');
    expect(row('Radius').hasAttribute('disabled') || row('Radius').getAttribute('aria-disabled') === 'true').toBe(true);
  });

  it("resets to the preset of the chosen style, which for rhea is the default, once it is confirmed", async () => {
    const reset = async (changed: typeof DEFAULT_PRESET) => {
      const harness = await open(`/create?preset=${encodePreset(changed)}`);
      await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
      const item = await screen.findByRole('menuitem', { name: /^Reset/, hidden: true });
      expect(item.textContent).toContain('⇧R');
      await userEvent.click(item);
      await harness.fixture.whenStable();
      // reset-button.tsx asks first, and changes nothing until it is answered.
      const dialog = await resetDialog();
      expect(code()).toBe(encodePreset(changed));
      await userEvent.click(within(dialog).getByRole('button', { name: 'Reset', hidden: true }));
      await harness.fixture.whenStable();
      const shown = code();
      TestBed.resetTestingModule();
      return shown;
    };
    expect(await reset({ ...DEFAULT_PRESET, shadow: 'hard', accent: 'blue' })).toBe(DEFAULT_CODE);
    // use-reset.tsx keeps the style and takes the rest from that style's preset.
    expect(await reset({ ...DEFAULT_PRESET, style: 'sera', radius: 'none', shadow: 'hard', accent: 'blue' })).toBe(encodePreset(STYLE_PRESETS.sera));
  });

  it('keeps the preset when the reset is cancelled', async () => {
    const changed = encodePreset({ ...DEFAULT_PRESET, accent: 'blue' });
    const harness = await open(`/create?preset=${changed}`);
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Reset/, hidden: true }));
    const dialog = await resetDialog();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel', hidden: true }));
    await harness.fixture.whenStable();
    expect(code()).toBe(changed);
  });

  it('asks to reset on Shift+R and resets on a second Shift+R, but not from a field', async () => {
    const changed = encodePreset({ ...DEFAULT_PRESET, accent: 'blue' });
    const harness = await open(`/create?preset=${changed}`);
    const field = document.createElement('input');
    document.body.append(field);
    fireEvent.keyDown(field, { key: 'R', shiftKey: true });
    await harness.fixture.whenStable();
    expect(screen.queryByRole('alertdialog', { hidden: true })).toBeNull();
    field.remove();

    fireEvent.keyDown(document.body, { key: 'R', shiftKey: true });
    await harness.fixture.whenStable();
    await resetDialog();
    expect(code()).toBe(changed);

    fireEvent.keyDown(document.body, { key: 'R', shiftKey: true });
    await harness.fixture.whenStable();
    expect(code()).toBe(DEFAULT_CODE);
  });

  it("draws upstream's rows in upstream's order, then the options upstream does not have", async () => {
    const harness = await open('/create');
    const labels = [...harness.routeNativeElement!.querySelectorAll('aside [data-slot="field-group"] button > div:first-child > div:first-child')].map((label) => label.textContent?.trim());
    expect(labels).toEqual(['Style', 'Base Color', 'Theme', 'Chart Color', 'Heading', 'Font', 'Icon Library', 'Radius', 'Menu', 'Menu Accent', 'Shadow', 'Tracking', 'Motion', 'Custom Primary', 'Contrast', 'Preview']);
  });

  it('maps Theme to the accent', async () => {
    const harness = await open('/create');
    await pick(harness, 'Theme', 'Blue');
    expect(code()).toBe(encodePreset({ ...DEFAULT_PRESET, accent: 'blue' }));
  });

  it('opens a preset from its code, with or without the flag', async () => {
    const harness = await open('/create');
    const shared = encodePreset({ ...DEFAULT_PRESET, radius: 'none' });
    await userEvent.click(screen.getByRole('button', { name: 'Open Preset' }));
    const input = await screen.findByRole('textbox', { name: 'Preset code', hidden: true });
    // The dialog moves focus as it opens, so the value is set in one event and not typed.
    fireEvent.input(input, { target: { value: `--preset ${shared}` } });
    await harness.fixture.whenStable();
    await userEvent.click(within(screen.getByRole('dialog', { hidden: true })).getByRole('button', { name: 'Open', hidden: true }));
    await harness.fixture.whenStable();
    expect(code()).toBe(shared);
    expect(previewVar('--radius')).toBe('0');
  });

  it('shuffles the options of the preset', async () => {
    const harness = await open('/create');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }));
    await harness.fixture.whenStable();
    random.mockRestore();
    expect(code()).toBe(encodePreset(shuffle(() => 0.99).preset));
    expect(code()).not.toBe(DEFAULT_CODE);
  });

  it('restores the preset from a code in the URL', async () => {
    const shared = encodePreset({ ...DEFAULT_PRESET, radius: 'none', shadow: 'hard' });
    const harness = await open(`/create?preset=${shared}`);
    expect(code()).toBe(shared);
    expect(row('Radius').textContent).toContain('None');
    expect(previewVar('--radius')).toBe('0');
    expect(settings(harness).queryByRole('alert')).toBeNull();
  });

  it('shows an error for a malformed code and keeps the default theme', async () => {
    const harness = await open('/create?preset=zz!');
    expect(settings(harness).getByRole('alert').textContent).toContain('“zz!” is not a preset code');
    expect(code()).toBe(DEFAULT_CODE);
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
    expect(await within(surface()).findByText('Rhea - Lora', undefined, { timeout: LOAD_TIMEOUT_MS })).toBeTruthy();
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
