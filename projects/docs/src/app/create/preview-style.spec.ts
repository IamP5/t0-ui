import '../../testing/jsdom';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { STYLES, type Style } from '@t0/theme';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scaled } from '../../../../registry/testing/timeouts';
import { tab } from '../shell/lazy';
import { SHEETS, previewStyle, styleClass } from './preview-style';

// A lazy import takes over 5s when other suites run beside it.
const LOAD_TIMEOUT_MS = scaled(30_000);

type Sheets = typeof SHEETS;
const sheetsInDocument = () => [...document.querySelectorAll<HTMLStyleElement>('style[data-preview-style]')].map((sheet) => sheet.dataset['previewStyle']);

/** One import per style that a test settles by hand. */
function held() {
  const settle = new Map<Style, { give(css: string): void; fail(): void }>();
  const asked: Style[] = [];
  const sheets = Object.fromEntries(
    STYLES.map((style) => [
      style,
      () => {
        asked.push(style);
        return new Promise<{ default: string }>((resolve, reject) => settle.set(style, { give: (css) => resolve({ default: css }), fail: () => reject(new Error('the server answered 404')) }));
      },
    ]),
  ) as unknown as Sheets;
  return { sheets, asked, settle: (style: Style) => settle.get(style)! };
}

let sheets: Sheets = SHEETS;

@Component({ template: `<div data-testid="preview" [class]="style.scope()"></div>` })
class Preview {
  readonly chosen = signal<Style>('rhea');
  readonly style = previewStyle(() => this.chosen(), sheets);
}

async function draw() {
  const fixture = TestBed.createComponent(Preview);
  fixture.detectChanges();
  await Promise.resolve();
  return fixture;
}
const settled = async (fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
  await fixture.whenStable();
  fixture.detectChanges();
};

const original = { ...tab };
beforeEach(() => {
  sessionStorage.clear();
  tab.failed.set(false);
  tab.reload = vi.fn<() => void>();
});
afterEach(() => {
  Object.assign(tab, original);
  tab.failed.set(false);
  sessionStorage.clear();
  sheets = SHEETS;
});

describe('the stylesheet of the style the create page previews', () => {
  it('has a stylesheet for each of the eight styles, written under the class of its style in the base layer', async () => {
    expect(Object.keys(SHEETS).sort()).toEqual([...STYLES].sort());
    for (const style of STYLES) {
      const { default: css } = await SHEETS[style]();
      expect(css, style).toContain(`@layer base{.${styleClass(style)} `);
      expect(css, style).toContain(`.${styleClass(style)} .cn-button{`);
      // No rule of a style is outside the base layer, where it would beat a utility of the app.
      const base = css.indexOf('@layer base{');
      expect(css.indexOf(`.${styleClass(style)}`), style).toBeGreaterThan(base);
      expect(css.slice(css.lastIndexOf(`.${styleClass(style)}`)).replace(/^[^@]*/, '').trim(), style).toMatch(/^(@property [^{]+\{[^}]*\})*$/);
      for (const other of STYLES) if (other !== style) expect(css.includes(`.${styleClass(other)} `), `${style} holds rules of ${other}`).toBe(false);
    }
  }, LOAD_TIMEOUT_MS);

  it('loads only the chosen style, after the stylesheet of the app, and names its class once it is in', async () => {
    const loads = held();
    sheets = loads.sheets;
    const fixture = await draw();
    expect(loads.asked).toEqual(['rhea']);
    expect(fixture.componentInstance.style.scope()).toBeNull();
    expect(sheetsInDocument()).toEqual([]);

    loads.settle('rhea').give('@layer base{.style-rhea .cn-button{height:2rem}}');
    await settled(fixture);
    expect(fixture.componentInstance.style.scope()).toBe('style-rhea');
    expect(sheetsInDocument()).toEqual(['rhea']);
    const sheet = document.querySelector('style[data-preview-style="rhea"]')!;
    expect(sheet.parentElement).toBe(document.body);
    expect(sheet.textContent).toContain('.style-rhea .cn-button');
    expect(fixture.componentInstance.style.failed()).toBeNull();
  });

  it('keeps the style it draws until the next one is in, loads a style once, and takes every stylesheet out when it leaves', async () => {
    const loads = held();
    sheets = loads.sheets;
    const fixture = await draw();
    loads.settle('rhea').give('/* rhea */');
    await settled(fixture);

    fixture.componentInstance.chosen.set('lyra');
    fixture.detectChanges();
    await Promise.resolve();
    expect(loads.asked).toEqual(['rhea', 'lyra']);
    expect(fixture.componentInstance.style.scope()).toBe('style-rhea');
    loads.settle('lyra').give('/* lyra */');
    await settled(fixture);
    expect(fixture.componentInstance.style.scope()).toBe('style-lyra');
    expect(sheetsInDocument()).toEqual(['rhea', 'lyra']);

    fixture.componentInstance.chosen.set('rhea');
    await settled(fixture);
    expect(loads.asked).toEqual(['rhea', 'lyra']);
    expect(fixture.componentInstance.style.scope()).toBe('style-rhea');

    fixture.destroy();
    expect(sheetsInDocument()).toEqual([]);
  });

  it('reloads the tab once for a stylesheet the server no longer holds, and names the style when it is still missing', async () => {
    const loads = held();
    sheets = loads.sheets;
    const fixture = await draw();
    loads.settle('rhea').fail();
    await vi.waitFor(() => expect(tab.reload).toHaveBeenCalledTimes(1));
    expect(fixture.componentInstance.style.failed()).toBeNull();

    // The tab after that reload: the same build, and the file is still missing.
    const again = await draw();
    loads.settle('rhea').fail();
    await vi.waitFor(() => {
      again.detectChanges();
      expect(again.componentInstance.style.failed()).toBe('rhea');
    });
    expect(tab.reload).toHaveBeenCalledTimes(1);
    expect(tab.failed()).toBe(true);
    expect(again.componentInstance.style.scope()).toBeNull();
    expect(sheetsInDocument()).toEqual([]);
  });
});
