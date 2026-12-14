// The variant demos of the item page, as a reader sees and uses them: each item with its title,
// variant and size, the linked items as links an agent can press, the groups as lists, the dropdown
// opening its menu of items, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { ItemAvatarDemo } from './avatar-demo';
import { ItemDropdownDemo } from './dropdown-demo';
import { ItemGroupDemo } from './group-demo';
import { ItemHeaderDemo } from './header-demo';
import { ItemIconDemo } from './icon-demo';
import { ItemImageDemo } from './image-demo';
import { ItemLinkDemo } from './link-demo';
import { ItemRevealDemo } from './reveal-demo';
import { ItemRtlDemo } from './rtl-demo';
import { ItemSizeDemo } from './size-demo';
import { ItemVariantDemo } from './variant-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

interface Drawn {
  readonly title: string;
  readonly variant: string;
  readonly size: string;
}

const item = (title: string, variant = 'default', size = 'default'): Drawn => ({ title, variant, size });

// Every item of each demo in order, and whether the demo has a control an agent can use.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, items: readonly Drawn[], usable: boolean])[] = [
  ['item-variant', ItemVariantDemo, [item('Default Variant'), item('Outline Variant', 'outline'), item('Muted Variant', 'muted')], false],
  [
    'item-size',
    ItemSizeDemo,
    [item('Default Size', 'outline'), item('Small Size', 'outline', 'sm'), item('Extra Small Size', 'outline', 'xs')],
    false,
  ],
  ['item-icon', ItemIconDemo, [item('Security Alert', 'outline')], true],
  ['item-avatar', ItemAvatarDemo, [item('Evil Rabbit', 'outline'), item('No Team Members', 'outline')], true],
  [
    'item-image',
    ItemImageDemo,
    [
      item('Midnight City Lights - Electric Nights', 'outline'),
      item('Coffee Shop Conversations - Urban Stories', 'outline'),
      item('Digital Rain - Binary Beats', 'outline'),
    ],
    true,
  ],
  ['item-group', ItemGroupDemo, ['shadcn', 'maxleiter', 'evilrabbit'].map((name) => item(name, 'outline')), true],
  ['item-header', ItemHeaderDemo, ['v0-1.5-sm', 'v0-1.5-lg', 'v0-2.0-mini'].map((name) => item(name, 'outline')), false],
  ['item-link', ItemLinkDemo, [item('Visit our documentation'), item('External resource', 'outline')], true],
  ['item-dropdown', ItemDropdownDemo, [], true],
  [
    'item-reveal',
    ItemRevealDemo,
    ['Grace joined the team', 'A new API key was created', 'The invoice for May was paid', 'The weekly report was sent'].map((title) =>
      item(title, 'outline'),
    ),
    false,
  ],
  ['item-rtl', ItemRtlDemo, [item('عنصر أساسي', 'outline'), item('تم التحقق من ملفك الشخصي.', 'outline', 'sm')], true],
];

const itemsOf = (container: Element): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('[t0Item], [t0ItemLink]')];

const drawn = (element: HTMLElement): Drawn => ({
  title: element.querySelector('[data-slot="item-title"]')!.textContent!.replace(/\s+/g, ' ').trim(),
  variant: element.getAttribute('data-variant')!,
  size: element.getAttribute('data-size')!,
});

describe('item variant demos', () => {
  it.each(DEMOS)('%s draws its items with their title, variant and size', async (_key, demo, items) => {
    const { container } = await render(demo);
    expect(itemsOf(container).map(drawn)).toEqual(items);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo, _items, usable) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries > 0).toBe(usable);
    } finally {
      fixture.destroy();
    }
  });

  it('sizes the icon of each icon media and leaves the item without a role', async () => {
    const { container } = await render(ItemVariantDemo);
    const media = [...container.querySelectorAll('[data-slot="item-media"]')];
    expect(media.map((element) => element.getAttribute('data-variant'))).toEqual(['icon', 'icon', 'icon']);
    expect(itemsOf(container).every((element) => !element.hasAttribute('role'))).toBe(true);
  });

  it('draws each linked item as a real link to its href, the external one opening a new tab', async () => {
    await render(ItemLinkDemo);
    const docs = screen.getByRole('link', { name: /Visit our documentation/ });
    const external = screen.getByRole('link', { name: /External resource/ });
    expect(docs.getAttribute('href')).toBe('#');
    expect(docs.getAttribute('data-slot')).toBe('button');
    expect(external.getAttribute('target')).toBe('_blank');
    expect(external.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('names each button of the avatar and group demos apart', async () => {
    await render(ItemAvatarDemo);
    expect(screen.getByRole('button', { name: 'Invite Evil Rabbit' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Invite your team' }).textContent!.trim()).toBe('Invite');
  });

  it('draws the group as a list of three items, each with its own add button', async () => {
    await render(ItemGroupDemo);
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      'Add shadcn',
      'Add maxleiter',
      'Add evilrabbit',
    ]);
  });

  it('draws the reveal demo as a list whose items follow one another, each with its icon', async () => {
    await render(ItemRevealDemo);
    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows.map((row) => row.style.getPropertyValue('--motion-index'))).toEqual(['0', '1', '2', '3']);
    expect(rows.every((row) => row.classList.contains('motion-reveal') && row.querySelector('[data-slot="item-media"] svg'))).toBe(true);
  });

  it('draws the image demo as a list of linked songs, each with its cover and duration', async () => {
    const { container } = await render(ItemImageDemo);
    const list = screen.getByRole('list');
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    for (const row of rows) expect(within(row).getByRole('link')).toBeTruthy();
    const covers = [...container.querySelectorAll<HTMLImageElement>('[data-slot="item-media"] img')];
    expect(covers.map((cover) => cover.getAttribute('src'))).toEqual([
      'https://avatar.vercel.sh/Midnight%20City%20Lights',
      'https://avatar.vercel.sh/Coffee%20Shop%20Conversations',
      'https://avatar.vercel.sh/Digital%20Rain',
    ]);
    expect(within(rows[1]).getByText('4:05')).toBeTruthy();
  });

  it('lays the header demo out in three columns, each item with an image header', async () => {
    const { container } = await render(ItemHeaderDemo);
    const group = container.querySelector('[data-slot="item-group"]')!;
    expect(group.classList).toContain('grid');
    expect(group.classList).not.toContain('flex');
    expect(container.querySelectorAll('[data-slot="item-header"] img')).toHaveLength(3);
  });

  it('opens the dropdown from its trigger with one item per person, and Escape closes it', async () => {
    await render(ItemDropdownDemo);
    const user = userEvent.setup();
    const trigger = screen.getByRole('button', { name: 'Select' });
    await user.click(trigger);
    await settle();
    const menu = screen.getByRole('menu');
    const rows = within(menu).getAllByRole('menuitem');
    expect(rows.map((row) => row.querySelector('[data-slot="item-title"]')!.textContent)).toEqual(['shadcn', 'maxleiter', 'evilrabbit']);
    expect(rows.every((row) => row.querySelector('[data-slot="item"]')!.getAttribute('data-size') === 'xs')).toBe(true);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(ItemRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const root = container.querySelector('div')!;
    expect(root.getAttribute('dir')).toBe('rtl');
    expect(itemsOf(container).map(drawn)[0].title).toBe('פריט בסיסי');

    preview.language.set('en');
    fixture.detectChanges();
    expect(root.getAttribute('dir')).toBe('ltr');
    expect(itemsOf(container).map((element) => drawn(element).title)).toEqual(['Basic Item', 'Your profile has been verified.']);
  });
});
