import '../../testing/jsdom';
import { NgTemplateOutlet } from '@angular/common';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, RouterOutlet, provideRouter, type Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { fireEvent, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { DEFAULT_PRESET, SHADCN_PRESET, STYLE_PRESETS, encodePreset } from '@t0/theme';
import { viewNames } from '../pages/preview/views';
import { removeAnnouncers } from '../../../../registry/testing/announcers';
import { HeaderActions } from '../site/header-actions';
import { BLOCKS } from '../pages/blocks/blocks';
import { DEFAULT_STATE, parseUrl, shuffle, type LockKey } from './builder';
import { CreatePage } from './create-page';
import { DEFAULT_ITEM, EXPLORER_GROUPS, EXPLORER_ITEMS, PREVIEW_SWITCH, SAMPLE, TOUCH, parseItem } from './items';
import { PreviewIcons } from './preview-icons';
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
/** Closes the list a pick left open. A press outside an open list only closes it, so the next row would not open. */
async function closeList(harness: RouterTestingHarness) {
  await userEvent.keyboard('{Escape}');
  await harness.fixture.whenStable();
}
// The row of the menu color by its label and the start of its value: the card's own menu and the row of the menu accent start with `Menu` too.
const MENU = 'Menu (?:Default|Inverted)';
// A previewed block draws alerts of its own, so the builder's alert is looked for in its card.
const settings = (harness: RouterTestingHarness) =>
  within(within(harness.routeNativeElement!).getByRole('complementary', { name: 'Settings' }));
const surface = () => document.querySelector('[data-slot="theme-preview"]') as HTMLElement;
const previewVar = (name: string) => surface().style.getPropertyValue(name);
const DEFAULT_CODE = encodePreset(DEFAULT_PRESET);
const pageOf = (harness: RouterTestingHarness) => harness.fixture.debugElement.query(By.directive(CreatePage)).componentInstance as CreatePage;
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

  it("opens on the default: the t0 style in Inter with translucent menus, drawn with the stylesheet of t0", async () => {
    await open('/create');
    expect(row('Style').textContent).toContain('t0');
    expect(row('Font').textContent).toContain('Inter');
    expect(previewVar('--font-sans')).toContain('Inter Variable');
    // Nothing shows in a preview that has no style yet.
    await vi.waitFor(() => expect(surface().classList.contains('style-t0')).toBe(true), LOAD_TIMEOUT_MS);
    expect(surface().style.visibility).toBe('');
    expect(styleSheets()).toEqual(['t0']);
  }, LOAD_TIMEOUT_MS);

  it('draws the style that is picked and changes nothing else of the preset', async () => {
    const harness = await open(`/create?preset=${encodePreset({ ...DEFAULT_PRESET, font: 'lora' })}`);
    await pick(harness, 'Style', 'Nova');
    expect(code()).toBe(encodePreset({ ...DEFAULT_PRESET, font: 'lora', style: 'nova' }));
    expect(row('Style').textContent).toContain('Nova');
    await vi.waitFor(() => expect(surface().classList.contains('style-nova')).toBe(true), LOAD_TIMEOUT_MS);
    expect(surface().classList.contains('style-t0')).toBe(false);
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

  it("resets to the preset of the chosen style, which for t0 is the default, once it is confirmed", async () => {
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

  it("lists upstream's menu: its items in its order, each with its key", async () => {
    await open('/create');
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
    await screen.findByRole('menuitem', { name: /^Reset/, hidden: true });
    const items = screen.getAllByRole('menuitem', { hidden: true }).map((item) => item.textContent?.replace(/\s+/g, ' ').trim());
    // jsdom is no Apple platform, so the keys are named as main-menu.tsx names them elsewhere.
    expect(items).toEqual(['Navigate... Ctrl+P', 'Open Preset... O', 'Shuffle R', 'Light/Dark D', 'Undo Ctrl+Z', 'Redo Ctrl+Shift+Z', 'Reset ⇧R']);
    const disabled = (name: RegExp) => screen.getByRole('menuitem', { name, hidden: true }).getAttribute('aria-disabled');
    expect(disabled(/^Undo/)).toBe('true');
    expect(disabled(/^Redo/)).toBe('true');
  });

  it('undoes and redoes a change of the preset, from the keys and from the menu, and not from a field', async () => {
    const harness = await open('/create');
    const page = pageOf(harness);
    const set = async (axis: 'accent' | 'radius', value: string) => {
      page.setAxis(axis, value);
      await harness.fixture.whenStable();
    };
    await set('accent', 'blue');
    await set('radius', 'small');
    const blue = encodePreset({ ...DEFAULT_PRESET, accent: 'blue' });
    const small = encodePreset({ ...DEFAULT_PRESET, accent: 'blue', radius: 'small' });
    expect(code()).toBe(small);
    const key = async (init: KeyboardEventInit, target: Element = document.body) => {
      fireEvent.keyDown(target, init);
      await harness.fixture.whenStable();
    };

    const field = document.createElement('input');
    document.body.append(field);
    await key({ key: 'z', metaKey: true }, field);
    expect(code()).toBe(small);
    field.remove();

    await key({ key: 'z', metaKey: true });
    expect(code()).toBe(blue);
    await key({ key: 'z', ctrlKey: true });
    expect(code()).toBe(DEFAULT_CODE);
    await key({ key: 'z', ctrlKey: true });
    expect(code()).toBe(DEFAULT_CODE);
    await key({ key: 'Z', metaKey: true, shiftKey: true });
    expect(code()).toBe(blue);
    await key({ key: 'y', ctrlKey: true });
    expect(code()).toBe(small);

    await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Undo/, hidden: true }));
    await harness.fixture.whenStable();
    expect(code()).toBe(blue);
    // A change made after an undo drops what was undone.
    await set('radius', 'none');
    await key({ key: 'z', metaKey: true, shiftKey: true });
    expect(code()).toBe(encodePreset({ ...DEFAULT_PRESET, accent: 'blue', radius: 'none' }));
  });

  it('undoes a preset the link named to the default, as upstream does', async () => {
    const harness = await open(`/create?preset=${encodePreset({ ...DEFAULT_PRESET, accent: 'blue' })}`);
    fireEvent.keyDown(document.body, { key: 'z', metaKey: true });
    await harness.fixture.whenStable();
    expect(code()).toBe(DEFAULT_CODE);
  });

  it('opens the preset dialog on O and shuffles on R, but not from a field or with a modifier', async () => {
    const harness = await open('/create');
    const page = pageOf(harness);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    const field = document.createElement('input');
    document.body.append(field);
    for (const init of [{ key: 'r' }, { key: 'o' }]) fireEvent.keyDown(field, init);
    field.remove();
    for (const init of [{ key: 'r', metaKey: true }, { key: 'r', ctrlKey: true }, { key: 'o', metaKey: true }, { key: 'o', altKey: true }, { key: 'O', shiftKey: true }])
      fireEvent.keyDown(document.body, init);
    await harness.fixture.whenStable();
    expect(code()).toBe(DEFAULT_CODE);
    expect(page.presetOpen()).toBe(false);

    fireEvent.keyDown(document.body, { key: 'r' });
    await harness.fixture.whenStable();
    random.mockRestore();
    expect(code()).toBe(encodePreset(shuffle(DEFAULT_STATE, () => 0.99).preset));

    fireEvent.keyDown(document.body, { key: 'o' });
    await harness.fixture.whenStable();
    expect(page.presetOpen()).toBe(true);
  });

  it('searches the items on Cmd+P and from Navigate..., and draws the one that is chosen', async () => {
    const harness = await open('/create');
    fireEvent.keyDown(document.body, { key: 'p', metaKey: true });
    await harness.fixture.whenStable();
    const search = await screen.findByRole('combobox', { name: 'Search', hidden: true });
    // A previewed block has options of its own.
    const options = () => within(search.closest<HTMLElement>('[role="dialog"]')!).getAllByRole('option', { hidden: true });
    expect(options().map((option) => option.textContent?.trim())).toEqual(EXPLORER_ITEMS.map((item) => item.label));
    expect(options().filter((option) => option.getAttribute('data-checked') === 'true').map((option) => option.textContent?.trim())).toEqual(['Preview 01']);
    expect(search.getAttribute('placeholder')).toBe('Search');

    await userEvent.click(options().find((option) => option.textContent?.trim() === 'Components')!);
    await harness.fixture.whenStable();
    expect(within(surface()).getByRole('heading', { name: 'Create an account' })).toBeTruthy();
    expect(new URL(TestBed.inject(Router).url, 'http://t0').searchParams.get('item')).toBe(SAMPLE);

    // Choosing closed it. The same key opens and closes it, and so does the menu's item.
    const page = pageOf(harness);
    expect(page.navigateOpen()).toBe(false);
    fireEvent.keyDown(document.body, { key: 'p', ctrlKey: true });
    expect(page.navigateOpen()).toBe(true);
    fireEvent.keyDown(search, { key: 'p', ctrlKey: true });
    expect(page.navigateOpen()).toBe(false);
    await harness.fixture.whenStable();
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Navigate/, hidden: true }));
    expect(page.navigateOpen()).toBe(true);
  });

  it("draws upstream's rows in upstream's order, then the options upstream does not have", async () => {
    const harness = await open('/create');
    const labels = [...harness.routeNativeElement!.querySelectorAll('aside [data-slot="field-group"] button > div:first-child > div:first-child')].map((label) => label.textContent?.trim());
    expect(labels).toEqual(['Style', 'Base Color', 'Theme', 'Chart Color', 'Heading', 'Font', 'Icon Library', 'Radius', 'Menu', 'Menu Accent', 'Shadow', 'Tracking', 'Motion', 'Custom Primary', 'Contrast', 'Preview']);
  });

  it('draws the charts in the chart color and leaves the theme', async () => {
    const harness = await open(`/create?preset=${encodePreset({ ...DEFAULT_PRESET, accent: 'blue' })}`);
    const primary = previewVar('--primary');
    const charts = previewVar('--chart-1');
    expect(row('Chart Color').textContent).toContain('Neutral');
    await pick(harness, 'Chart Color', 'Emerald');
    expect(code()).toBe(encodePreset({ ...DEFAULT_PRESET, accent: 'blue', chartColor: 'emerald' }));
    expect(row('Chart Color').textContent).toContain('Emerald');
    expect(previewVar('--chart-1')).not.toBe(charts);
    expect(previewVar('--primary')).toBe(primary);
  });

  it("asks the menu's color and its surface apart, and tells the preview the menu color", async () => {
    const harness = await open(`/create?preset=${encodePreset(SHADCN_PRESET)}`);
    expect(row(MENU).textContent).toContain('Default / Solid');
    expect(surface().getAttribute('data-menu-color')).toBe('default');

    await pick(harness, MENU, 'Inverted');
    expect(code()).toBe(encodePreset({ ...SHADCN_PRESET, menuColor: 'inverted' }));
    expect(row(MENU).textContent).toContain('Inverted / Solid');
    expect(surface().getAttribute('data-menu-color')).toBe('inverted');

    await pick(harness, MENU, 'Translucent');
    expect(code()).toBe(encodePreset({ ...SHADCN_PRESET, menuColor: 'inverted-translucent' }));
    expect(row(MENU).textContent).toContain('Inverted / Translucent');
    // The stylesheets of the preview hold the translucent rule under this attribute.
    expect(surface().getAttribute('data-menu-color')).toBe('inverted-translucent');

    await pick(harness, MENU, 'Default');
    expect(code()).toBe(encodePreset({ ...SHADCN_PRESET, menuColor: 'default-translucent' }));
    // Each group of the list is a choice of its own, with its label.
    const list = screen.getByRole('menuitemradio', { name: 'Translucent', hidden: true }).closest('[role="menu"]') as HTMLElement;
    expect([...list.querySelectorAll('[role="group"] > :not([role]):first-child, [role="menuitemradio"]')].map((item) => `${item.textContent?.trim()}${item.getAttribute('aria-checked') === 'true' ? '*' : ''}`)).toEqual([
      'Color',
      'Default*',
      'Inverted',
      'Appearance',
      'Solid',
      'Translucent*',
    ]);
  });

  it('gives a translucent menu the subtle accent and a menu made solid again the accent it had', async () => {
    const harness = await open(`/create?preset=${encodePreset(SHADCN_PRESET)}`);
    await pick(harness, 'Menu Accent', 'Bold');
    expect(code()).toBe(encodePreset({ ...SHADCN_PRESET, menuAccent: 'bold' }));
    expect(row('Menu Accent').textContent).toContain('Bold');
    expect(previewVar('--accent')).toBe(previewVar('--primary'));
    expect(row('Menu Accent').querySelector('svg')?.getAttribute('data-fill')).toBe('full');

    await closeList(harness);
    await pick(harness, MENU, 'Translucent');
    expect(code()).toBe(encodePreset({ ...SHADCN_PRESET, menuColor: 'default-translucent' }));
    expect(row('Menu Accent').textContent).toContain('Subtle');
    expect(previewVar('--accent')).not.toBe(previewVar('--primary'));
    await closeList(harness);
    await userEvent.click(row('Menu Accent'));
    const bold = await screen.findByRole('menuitemradio', { name: 'Bold', hidden: true });
    expect(bold.getAttribute('aria-disabled') === 'true' || bold.hasAttribute('data-disabled')).toBe(true);

    await closeList(harness);
    await pick(harness, MENU, 'Solid');
    expect(code()).toBe(encodePreset({ ...SHADCN_PRESET, menuAccent: 'bold' }));
    expect(row('Menu Accent').textContent).toContain('Bold');
  });

  it('carries the three options through the link, undo, reset and a preset that is opened', async () => {
    // shadcn's own code of maia, olive, lime, large, dm-sans, lora, an inverted translucent menu and rose charts: code.test.ts.
    const harness = await open('/create?preset=b4GlnvZqCp');
    expect(row(MENU).textContent).toContain('Inverted / Translucent');
    expect(row('Menu Accent').textContent).toContain('Subtle');
    expect(row('Chart Color').textContent).toContain('Rose');
    expect(code()).toBe('b4GlnvZqCp');

    await pick(harness, 'Chart Color', 'Olive');
    expect(row('Chart Color').textContent).toContain('Olive');
    await closeList(harness);
    fireEvent.keyDown(document.body, { key: 'z', metaKey: true });
    await harness.fixture.whenStable();
    expect(code()).toBe('b4GlnvZqCp');
    expect(row('Chart Color').textContent).toContain('Rose');

    pageOf(harness).reset();
    await harness.fixture.whenStable();
    expect(code()).toBe(encodePreset(STYLE_PRESETS.maia));
    expect(row(MENU).textContent).toContain('Default / Solid');
    expect(surface().getAttribute('data-menu-color')).toBe('default');

    await userEvent.click(screen.getByRole('button', { name: 'Open Preset' }));
    const input = await screen.findByRole('textbox', { name: 'Preset code', hidden: true });
    // shadcn's own code of the default with an inverted menu, the bold accent, violet and emerald charts.
    fireEvent.input(input, { target: { value: '--preset b2DcW8Pcn' } });
    await harness.fixture.whenStable();
    await userEvent.click(within(screen.getByRole('dialog', { hidden: true })).getByRole('button', { name: 'Open', hidden: true }));
    await harness.fixture.whenStable();
    expect(code()).toBe('b2DcW8Pcn');
    expect(row(MENU).textContent).toContain('Inverted / Solid');
    expect(row('Menu Accent').textContent).toContain('Bold');
    expect(row('Chart Color').textContent).toContain('Emerald');
    expect(row('Theme').textContent).toContain('Violet');
    expect(previewVar('--accent')).toBe(previewVar('--primary'));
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
    expect(code()).toBe(encodePreset(shuffle(DEFAULT_STATE, () => 0.99).preset));
    expect(code()).not.toBe(DEFAULT_CODE);
  });

  it('keeps shadow, tracking and motion when it shuffles, and never draws the applied preset again', async () => {
    const shared = encodePreset({ ...DEFAULT_PRESET, shadow: 'hard', tracking: 'tight', motion: 'subtle' });
    const harness = await open(`/create?preset=${shared}`);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    const seen = [code() ?? ''];
    for (let i = 0; i < 3; i++) {
      await userEvent.click(screen.getByRole('button', { name: 'Shuffle' }));
      await harness.fixture.whenStable();
      seen.push(code() ?? '');
    }
    random.mockRestore();
    // With the same draw each time, a shuffle that could repeat would stay on the first preset.
    // Upstream leaves out only the applied preset, so the draw of 0 swaps between the first two.
    expect(seen.slice(1)).toEqual([seen[1], seen[2], seen[1]]);
    expect(seen[1]).not.toBe(seen[2]);
    for (const shuffled of seen.slice(1)) {
      const parsed = parseUrl({ preset: shuffled });
      expect(parsed.ok && parsed.state.preset).toMatchObject({ shadow: 'hard', tracking: 'tight', motion: 'subtle' });
    }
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
    // As in upstream's frame: on the background of the page, and what the item fixes to the window, a toast or a bar, stays in the preview.
    expect(surface().classList.contains('bg-background')).toBe(true);
    expect(surface().parentElement!.classList.contains('contain-layout')).toBe(true);
  }, LOAD_TIMEOUT_MS);

  // components/preview-override.tsx and picker.tsx: a highlighted item is drawn in the preview, not committed.
  describe('hover preview', () => {
    const listOf = (item: HTMLElement) => item.closest('[data-slot="menu-content"]') as HTMLElement;
    const settle = async (harness: RouterTestingHarness, check: () => void) =>
      vi.waitFor(async () => {
        await harness.fixture.whenStable();
        check();
      });

    it('previews the item a pointer settles on, makes no history, and puts the value back when the list is left', async () => {
      const harness = await open('/create');
      const page = pageOf(harness);
      const url = TestBed.inject(Router).url;
      await userEvent.click(row('Radius'));
      const small = await screen.findByRole('menuitemradio', { name: 'Small', hidden: true });
      fireEvent.mouseMove(small);
      // The preview waits for the pointer to settle.
      await harness.fixture.whenStable();
      expect(previewVar('--radius')).toBe('0.625rem');
      await settle(harness, () => expect(previewVar('--radius')).toBe('0.45rem'));
      expect(code()).toBe(DEFAULT_CODE);
      expect(row('Radius').textContent).toContain('Default');
      expect(TestBed.inject(Router).url).toBe(url);
      expect(page.canUndo()).toBe(false);

      // Leaving the list reverts at once.
      fireEvent.mouseLeave(listOf(small));
      await harness.fixture.whenStable();
      expect(previewVar('--radius')).toBe('0.625rem');
      expect(page.canUndo()).toBe(false);
    });

    it('previews the item the keyboard is on, and puts the value back when the list closes', async () => {
      const harness = await open('/create');
      await userEvent.click(row('Base Color'));
      const before = previewVar('--muted-foreground');
      const option = await screen.findByRole('menuitemradio', { name: 'Taupe', hidden: true });
      fireEvent.focus(option);
      await settle(harness, () => expect(previewVar('--muted-foreground')).not.toBe(before));
      expect(code()).toBe(DEFAULT_CODE);
      await closeList(harness);
      expect(previewVar('--muted-foreground')).toBe(before);
    });

    it('previews a half of the menu color as a click would set it, accent included', async () => {
      const harness = await open(`/create?preset=${encodePreset({ ...SHADCN_PRESET, menuAccent: 'bold' })}`);
      await userEvent.click(row(MENU));
      const translucent = await screen.findByRole('menuitemradio', { name: 'Translucent', hidden: true });
      fireEvent.mouseMove(translucent);
      await settle(harness, () => expect(surface().getAttribute('data-menu-color')).toBe('default-translucent'));
      expect(code()).toBe(encodePreset({ ...SHADCN_PRESET, menuAccent: 'bold' }));
      expect(row('Menu Accent').textContent).toContain('Bold');
      fireEvent.mouseLeave(listOf(translucent));
      await harness.fixture.whenStable();
      expect(surface().getAttribute('data-menu-color')).toBe('default');
    });

    it('previews nothing when the list opens over the card, below md, as upstream on a phone', async () => {
      const matchMedia = window.matchMedia;
      window.matchMedia = (query: string) => ({ ...matchMedia(query), matches: query === '(max-width: 767px)' });
      try {
        const harness = await open('/create');
        await userEvent.click(row('Radius'));
        const small = await screen.findByRole('menuitemradio', { name: 'Small', hidden: true });
        fireEvent.mouseMove(small);
        fireEvent.focus(small);
        await new Promise((resolve) => setTimeout(resolve, 150));
        await harness.fixture.whenStable();
        expect(previewVar('--radius')).toBe('0.625rem');
      } finally {
        window.matchMedia = matchMedia;
      }
    });
  });

  // components/lock-button.tsx and hooks/use-locks.tsx.
  describe('locks', () => {
    const LOCKED_ROWS = ['Style', 'Base Color', 'Theme', 'Chart Color', 'Heading', 'Font', 'Icon Library', 'Radius', MENU, 'Menu Accent'];
    const pickerOf = (label: string) => within(row(label).closest('docs-create-picker') as HTMLElement);
    const lockOf = (label: string) => pickerOf(label).getByRole('button', { name: /^(?:Lock|Unlock)$/ });

    it("draws a lock on each of upstream's rows, named for what it does, and none on t0's own", async () => {
      const harness = await open('/create');
      for (const label of LOCKED_ROWS) {
        expect(lockOf(label).getAttribute('aria-label')).toBe('Lock');
        expect(lockOf(label).getAttribute('data-locked')).toBe('false');
      }
      for (const label of ['Shadow', 'Tracking', 'Motion']) expect(pickerOf(label).queryByRole('button', { name: /^(?:Lock|Unlock)$/ })).toBeNull();
      await userEvent.click(lockOf('Style'));
      await harness.fixture.whenStable();
      expect(lockOf('Style').getAttribute('aria-label')).toBe('Unlock');
      expect(lockOf('Style').getAttribute('title')).toBe('Unlock');
      expect(lockOf('Style').getAttribute('data-locked')).toBe('true');
      // Locking is no change of the preset: no URL, no undo.
      expect(code()).toBe(DEFAULT_CODE);
      expect(pageOf(harness).canUndo()).toBe(false);
      await userEvent.click(lockOf('Style'));
      await harness.fixture.whenStable();
      expect(lockOf('Style').getAttribute('data-locked')).toBe('false');
    });

    it('keeps the locked rows on Shuffle, and not on Reset or Open Preset', async () => {
      const start = { ...DEFAULT_PRESET, baseColor: 'olive' as const };
      const harness = await open(`/create?preset=${encodePreset(start)}`);
      const page = pageOf(harness);
      const from = { preset: start, primary: null };
      // A draw that changes both the style and the base color when nothing is locked.
      const draw = Array.from({ length: 40 }, (_, i) => (i + 0.5) / 40).find((r) => {
        const next = shuffle(from, () => r).preset;
        return next.style !== start.style && next.baseColor !== start.baseColor;
      });
      expect(draw).toBeDefined();
      await userEvent.click(lockOf('Style'));
      await userEvent.click(lockOf('Base Color'));
      await harness.fixture.whenStable();

      const random = vi.spyOn(Math, 'random').mockReturnValue(draw!);
      fireEvent.keyDown(document.body, { key: 'r' });
      await harness.fixture.whenStable();
      random.mockRestore();
      const locks = new Set<LockKey>(['style', 'baseColor']);
      const expected = shuffle(from, () => draw!, locks).preset;
      expect(expected).toMatchObject({ style: start.style, baseColor: 'olive' });
      expect(code()).toBe(encodePreset(expected));
      expect(row('Style').textContent).toContain('t0');
      expect(row('Base Color').textContent).toContain('Olive');

      // use-reset.tsx reads no locks: the base color goes back to the style's.
      fireEvent.keyDown(document.body, { key: 'R', shiftKey: true });
      fireEvent.keyDown(document.body, { key: 'R', shiftKey: true });
      await harness.fixture.whenStable();
      expect(code()).toBe(DEFAULT_CODE);

      // Nor does Open Preset: the code is applied as it is.
      const opened = encodePreset({ ...DEFAULT_PRESET, style: 'nova', baseColor: 'stone' });
      page.presetInput.set(opened);
      page.openPreset(new Event('submit'));
      await harness.fixture.whenStable();
      expect(code()).toBe(opened);
      // The locks last: they are still drawn as locked.
      expect(lockOf('Style').getAttribute('data-locked')).toBe('true');
    });
  });

  // components/icon-library-picker.tsx, and icon-placeholder.tsx for what the preview draws.
  describe('the icon library', () => {
    /** How many icons of the previewed item each library draws. */
    const drawn = () => {
      const icons = [...surface().querySelectorAll('docs-view svg[aria-hidden]')];
      return {
        lucide: icons.filter((icon) => icon.classList.contains('lucide')).length,
        tabler: icons.filter((icon) => icon.classList.contains('tabler-icon')).length,
        hugeicons: icons.filter((icon) => icon.getAttribute('color') === 'currentColor').length,
        phosphor: icons.filter((icon) => icon.getAttribute('viewBox') === '0 0 256 256').length,
        remixicon: icons.filter((icon) => icon.classList.contains('remixicon')).length,
      };
    };
    const NONE = { lucide: 0, tabler: 0, hugeicons: 0, phosphor: 0, remixicon: 0 };
    /** Waits until the previewed item draws every icon it drew in Lucide in `library`, and none in another. */
    const draws = async (harness: RouterTestingHarness, library: keyof typeof NONE, count: number) =>
      vi.waitFor(
        async () => {
          await harness.fixture.whenStable();
          expect(JSON.stringify(drawn())).toBe(JSON.stringify({ ...NONE, [library]: count }));
        },
        { timeout: scaled(5_000) },
      );
    const logo = () => document.querySelector('[data-library]') as HTMLElement;

    it('draws the library that is picked in the preview, on the row and in the code, and Undo puts Lucide back', async () => {
      const harness = await open('/create');
      await vi.waitFor(async () => {
        await harness.fixture.whenStable();
        expect(drawn().lucide).toBeGreaterThan(20);
      });
      const count = drawn().lucide;
      expect(drawn()).toEqual({ ...NONE, lucide: count });
      expect(row('Icon Library').textContent).toContain('Lucide');
      expect(logo().dataset['library']).toBe('lucide');

      await pick(harness, 'Icon Library', 'Tabler Icons');
      expect(code()).toBe(encodePreset({ ...DEFAULT_PRESET, iconLibrary: 'tabler' }));
      expect(row('Icon Library').textContent).toContain('Tabler Icons');
      expect(logo().dataset['library']).toBe('tabler');
      expect(logo().querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 32 32');
      await draws(harness, 'tabler', count);
      // The select of the previewed card: Tabler's selector, with the classes shadcn's component gives the icon.
      const chevron = surface().querySelector('[data-slot="select-trigger"] svg')!;
      expect([...chevron.classList]).toEqual(expect.arrayContaining(['tabler-icon', 'tabler-icon-selector', 'cn-select-trigger-icon']));
      expect([...chevron.children].map((path) => path.getAttribute('d'))).toEqual(['M8 9l4 -4l4 4', 'M16 15l-4 4l-4 -4']);

      await closeList(harness);
      await pick(harness, 'Icon Library', 'HugeIcons');
      await draws(harness, 'hugeicons', count);
      await closeList(harness);
      await pick(harness, 'Icon Library', 'Remix Icon');
      await draws(harness, 'remixicon', count);

      const page = pageOf(harness);
      // The list is still open on the item that was picked, which is previewed while it is.
      await closeList(harness);
      for (const library of ['hugeicons', 'tabler', 'lucide'] as const) {
        page.undo();
        await draws(harness, library, count);
      }
      expect(code()).toBe(DEFAULT_CODE);
    });

    it("opens a code with its library, and resets to the library of the style's preset", async () => {
      const harness = await open(`/create?preset=${encodePreset({ ...DEFAULT_PRESET, style: 'maia', iconLibrary: 'phosphor' })}`);
      expect(row('Icon Library').textContent).toContain('Phosphor Icons');
      await vi.waitFor(async () => {
        await harness.fixture.whenStable();
        expect(drawn().phosphor).toBeGreaterThan(20);
      });
      const count = drawn().phosphor;
      expect(drawn()).toEqual({ ...NONE, phosphor: count });

      // registry/config.ts: maia's preset draws Hugeicons.
      const page = pageOf(harness);
      page.reset();
      await harness.fixture.whenStable();
      expect(code()).toBe(encodePreset(STYLE_PRESETS.maia));
      expect(row('Icon Library').textContent).toContain('HugeIcons');
      await draws(harness, 'hugeicons', count);
    });

    // picker.tsx draws its check through IconPlaceholder, which reads the library of the preset.
    it("draws the check of a row's list in the library of the preset, and not in one a row previews", async () => {
      const harness = await open('/create');
      // The list of a row stays in the page once it was opened, so the item is asked for by its name.
      const checks = async () => {
        await userEvent.click(row('Style'));
        const checked = await screen.findByRole('menuitemradio', { name: 't0', hidden: true });
        expect(checked.getAttribute('aria-checked')).toBe('true');
        return { checked };
      };
      // Lucide: the check of the menu item itself, and nothing beside it.
      const lucide = await checks();
      expect(lucide.checked.querySelectorAll('svg')).toHaveLength(1);
      expect(lucide.checked.querySelector('svg')!.classList.contains('lucide-check')).toBe(true);
      expect(lucide.checked.querySelector('[data-slot="dropdown-menu-radio-item-indicator"]')).toBeNull();
      await closeList(harness);

      await pick(harness, 'Icon Library', 'Phosphor Icons');
      await closeList(harness);
      await vi.waitFor(async () => {
        await harness.fixture.whenStable();
        expect(drawn().phosphor).toBeGreaterThan(20);
      });
      const phosphor = await checks();
      const own = phosphor.checked.querySelector('[data-slot="dropdown-menu-radio-item-indicator"] svg')!;
      expect(own.getAttribute('viewBox')).toBe('0 0 256 256');
      expect(own.getAttribute('fill')).toBe('currentColor');
      // The check of the menu item is still its first element, which the row hides.
      expect(phosphor.checked.className).toContain('[&>span:first-child]:hidden');
      expect(phosphor.checked.firstElementChild!.querySelector('svg.lucide-check')).not.toBeNull();
      // An item that is not checked draws no check of the library either.
      const other = screen.getByRole('menuitemradio', { name: 'Nova', hidden: true });
      expect(other.getAttribute('aria-checked')).toBe('false');
      expect(other.querySelector('[data-slot="dropdown-menu-radio-item-indicator"] svg')).toBeNull();
      await closeList(harness);

      // A previewed library changes the preview, and the check stays in the library of the preset.
      await userEvent.click(row('Icon Library'));
      fireEvent.mouseMove(await screen.findByRole('menuitemradio', { name: 'Tabler Icons', hidden: true }));
      await vi.waitFor(async () => {
        await harness.fixture.whenStable();
        expect(drawn().tabler).toBeGreaterThan(20);
      });
      const still = screen.getByRole('menuitemradio', { name: 'Phosphor Icons', hidden: true });
      expect(still.querySelector('[data-slot="dropdown-menu-radio-item-indicator"] svg')!.getAttribute('viewBox')).toBe('0 0 256 256');
    });

    it('previews the library a pointer settles on, and puts the chosen one back when the list is left', async () => {
      const harness = await open('/create');
      await vi.waitFor(async () => {
        await harness.fixture.whenStable();
        expect(drawn().lucide).toBeGreaterThan(20);
      });
      const count = drawn().lucide;
      await userEvent.click(row('Icon Library'));
      const option = await screen.findByRole('menuitemradio', { name: 'Phosphor Icons', hidden: true });
      fireEvent.mouseMove(option);
      await draws(harness, 'phosphor', count);
      expect(code()).toBe(DEFAULT_CODE);
      expect(row('Icon Library').textContent).toContain('Lucide');
      expect(pageOf(harness).canUndo()).toBe(false);

      fireEvent.mouseLeave(option.closest('[data-slot="menu-content"]') as HTMLElement);
      await draws(harness, 'lucide', count);
    });

    it('leaves Lucide to the other pages, which draw from the same files', async () => {
      const harness = await open(`/create?preset=${encodePreset({ ...DEFAULT_PRESET, iconLibrary: 'tabler' })}`);
      const icons = TestBed.inject(PreviewIcons);
      expect(icons.chosen()).toBe('tabler');
      await harness.navigateByUrl('/other');
      expect(icons.chosen()).toBe('lucide');
      await vi.waitFor(() => expect(icons.library()).toBe('lucide'));
    });
  });

  it('hands a previewed block the fonts of the preset', async () => {
    const preset = encodePreset({ ...DEFAULT_PRESET, font: 'inter', fontHeading: 'lora' });
    await open(`/create?item=preview&preset=${preset}`);
    expect(await within(surface()).findByText('t0 - Lora', undefined, { timeout: LOAD_TIMEOUT_MS })).toBeTruthy();
  }, LOAD_TIMEOUT_MS);

  it('keeps its own page of components as an item', async () => {
    await open(`/create?item=${SAMPLE}`);
    expect(within(surface()).getByRole('heading', { name: 'Create an account' })).toBeTruthy();
    // Its cards lie on the muted surface behind the preview.
    expect(surface().classList.contains('bg-background')).toBe(false);
  });

  it('draws the components that answer a finger as an item', async () => {
    await open(`/create?item=${TOUCH}`);
    expect(within(surface()).getByRole('button', { name: 'Send invite' })).toBeTruthy();
    expect(within(surface()).getByRole('slider', { name: 'Closing price' })).toBeTruthy();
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
  it('lists every block and example of the registry, then the two pages of the builder', () => {
    expect(EXPLORER_GROUPS.map((group) => group.label)).toEqual(['Blocks', 'Examples', 'Theme']);
    expect(EXPLORER_ITEMS.map((item) => item.value).sort()).toEqual([...viewNames, SAMPLE, TOUCH].sort());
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
      // The registry's own blocks follow upstream's, in the order of the blocks page.
      ...BLOCKS.filter((block) => block.upstream === false).map((block) => block.name.replace(/(^|-)(\w)/g, (_, dash, letter) => (dash ? ' ' : '') + letter.toUpperCase())),
      'Button',
      'Dialog',
      'Dropdown Menu',
      'Select',
      'Tabs',
      'Tooltip',
      'Components',
      'Touch',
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
