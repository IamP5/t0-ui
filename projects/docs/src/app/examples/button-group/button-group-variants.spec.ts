// The variant demos of the button group page, as a reader uses them: each group draws its controls
// joined in the orientation it names, its popups open from their triggers, its controls do what they
// say, and each demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { ButtonGroupDropdownDemo } from './dropdown-demo';
import { ButtonGroupIndicatorDemo } from './indicator-demo';
import { ButtonGroupInputDemo } from './input-demo';
import { ButtonGroupInputGroupDemo } from './input-group-demo';
import { ButtonGroupNestedDemo } from './nested-demo';
import { ButtonGroupOrientationDemo } from './orientation-demo';
import { ButtonGroupPopoverDemo } from './popover-demo';
import { ButtonGroupRtlDemo } from './rtl-demo';
import { ButtonGroupSelectDemo } from './select-demo';
import { ButtonGroupSeparatorDemo } from './separator-demo';
import { ButtonGroupSizeDemo } from './size-demo';
import { ButtonGroupSplitDemo } from './split-demo';
import { ButtonGroupSplitMenuDemo } from './split-menu-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it, as
// projects/registry/test-setup.ts does for the registry's specs.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>])[] = [
  ['button-group-orientation', ButtonGroupOrientationDemo],
  ['button-group-size', ButtonGroupSizeDemo],
  ['button-group-nested', ButtonGroupNestedDemo],
  ['button-group-separator', ButtonGroupSeparatorDemo],
  ['button-group-split', ButtonGroupSplitDemo],
  ['button-group-input', ButtonGroupInputDemo],
  ['button-group-input-group', ButtonGroupInputGroupDemo],
  ['button-group-dropdown', ButtonGroupDropdownDemo],
  ['button-group-select', ButtonGroupSelectDemo],
  ['button-group-popover', ButtonGroupPopoverDemo],
  ['button-group-rtl', ButtonGroupRtlDemo],
  ['button-group-split-menu', ButtonGroupSplitMenuDemo],
  ['button-group-indicator', ButtonGroupIndicatorDemo],
];

const groups = (container: Element) => [...container.querySelectorAll<HTMLElement>('[data-slot="button-group"]')];

describe('button group variant demos', () => {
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

  it('stacks the orientation demo in a column named for what it controls', async () => {
    await render(ButtonGroupOrientationDemo);
    const group = screen.getByRole('group', { name: 'Media controls' });
    expect(group.getAttribute('data-orientation')).toBe('vertical');
    expect(within(group).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['Increase', 'Decrease']);
  });

  it('draws one size per row of the size demo', async () => {
    const { container } = await render(ButtonGroupSizeDemo);
    expect(groups(container).map((group) => [...group.children].map((button) => button.getAttribute('data-size')))).toEqual([
      ['sm', 'sm', 'sm', 'icon-sm'],
      ['default', 'default', 'default', 'icon'],
      ['lg', 'lg', 'lg', 'icon-lg'],
    ]);
  });

  it.each<Type<unknown>>([ButtonGroupNestedDemo, ButtonGroupInputGroupDemo])('nests two groups in one outer group (%#)', async (demo) => {
    const { container } = await render(demo);
    const [outer, ...inner] = groups(container);
    expect(inner.map((group) => group.parentElement)).toEqual([outer, outer]);
  });

  it.each<readonly [Type<unknown>, readonly string[]]>([
    [ButtonGroupSeparatorDemo, ['Copy', 'Paste']],
    [ButtonGroupSplitDemo, ['Button', 'Add']],
  ])('splits the two buttons of a row with a vertical separator (%#)', async (demo, names) => {
    await render(demo);
    const separator = screen.getByRole('separator');
    expect(separator.getAttribute('aria-orientation')).toBe('vertical');
    expect(separator.previousElementSibling).toBe(screen.getByRole('button', { name: names[0] }));
    expect(separator.nextElementSibling).toBe(screen.getByRole('button', { name: names[1] }));
  });

  it('puts the search field and its button side by side', async () => {
    await render(ButtonGroupInputDemo);
    const input = screen.getByRole('textbox', { name: 'Keywords' });
    expect(input.nextElementSibling).toBe(screen.getByRole('button', { name: 'Search' }));
  });

  it('turns voice mode on and off from the input group button', async () => {
    const user = userEvent.setup();
    await render(ButtonGroupInputGroupDemo);
    const voice = screen.getByRole('button', { name: 'Voice Mode' });
    const message = screen.getByRole('textbox', { name: 'Message' }) as HTMLInputElement;
    expect([voice.getAttribute('aria-pressed'), message.disabled, message.placeholder]).toEqual(['false', false, 'Send a message...']);
    await user.click(voice);
    expect([voice.getAttribute('aria-pressed'), voice.getAttribute('data-active'), message.disabled, message.placeholder]).toEqual([
      'true',
      'true',
      true,
      'Record and send audio...',
    ]);
    await user.click(voice);
    expect(message.disabled).toBe(false);
  });

  it('opens the dropdown demo menu with every action, and Escape closes it', async () => {
    const user = userEvent.setup();
    await render(ButtonGroupDropdownDemo);
    const trigger = screen.getByRole('button', { name: 'More options' });
    await user.click(trigger);
    await settle();
    const menu = screen.getByRole('menu');
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual([
      'Mute Conversation',
      'Mark as Read',
      'Report Conversation',
      'Block User',
      'Share Conversation',
      'Copy Conversation',
      'Delete Conversation',
    ]);
    expect(within(menu).getByRole('menuitem', { name: 'Delete Conversation' }).getAttribute('data-variant')).toBe('destructive');
    await user.keyboard('{Escape}');
    await settle();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('chooses a currency in the select demo and shows its sign on the trigger', async () => {
    const user = userEvent.setup();
    await render(ButtonGroupSelectDemo);
    const trigger = screen.getByRole('combobox', { name: 'Currency' });
    expect(trigger.textContent?.trim()).toBe('$');
    await user.click(trigger);
    await settle();
    expect(screen.getAllByRole('option').map((option) => option.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      '$ US Dollar',
      '€ Euro',
      '£ British Pound',
    ]);
    await user.click(screen.getByRole('option', { name: /Euro/ }));
    await settle();
    expect(trigger.textContent?.trim()).toBe('€');
    expect(screen.getByRole('textbox', { name: 'Amount' }).getAttribute('placeholder')).toBe('10.00');
  });

  it('opens the popover demo with a labelled task field', async () => {
    const user = userEvent.setup();
    await render(ButtonGroupPopoverDemo);
    await user.click(screen.getByRole('button', { name: 'Open Popover' }));
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Start a new task with Copilot' });
    const task = within(dialog).getByRole('textbox', { name: 'Task Description' });
    await user.type(task, 'Fix the build');
    expect((task as HTMLTextAreaElement).value).toBe('Fix the build');
  });

  it('draws the RTL demo right to left in Arabic, the menu included and lined up with the end of the trigger', async () => {
    const user = userEvent.setup();
    const { container } = await render(ButtonGroupRtlDemo);
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('button', { name: 'أرشفة' })).toBeTruthy();
    expect(container.querySelector('svg.rtl\\:rotate-180')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'More Options' }));
    await settle();
    const menu = screen.getByRole('menu');
    expect(menu.getAttribute('data-lang')).toBe('ar');
    expect(menu.getAttribute('data-align')).toBe('end');
    expect(within(menu).getByRole('menuitem', { name: 'سلة المهملات' })).toBeTruthy();
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(ButtonGroupRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('div')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(screen.getByRole('button', { name: 'ארכיון' })).toBeTruthy();

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(screen.getByRole('button', { name: 'Archive' })).toBeTruthy();
  });

  it('chooses what the main half of the split menu demo does', async () => {
    const user = userEvent.setup();
    await render(ButtonGroupSplitMenuDemo);
    const main = () => within(screen.getByRole('group', { name: 'Merge' })).getAllByRole('button')[0]!.textContent!.trim();
    expect(main()).toBe('Squash and merge');
    const trigger = screen.getByRole('button', { name: 'Merge method' });
    await user.click(trigger);
    await settle();
    expect(screen.getAllByRole('menuitemradio').map((item) => [item.textContent!.trim(), item.getAttribute('aria-checked')])).toEqual([
      ['Create a merge commit', 'false'],
      ['Squash and merge', 'true'],
      ['Rebase and merge', 'false'],
    ]);
    await user.click(screen.getByRole('menuitemradio', { name: 'Rebase and merge' }));
    await settle();
    expect(main()).toBe('Rebase and merge');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('moves the indicator of the toolbar to the button under the mouse, the menu trigger among them', async () => {
    const user = userEvent.setup();
    await render(ButtonGroupIndicatorDemo);
    const group = screen.getByRole('group', { name: 'Mail actions' });
    const under = () => [...group.querySelectorAll('[data-highlight-target]')];
    expect(under()).toEqual([]);
    for (const name of ['Archive', 'More options']) {
      await user.hover(screen.getByRole('button', { name }));
      expect(under()).toEqual([screen.getByRole('button', { name })]);
    }
  });
});
