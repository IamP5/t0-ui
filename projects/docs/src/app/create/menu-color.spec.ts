import '../../testing/jsdom';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DEFAULT_PRESET, compileTheme, type MenuColor } from '@t0/theme';
import { INVERTED_MENU_STYLE, MenuColorSurface, invertedMenuCss } from './menu-color';

@Component({
  imports: [MenuColorSurface],
  template: `
    <div data-testid="outside" class="cn-menu-target"></div>
    <div data-slot="theme-preview" [docsMenuColor]="compiled()">
      <div data-testid="first" class="cn-menu-target cn-menu-translucent"></div>
      @if (second()) {
        <div data-testid="second" class="cn-menu-target"></div>
      }
      <div data-testid="other"></div>
    </div>
  `,
})
class Host {
  readonly menuColor = signal<MenuColor>('default');
  readonly accent = signal<'base' | 'blue'>('base');
  readonly second = signal(false);
  readonly compiled = () => compileTheme({ ...DEFAULT_PRESET, menuColor: this.menuColor(), accent: this.accent() });
}

const dark = (id: string) => document.querySelector(`[data-testid="${id}"]`)!.classList.contains('dark');
const sheet = () => document.head.querySelector(`style[${INVERTED_MENU_STYLE}]`);
/** A MutationObserver calls back in a microtask. */
const observed = () => new Promise((resolve) => setTimeout(resolve));

describe('the menu color of the preview', () => {
  it('gives every menu of the preview the class dark while the menu is inverted, and no other element', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect([dark('first'), dark('outside'), dark('other')]).toEqual([false, false, false]);

    for (const menuColor of ['inverted', 'inverted-translucent'] as const) {
      fixture.componentInstance.menuColor.set(menuColor);
      await fixture.whenStable();
      expect([dark('first'), dark('outside'), dark('other')], menuColor).toEqual([true, false, false]);
    }
    // The class of the part stays: the stylesheet of the preview decides whether it draws.
    expect(document.querySelector('[data-testid="first"]')!.className).toBe('cn-menu-target cn-menu-translucent dark');

    for (const menuColor of ['default-translucent', 'default'] as const) {
      fixture.componentInstance.menuColor.set(menuColor);
      await fixture.whenStable();
      expect(dark('first'), menuColor).toBe(false);
    }
  });

  it('marks a menu that is drawn later, as a menu of a block is when the item changes', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.menuColor.set('inverted');
    await fixture.whenStable();
    fixture.componentInstance.second.set(true);
    await fixture.whenStable();
    await observed();
    expect(dark('second')).toBe(true);
    // A class a part writes again does not take the mark away for good.
    document.querySelector('[data-testid="second"]')!.className = 'cn-menu-target';
    await observed();
    expect(dark('second')).toBe(true);
  });

  it("holds the preset's dark tokens for such a menu in a rule that outweighs the site's .dark, and takes it out with the page", async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const compiled = compileTheme(DEFAULT_PRESET);
    expect(sheet()?.textContent).toBe(invertedMenuCss(compiled));
    expect(invertedMenuCss(compiled)).toMatch(/^\[data-slot=theme-preview\] \.cn-menu-target\.dark\{color-scheme:dark;--background:/);
    expect(invertedMenuCss(compiled)).toContain(`--popover:${compiled.dark.popover};`);
    expect(invertedMenuCss(compiled)).not.toContain(`--popover:${compiled.light.popover};`);

    fixture.componentInstance.accent.set('blue');
    await fixture.whenStable();
    expect(sheet()?.textContent).toContain(`--primary:${compileTheme({ ...DEFAULT_PRESET, accent: 'blue' }).dark.primary};`);

    fixture.destroy();
    expect(sheet()).toBeNull();
  });
});
