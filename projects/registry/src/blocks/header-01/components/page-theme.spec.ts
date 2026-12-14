// injectPageTheme: the signal that follows the `dark` class of `<html>`, whoever sets it. user-menu-01
// ships its own copy of the file. It cannot be one file of `@/lib`, because it needs a MutationObserver
// and the conventions allow none there. So both copies run every test, and one test holds them equal.
import { Component, DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { injectPageTheme as ofUserMenu } from '@/blocks/user-menu-01/components/page-theme';
import { injectPageTheme as ofHeader } from './page-theme';

it('is the same code in header-01 and in user-menu-01', () => {
  expect(ofHeader).not.toBe(ofUserMenu);
  expect(ofHeader.toString()).toBe(ofUserMenu.toString());
});

describe.each([
  ['header-01', ofHeader],
  ['user-menu-01', ofUserMenu],
])('injectPageTheme of %s', (_block, injectPageTheme) => {
  @Component({ template: '{{ theme.mode() }}' })
  class Host {
    readonly theme = injectPageTheme();
  }

  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return fixture;
  }

  const root = document.documentElement;
  const before = root.className;
  beforeEach(() => root.classList.remove('dark'));
  afterEach(() => {
    vi.unstubAllGlobals();
    root.className = before;
  });

  it('starts with the theme the page has, before any effect ran', () => {
    root.classList.add('dark');
    const { theme } = TestBed.createComponent(Host).componentInstance;
    expect(theme.mode()).toBe('dark');
  });

  it('sets the class of the page, keeps its other classes, and says so at once', async () => {
    root.classList.add('style-nova');
    const { theme } = (await render()).componentInstance;
    theme.set('dark');
    expect([theme.mode(), root.classList.contains('dark')]).toEqual(['dark', true]);
    theme.set('light');
    expect([theme.mode(), root.classList.contains('dark')]).toEqual(['light', false]);
    expect(root.classList.contains('style-nova')).toBe(true);
  });

  it('follows a class that other code sets, also another user of it', async () => {
    const [one, other] = [await render(), TestBed.createComponent(Host)];
    await other.whenStable();
    root.classList.add('dark');
    await vi.waitFor(() => expect(one.componentInstance.theme.mode()).toBe('dark'));
    await one.whenStable();
    expect(one.nativeElement.textContent).toBe('dark');
    other.componentInstance.theme.set('light');
    await vi.waitFor(() => expect(one.componentInstance.theme.mode()).toBe('light'));
  });

  it('stops following once its owner is gone', async () => {
    const fixture = await render();
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    fixture.destroy();
    expect(disconnect).toHaveBeenCalledOnce();
    disconnect.mockRestore();
  });

  it('needs no observer to be read, as on the server', () => {
    vi.stubGlobal('MutationObserver', undefined);
    const page = document.implementation.createHTMLDocument();
    page.documentElement.className = 'dark';
    TestBed.configureTestingModule({ providers: [{ provide: DOCUMENT, useValue: page }] });
    // The observer starts after the first render, which the server has none of.
    expect(TestBed.runInInjectionContext(() => injectPageTheme()).mode()).toBe('dark');
  });
});
