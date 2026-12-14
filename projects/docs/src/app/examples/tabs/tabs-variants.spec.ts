// The variant demos of the tabs page, as a reader uses them: a click or an arrow key selects a tab and
// shows its panel, a disabled tab cannot be selected, the RTL demo follows the frame's language and
// direction, and each demo is clean through ui-sdk's bridge (K5). Every query reads inside its own fixture.
import '../../../testing/jsdom';
import { type Provider, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { TabsAutoHeightDemo } from './auto-height-demo';
import { TabsDisabledDemo } from './disabled-demo';
import { TabsIconsDemo } from './icons-demo';
import { TabsLeadDemo } from './lead-demo';
import { TabsLineDemo } from './line-demo';
import { TabsRtlDemo } from './rtl-demo';
import { TabsVerticalDemo } from './vertical-demo';

// Each demo, the name of its list, the tab selected at first, and another tab to select.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, list: string, first: string, next: string])[] = [
  ['tabs-lead', TabsLeadDemo, 'Project sections', 'Overview', 'Reports'],
  ['tabs-line', TabsLineDemo, 'Dashboard sections', 'Overview', 'Analytics'],
  ['tabs-vertical', TabsVerticalDemo, 'Settings sections', 'Account', 'Notifications'],
  ['tabs-disabled', TabsDisabledDemo, 'Site sections', 'Home', 'Home'],
  ['tabs-icons', TabsIconsDemo, 'Component views', 'Preview', 'Code'],
  ['tabs-rtl', TabsRtlDemo, 'أقسام المشروع', 'نظرة عامة', 'التقارير'],
  ['tabs-auto-height', TabsAutoHeightDemo, 'Order', 'Summary', 'Items'],
];

const selected = (tab: HTMLElement): boolean => tab.getAttribute('aria-selected') === 'true';

async function renderDemo(demo: Type<unknown>, providers: Provider[] = []) {
  const result = await render(demo, { providers });
  return { ...result, view: within(result.container as HTMLElement) };
}

describe('tabs variant demos', () => {
  it.each(DEMOS)('%s starts on its first tab and selects another on click', async (_key, demo, list, first, next) => {
    const user = userEvent.setup();
    const { view } = await renderDemo(demo);
    const tabs = within(view.getByRole('tablist', { name: list }));
    expect(selected(tabs.getByRole('tab', { name: first }))).toBe(true);
    await user.click(tabs.getByRole('tab', { name: next }));
    expect(selected(tabs.getByRole('tab', { name: next }))).toBe(true);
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

  it('shows the panel of the selected tab in the lead demo, and moves with the arrow keys', async () => {
    const user = userEvent.setup();
    const { view } = await renderDemo(TabsLeadDemo);
    expect(view.getByRole('tabpanel').textContent).toContain('You have 12 active projects');
    expect(view.getAllByRole('tab')).toHaveLength(4);

    view.getByRole('tab', { name: 'Overview' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(selected(view.getByRole('tab', { name: 'Analytics' }))).toBe(true);
    expect(view.getByRole('tabpanel').textContent).toContain('Page views are up 25%');

    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(selected(view.getByRole('tab', { name: 'Settings' }))).toBe(true);
    expect(view.getByRole('tabpanel').textContent).toContain('Configure notifications');
  });

  it('marks the line list with its variant', async () => {
    const { view } = await renderDemo(TabsLineDemo);
    expect(view.getByRole('tablist', { name: 'Dashboard sections' }).getAttribute('data-variant')).toBe('line');
  });

  it('lays the vertical demo out vertically, and moves with the up and down arrows', async () => {
    const user = userEvent.setup();
    const { view } = await renderDemo(TabsVerticalDemo);
    const list = view.getByRole('tablist', { name: 'Settings sections' });
    expect(list.getAttribute('aria-orientation')).toBe('vertical');
    view.getByRole('tab', { name: 'Account' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(selected(view.getByRole('tab', { name: 'Password' }))).toBe(true);
    await user.keyboard('{ArrowUp}');
    expect(selected(view.getByRole('tab', { name: 'Account' }))).toBe(true);
  });

  it('keeps the disabled tab unselected by click and by keyboard', async () => {
    const user = userEvent.setup();
    const { view } = await renderDemo(TabsDisabledDemo);
    const disabled = view.getByRole('tab', { name: 'Disabled' });
    expect(disabled.getAttribute('aria-disabled')).toBe('true');
    await user.click(disabled);
    expect(selected(disabled)).toBe(false);
    view.getByRole('tab', { name: 'Home' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(selected(disabled)).toBe(false);
    expect(selected(view.getByRole('tab', { name: 'Home' }))).toBe(true);
  });

  it('draws an icon before the text of each tab in the icons demo, named by its text', async () => {
    const { view } = await renderDemo(TabsIconsDemo);
    for (const name of ['Preview', 'Code']) {
      const tab = view.getByRole('tab', { name });
      expect(tab.firstElementChild?.tagName.toLowerCase()).toBe('svg');
    }
  });

  it('draws the RTL demo right to left in Arabic, with the left arrow moving forward', async () => {
    const user = userEvent.setup();
    const { container, view } = await renderDemo(TabsRtlDemo);
    expect(container.querySelector('[data-slot="tabs"]')!.getAttribute('dir')).toBe('rtl');
    expect(view.getByRole('tabpanel').textContent).toContain('لديك ١٢ مشروعًا نشطًا');
    view.getByRole('tab', { name: 'نظرة عامة' }).focus();
    await user.keyboard('{ArrowLeft}');
    expect(selected(view.getByRole('tab', { name: 'التحليلات' }))).toBe(true);
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture, view } = await renderDemo(TabsRtlDemo, [{ provide: PreviewLanguage, useValue: preview }]);
    const root = container.querySelector('[data-slot="tabs"]')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(view.getByRole('tablist', { name: 'חלקי הפרויקט' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(view.getByRole('tab', { name: 'Overview' })).toBeTruthy();
    expect(view.getByRole('tabpanel').textContent).toContain('You have 12 active projects');
  });
});
