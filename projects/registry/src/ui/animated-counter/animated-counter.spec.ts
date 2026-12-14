import { LOCALE_ID, PLATFORM_ID } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import de from '@angular/common/locales/de';
import { render } from '@testing-library/angular';
import { waitFor } from '@testing-library/dom';
import { AnimatedCounter } from './animated-counter';

interface Props {
  value: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  start?: boolean;
}
const template = `<p t0AnimatedCounter [value]="value" [format]="format" [locale]="locale" [start]="start"></p>`;
const host = () => document.querySelector<HTMLElement>('[t0AnimatedCounter]')!;
const read = () => host().querySelector('.sr-only')!.textContent;
const pieces = () => [...host().querySelectorAll<HTMLElement>('.motion-fade:not([inert])')];
const wheel = (piece: Element) => piece.querySelector<HTMLElement>('.motion-roll');

/** The digit a wheel stands at, read from the rows it has written. */
const stands = (roll: HTMLElement) => {
  const rows = roll.firstElementChild as HTMLElement;
  return rows.textContent!.split('\n')[Number(roll.style.getPropertyValue('--motion-roll-index')) - parseFloat(rows.style.top || '0') / 10];
};
const drawn = () => pieces().map((piece) => (wheel(piece) ? stands(wheel(piece)!) : piece.textContent)).join('');
const index = () => pieces().flatMap((piece) => (wheel(piece) ? [wheel(piece)!.style.getPropertyValue('--motion-roll-index')] : []));

async function draw(props: Props, providers: unknown[] = []) {
  const properties = { format: {}, locale: undefined, start: true, ...props };
  const view = await render(template, { imports: [AnimatedCounter], componentProperties: properties, providers: providers as never[] });
  return {
    ...view,
    change: async (next: Partial<Props>) => {
      await view.rerender({ componentProperties: { ...Object.assign(properties, next) } });
      await view.fixture.whenStable();
    },
  };
}

describe('AnimatedCounter', () => {
  it('draws the number and gives a screen reader one text of it', async () => {
    await draw({ value: 1234.5 });
    expect([read(), drawn()]).toEqual(['1,234.5', '1,234.5']);
    expect(host().querySelectorAll(':scope > :not([aria-hidden="true"])')).toHaveLength(1);
  });

  it('rolls up when the number grows and down when it shrinks, by less than one turn', async () => {
    const { change } = await draw({ value: 19 });
    await change({ value: 20 });
    expect([index(), drawn(), read()]).toEqual([['2', '10'], '20', '20']);
    await change({ value: 18 });
    expect([index(), drawn()]).toEqual([['1', '8'], '18']);
  });

  it('rolls a negative number by its size, so -5 to -3 rolls down', async () => {
    const { change } = await draw({ value: -5 });
    await change({ value: -3 });
    expect([index(), drawn()]).toEqual([['3'], '-3']);
  });

  it('keeps the element of each place from 999 to 1,000', async () => {
    const { change } = await draw({ value: 999 });
    const before = pieces();
    await change({ value: 1000 });
    expect(drawn()).toBe('1,000');
    expect(pieces().slice(-3)).toEqual(before);
  });

  it('removes a digit and a separator that the number no longer has', async () => {
    const { change } = await draw({ value: 1000 });
    await change({ value: 999 });
    expect(drawn()).toBe('999');
    await waitFor(() => expect(host().querySelectorAll('.motion-fade')).toHaveLength(3));
  });

  it('draws a digit that comes back while it still leaves', async () => {
    const { change } = await draw({ value: 19 });
    await change({ value: 25 });
    await change({ value: 5 });
    await change({ value: 35 });
    expect(drawn()).toBe('35');
  });

  it('keeps the rows on the way of a roll written, and starts over after many turns', async () => {
    const { change, fixture } = await draw({ value: 0, format: { useGrouping: false } });
    for (let value = 0; value < 1200; value += 9) await change({ value });
    fixture.detectChanges();
    expect(drawn()).toBe(`${1197}`);
    expect(Math.max(...index().map(Number))).toBeLessThan(1010);
  });

  it('rolls from 0 each time start turns on, in order, and not on the first render', async () => {
    const { change } = await draw({ value: 407 });
    const rolling = () => pieces().map((piece) => wheel(piece)!).map((roll) => [roll.classList.contains('starting:translate-y-0'), roll.style.getPropertyValue('--motion-index')]);
    const first = wheel(pieces()[0]!);
    expect(rolling()).toEqual([[false, ''], [false, ''], [false, '']]);
    await change({ start: false });
    expect([drawn(), wheel(pieces()[0]!)]).toEqual(['407', first]);
    await change({ start: true });
    expect(rolling()).toEqual([[true, '0'], [true, '1'], [true, '2']]);
    // Only a new element starts at 0.
    expect(wheel(pieces()[0]!)).not.toBe(first);
    expect([drawn(), index()]).toEqual(['407', ['4', '0', '7']]);
    await change({ value: 408 });
    expect(rolling()).toEqual([[false, ''], [false, ''], [false, '']]);
  });

  it('rolls to a new value while start is off', async () => {
    const { change } = await draw({ value: 19, start: false });
    await change({ value: 20 });
    expect([drawn(), index()]).toEqual(['20', ['2', '10']]);
  });

  it('formats a currency, a percent, a sign and a compact number', async () => {
    const { change } = await draw({ value: 1234.5, format: { style: 'currency', currency: 'USD' } });
    expect(drawn()).toBe('$1,234.50');
    await change({ value: 0.125, format: { style: 'percent', minimumFractionDigits: 1, signDisplay: 'exceptZero' } });
    expect([drawn(), read()]).toEqual(['+12.5%', '+12.5%']);
    await change({ value: 48_250_000, format: { notation: 'compact' } });
    expect(drawn()).toBe('48M');
    await change({ value: NaN });
    expect([drawn(), read()]).toEqual(['NaN', 'NaN']);
  });

  it('takes the language of the app, and its own locale before it', async () => {
    registerLocaleData(de);
    const { change } = await draw({ value: 1234.5 }, [{ provide: LOCALE_ID, useValue: 'de' }]);
    expect(drawn()).toBe('1.234,5');
    await change({ locale: 'en-US' });
    expect(drawn()).toBe('1,234.5');
  });

  it('rolls the digits of the language, and writes the rows of a digit again in another one', async () => {
    const { change } = await draw({ value: 12, locale: 'hi-IN-u-nu-deva' });
    expect(drawn()).toBe('१२');
    await change({ value: 13 });
    expect(drawn()).toBe('१३');
    await change({ locale: 'en-US' });
    expect(drawn()).toBe('13');
  });

  it('puts what a right-to-left language writes after the number at its left', async () => {
    await draw({ value: 12, locale: 'ar-EG', format: { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 } });
    const [currency, ...digits] = pieces();
    expect(currency!.firstElementChild).toHaveAttribute('dir', 'rtl');
    expect(currency!.textContent).toContain('ج.م.');
    expect(digits.map((piece) => stands(wheel(piece)!))).toEqual(['١', '٢']);
  });

  it('takes the classes of the app', async () => {
    await render(`<p t0AnimatedCounter [value]="1" class="block text-4xl"></p>`, { imports: [AnimatedCounter] });
    expect(host()).toHaveClass('relative', 'tabular-nums', 'block', 'text-4xl');
    expect(host()).not.toHaveClass('inline-block');
  });

  it('draws the final digits on the server, also when start is off', async () => {
    await draw({ value: 1200, start: false }, [{ provide: PLATFORM_ID, useValue: 'server' }]);
    expect([read(), drawn()]).toEqual(['1,200', '1,200']);
    expect(host().querySelector('.starting\\:translate-y-0, [data-starting-style]')).toBeNull();
  });
});
