// The variant demos of the collapsible page, as a reader uses them: each trigger opens and closes its
// panel, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { CollapsibleAnimatedDemo } from './animated-demo';
import { CollapsibleBasicDemo } from './basic-demo';
import { CollapsibleFileTreeDemo } from './file-tree-demo';
import { CollapsibleRtlDemo } from './rtl-demo';
import { CollapsibleSettingsDemo } from './settings-demo';

// Each demo, and the name of the trigger that opens its first panel.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, trigger: string])[] = [
  ['collapsible-basic', CollapsibleBasicDemo, 'Product details'],
  ['collapsible-settings', CollapsibleSettingsDemo, 'Separate corner radii'],
  ['collapsible-file-tree', CollapsibleFileTreeDemo, 'components'],
  ['collapsible-rtl', CollapsibleRtlDemo, 'Toggle details'],
  ['collapsible-animated', CollapsibleAnimatedDemo, 'Delivery notes'],
];

const visible = (element: Element): boolean => element.isConnected && element.closest('[hidden]') === null;

describe('collapsible variant demos', () => {
  it.each(DEMOS)('%s opens and closes its panel from its trigger', async (_key, demo, name) => {
    const user = userEvent.setup();
    await render(demo);
    const trigger = screen.getByRole('button', { name });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.hasAttribute('data-open')).toBe(true);
    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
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

  it('shows the basic panel text and its button only while open, and shades the open collapsible', async () => {
    const user = userEvent.setup();
    const { container } = await render(CollapsibleBasicDemo);
    expect(screen.queryByRole('button', { name: 'Learn More' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Product details' }));
    expect(visible(screen.getByText(/This panel can be expanded or collapsed/))).toBe(true);
    expect(visible(screen.getByRole('button', { name: 'Learn More' }))).toBe(true);
    const root = container.querySelector('[data-slot="collapsible"]')!;
    expect(root.hasAttribute('data-open')).toBe(true);
    expect(root.className).toContain('data-open:bg-muted');
  });

  it('reveals the second row of radius fields and swaps the icon in the settings panel', async () => {
    const user = userEvent.setup();
    const { container } = await render(CollapsibleSettingsDemo);
    const trigger = screen.getByRole('button', { name: 'Separate corner radii' });
    expect((screen.getByRole('textbox', { name: 'Top radius X' }) as HTMLInputElement).value).toBe('0');
    expect(screen.queryByRole('textbox', { name: 'Bottom radius X' })).toBeNull();
    expect(trigger.querySelector('svg')!.getAttribute('class')).toContain('lucide-maximize');

    await user.click(trigger);
    expect(visible(screen.getByRole('textbox', { name: 'Bottom radius X' }))).toBe(true);
    expect(visible(screen.getByRole('textbox', { name: 'Bottom radius Y' }))).toBe(true);
    expect(trigger.querySelector('svg')!.getAttribute('class')).toContain('lucide-minimize');
    expect(container.querySelectorAll('input')).toHaveLength(4);
  });

  it('opens nested folders of the file tree, each showing its files', async () => {
    const user = userEvent.setup();
    await render(CollapsibleFileTreeDemo);
    expect(screen.getByRole('tab', { name: 'Explorer' }).getAttribute('aria-selected')).toBe('true');
    expect(visible(screen.getByRole('button', { name: 'README.md' }))).toBe(true);
    expect(screen.queryByRole('button', { name: 'ui' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'components' }));
    await user.click(screen.getByRole('button', { name: 'ui' }));
    expect(visible(screen.getByRole('button', { name: 'dialog.tsx' }))).toBe(true);
    expect(visible(screen.getByRole('button', { name: 'login-form.tsx' }))).toBe(true);
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(CollapsibleRtlDemo);
    const root = container.querySelector('[data-slot="collapsible"]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('heading', { name: 'الطلب #4189' })).toBeTruthy();
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(CollapsibleRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('[data-slot="collapsible"]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('heading', { name: 'הזמנה #4189' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('heading', { name: 'Order #4189' })).toBeTruthy();
  });
});
