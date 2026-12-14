// The variant demos of the avatar page, as a reader sees them: each avatar named by its image with its
// initials behind it, the badge and the group count where the demo draws them, the sizes, the account
// menu that opens from an avatar, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { PreviewLanguage } from '../../docs/preview/language';
import { AvatarBadgeDemo } from './badge-demo';
import { AvatarBadgeIconDemo } from './badge-icon-demo';
import { AvatarBasicDemo } from './basic-demo';
import { AvatarDropdownDemo } from './dropdown-demo';
import { AvatarGroupCountDemo } from './group-count-demo';
import { AvatarGroupCountIconDemo } from './group-count-icon-demo';
import { AvatarGroupDemo } from './group-demo';
import { AvatarGroupSpreadDemo } from './group-spread-demo';
import { AvatarRtlDemo } from './rtl-demo';
import { AvatarSizeDemo } from './size-demo';

// jsdom has no top layer, so an open popover counts as hidden unless a rule shows it, as
// projects/registry/test-setup.ts does for the registry's specs.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

interface Drawn {
  readonly alt: string;
  readonly initials: string;
  readonly size: string;
  readonly badge: boolean;
}

const avatar = (alt: string, initials: string, size = 'default', badge = false): Drawn => ({ alt, initials, size, badge });
const trio = [avatar('@shadcn', 'CN'), avatar('@maxleiter', 'LR'), avatar('@evilrabbit', 'ER')];

// Every avatar of each demo in order, and the text of its group count (null with no count).
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, avatars: readonly Drawn[], count: string | null])[] = [
  ['avatar-basic', AvatarBasicDemo, [avatar('@shadcn', 'CN')], null],
  ['avatar-badge', AvatarBadgeDemo, [avatar('@shadcn', 'CN', 'default', true)], null],
  ['avatar-badge-icon', AvatarBadgeIconDemo, [avatar('@pranathip', 'PP', 'default', true)], null],
  ['avatar-group', AvatarGroupDemo, trio, null],
  ['avatar-group-count', AvatarGroupCountDemo, trio, '+3'],
  ['avatar-group-count-icon', AvatarGroupCountIconDemo, trio, ''],
  [
    'avatar-group-spread',
    AvatarGroupSpreadDemo,
    [avatar('', 'CN', 'lg'), avatar('', 'LR', 'lg'), avatar('', 'ER', 'lg'), avatar('', 'PP', 'lg')],
    null,
  ],
  ['avatar-size', AvatarSizeDemo, [avatar('@shadcn', 'CN', 'sm'), avatar('@shadcn', 'CN'), avatar('@shadcn', 'CN', 'lg')], null],
  ['avatar-dropdown', AvatarDropdownDemo, [avatar('shadcn', 'CN')], null],
  ['avatar-rtl', AvatarRtlDemo, [avatar('@shadcn', 'CN'), avatar('@evilrabbit', 'ER', 'default', true), ...trio], '+٣'],
];

const avatarsOf = (container: Element): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('[data-slot="avatar"]')];

const drawn = (root: HTMLElement): Drawn => ({
  alt: root.querySelector('img')!.getAttribute('alt')!,
  initials: root.querySelector('[t0AvatarFallback]')!.textContent!.trim(),
  size: root.getAttribute('data-size')!,
  badge: root.querySelector('[data-slot="avatar-badge"]') !== null,
});

describe('avatar variant demos', () => {
  it.each(DEMOS)('%s draws its avatars with their image, initials, size and badge', async (_key, demo, avatars, count) => {
    const { container } = await render(demo);
    expect(avatarsOf(container).map(drawn)).toEqual(avatars);
    const shown = container.querySelector('[data-slot="avatar-group-count"]');
    expect(shown?.textContent!.trim() ?? null).toBe(count);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  // Each avatar's loading state is readable through the bridge, so every demo has entries, not only the menu.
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

  it('keeps the green of the badge demo over the badge color of the part', async () => {
    const { container } = await render(AvatarBadgeDemo);
    const badge = container.querySelector<HTMLElement>('[data-slot="avatar-badge"]')!;
    expect(badge.classList).toContain('bg-green-600');
    expect(badge.classList).not.toContain('bg-primary');
  });

  it.each<readonly [Type<unknown>, string]>([
    [AvatarBadgeIconDemo, 'avatar-badge'],
    [AvatarGroupCountIconDemo, 'avatar-group-count'],
  ])('draws the plus icon inside its part (%#)', async (demo, slot) => {
    const { container } = await render(demo);
    expect(container.querySelector(`[data-slot="${slot}"] svg`)).toBeTruthy();
  });

  it('puts the count of the group after its avatars', async () => {
    const { container } = await render(AvatarGroupCountDemo);
    const group = container.querySelector('[data-slot="avatar-group"]')!;
    expect(group.lastElementChild!.getAttribute('data-slot')).toBe('avatar-group-count');
  });

  it('says who the pressed avatar of the spread demo is', async () => {
    const { container } = await render(AvatarGroupSpreadDemo);
    const group = screen.getByRole('group', { name: 'Reviewers' });
    const name = container.querySelector('p')!;
    expect(name.textContent).toBe('shadcn');
    await userEvent.setup().click(within(group).getByRole('button', { name: 'evilrabbit' }));
    expect(name.textContent).toBe('evilrabbit');
    const pressed = within(group).getAllByRole('button').filter((button) => button.getAttribute('aria-pressed') === 'true');
    expect(pressed.map((button) => button.getAttribute('aria-label'))).toEqual(['evilrabbit']);
  });

  it('opens the account menu from the avatar, and Escape closes it', async () => {
    await render(AvatarDropdownDemo);
    const user = userEvent.setup();
    const trigger = screen.getByRole('button', { name: 'Open account menu' });
    expect(trigger.querySelector('[data-slot="avatar"]')).toBeTruthy();
    await user.click(trigger);
    await settle();
    const menu = screen.getByRole('menu');
    expect(within(menu).getAllByRole('menuitem').map((row) => row.textContent!.trim())).toEqual(['Profile', 'Billing', 'Settings', 'Log out']);
    expect(within(menu).getByRole('menuitem', { name: 'Log out' }).getAttribute('data-variant')).toBe('destructive');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('draws the RTL demo right to left in Arabic', async () => {
    const { container } = await render(AvatarRtlDemo);
    expect(container.querySelector('div')!.getAttribute('dir')).toBe('rtl');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(AvatarRtlDemo, { providers: [{ provide: PreviewLanguage, useValue: preview }] });
    const row = container.querySelector('div')!;
    expect(row.getAttribute('dir')).toBe('rtl');
    expect(container.querySelector('[data-slot="avatar-group-count"]')!.textContent!.trim()).toBe('+3');

    preview.language.set('en');
    fixture.detectChanges();
    expect(row.getAttribute('dir')).toBe('ltr');
  });
});
