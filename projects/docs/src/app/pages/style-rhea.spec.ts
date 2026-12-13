import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { scaled } from '../../../../registry/testing/timeouts';
import { styleLayer } from './style-layer';
import { STYLE_RHEA, readStyleRhea } from './style-rhea';

const LOAD_TIMEOUT_MS = scaled(10_000);
const sheets = () => document.querySelectorAll('style[data-style="style-rhea"]');

@Component({
  selector: '[specRheaFrame]',
  host: { '[class]': 'scope', '[style.visibility]': 'loading() ? "hidden" : null' },
  template: `<ng-content />`,
})
class RheaFrame {
  protected readonly scope = STYLE_RHEA;
  protected readonly loading = styleLayer(STYLE_RHEA, readStyleRhea);
}

@Component({
  imports: [RheaFrame],
  template: `
    @if (first()) {
      <div specRheaFrame data-testid="first"></div>
    }
    @if (second()) {
      <div specRheaFrame data-testid="second"></div>
    }
  `,
})
class TwoFrames {
  readonly first = signal(true);
  readonly second = signal(true);
}

@Component({ template: `<div data-testid="frame" [class]="on() ? scope : null" [style.visibility]="loading() ? 'hidden' : null"></div>` })
class Chosen {
  readonly on = signal(false);
  protected readonly scope = STYLE_RHEA;
  protected readonly loading = styleLayer(STYLE_RHEA, readStyleRhea, () => this.on());
}

describe('the rhea style of the docs app', () => {
  it('puts one stylesheet after the app\'s own for every element that draws in it, hides them until it is in, and takes it out with the last', async () => {
    const fixture = TestBed.createComponent(TwoFrames);
    fixture.detectChanges();
    const first = fixture.nativeElement.querySelector('[data-testid="first"]') as HTMLElement;
    expect(first.classList.contains('style-rhea')).toBe(true);
    expect(first.style.visibility).toBe('hidden');

    await vi.waitFor(() => expect(sheets()).toHaveLength(1), { timeout: LOAD_TIMEOUT_MS });
    expect(sheets()[0]!.parentElement).toBe(document.body);
    // rhea's own style file, compiled into the base layer, so every utility of a component still beats it.
    expect(sheets()[0]!.textContent).toContain('@layer base{.style-rhea ');
    expect(sheets()[0]!.textContent).toContain('.style-rhea .cn-card{');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(first.style.visibility).toBe('');
    });

    fixture.componentInstance.first.set(false);
    fixture.detectChanges();
    expect(sheets()).toHaveLength(1);
    fixture.componentInstance.second.set(false);
    fixture.detectChanges();
    expect(sheets()).toHaveLength(0);
  }, LOAD_TIMEOUT_MS);

  it('loads nothing for a frame that stays in nova, and loads when the frame is given the style', async () => {
    const fixture = TestBed.createComponent(Chosen);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(sheets()).toHaveLength(0);
    expect((fixture.nativeElement.querySelector('[data-testid="frame"]') as HTMLElement).style.visibility).toBe('');

    fixture.componentInstance.on.set(true);
    fixture.detectChanges();
    await vi.waitFor(() => expect(sheets()).toHaveLength(1), { timeout: LOAD_TIMEOUT_MS });

    fixture.componentInstance.on.set(false);
    fixture.detectChanges();
    await vi.waitFor(() => expect(sheets()).toHaveLength(0), { timeout: LOAD_TIMEOUT_MS });
  }, LOAD_TIMEOUT_MS);
});
