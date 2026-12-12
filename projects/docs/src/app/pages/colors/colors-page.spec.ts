import '../../../testing/jsdom';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterOutlet, provideRouter } from '@angular/router';
import { Toaster, toast } from '@/components/ui/toast/toast';
import { routes } from '../../app.routes';
import { scaled } from '../../../../../registry/testing/timeouts';

// A copied color toasts in the toaster the shell mounts, so the page renders beside one.
@Component({ imports: [RouterOutlet, Toaster], template: '<router-outlet /><div t0Toaster></div>' })
class Shell {}

async function open() {
  TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  const fixture = TestBed.createComponent(Shell);
  await TestBed.inject(Router).navigateByUrl('/colors');
  await fixture.whenStable();
  const page: HTMLElement = fixture.nativeElement;
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const swatch = (palette: string, scale: number) =>
    page.querySelector<HTMLButtonElement>(`#${palette} button[aria-label="Copy ${palette}-${scale}"]`)!;
  const trigger = (palette: string) => page.querySelector<HTMLButtonElement>(`#${palette} [role=combobox]`)!;
  return { page, settle, swatch, trigger };
}

const writes: string[] = [];

afterEach(() => toast.dismiss());

beforeEach(() => {
  writes.length = 0;
  localStorage.clear();
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: async (text: string) => void writes.push(text) },
  });
});

describe('/colors', () => {
  it("draws upstream's 26 palettes of 11 swatches under #colors, the target of Browse Colors", async () => {
    const { page } = await open();
    const palettes = [...page.querySelectorAll<HTMLElement>('section#colors h2')].map((h) => h.textContent!.trim());

    expect(palettes).toEqual([
      'neutral', 'stone', 'zinc', 'slate', 'gray', 'mauve', 'olive', 'mist', 'taupe', 'red', 'orange', 'amber', 'yellow',
      'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose',
    ]);
    for (const name of palettes) {
      expect(page.querySelectorAll(`#${name} button[aria-label^="Copy "]`)).toHaveLength(11);
    }
  }, scaled(60_000));

  it.each([
    ['className', 'red-500'],
    ['hex', '#ef4444'],
    ['rgb', '239 68 68'],
    ['hsl', '0 84.2% 60.2%'],
    ['oklch', 'oklch(0.64 0.21 25)'],
    ['var', '--color-red-500'],
  ])('copies red-500 as %s, toasts it and marks it copied last', async (format, text) => {
    localStorage.setItem('colors', JSON.stringify({ format, lastCopied: '' }));
    const { page, settle, swatch, trigger } = await open();
    expect(trigger('red').textContent).toContain(`Format: ${format}`);

    swatch('red', 500).click();
    await settle();

    expect(writes).toEqual([text]);
    expect(page.textContent).toContain(`Copied ${text} to clipboard.`);
    expect(swatch('red', 500).dataset['lastCopied']).toBe('true');
    expect(swatch('red', 400).dataset['lastCopied']).toBe('false');
    expect(JSON.parse(localStorage.getItem('colors')!)).toEqual({ format, lastCopied: text });
  }, scaled(60_000));

  it("lists upstream's formats in its order and switches every palette to the one picked", async () => {
    const { page, settle, swatch, trigger } = await open();
    expect(trigger('blue').textContent).toContain('Format: hsl');

    trigger('blue').click();
    await settle();
    const options = [...document.querySelectorAll<HTMLElement>('[role=option]')];
    const shown = (option: HTMLElement) => [...option.querySelectorAll('.font-medium, .font-mono')].map((s) => s.textContent!.trim()).join(' ');
    expect(options.map(shown)).toEqual([
      'className bg-blue-100',
      'hex #eff6ff',
      'rgb 239 246 255',
      'hsl 213.8 100% 96.9%',
      'oklch oklch(0.97 0.01 255)',
      'var --color-blue-50',
    ]);

    options[1].click();
    await settle();
    expect(trigger('neutral').textContent).toContain('Format: hex');
    swatch('neutral', 950).click();
    await settle();
    expect(writes).toEqual(['#0a0a0a']);
    expect(page.textContent).toContain('Copied #0a0a0a to clipboard.');
  }, scaled(60_000));
});
