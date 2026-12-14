import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { Countdown, CountdownSegment, type CountdownUnit } from './countdown';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 4, 4, 12);

const imports = [Countdown, CountdownSegment];
const segments = (units: readonly CountdownUnit[]) => units.map((unit) => `<span t0CountdownSegment unit="${unit}"></span>`).join('');
const ALL = segments(['days', 'hours', 'minutes', 'seconds']);
/** What each segment shows: its number as a screen reader has it, or the dashes, and then its label. */
const shown = (container: Element) =>
  [...container.querySelectorAll('[data-slot="countdown-segment"]')].map((segment) => {
    const value = segment.querySelector('[data-slot="countdown-value"]')!;
    const number = value.querySelector('[data-slot="animated-counter"] > .sr-only') ?? value.querySelector('.absolute')!;
    const label = segment.querySelector('[data-slot="countdown-label"]')!;
    return `${number.textContent!.trim()} ${(label.querySelector('.sr-only') ?? label).textContent!.trim()}`;
  });
const announced = () => [...document.querySelectorAll('body > [data-ui-sdk-announcer]')].map((region) => region.textContent).join('');
const pass = async (view: { fixture: { whenStable(): Promise<unknown> } }, ms: number) => {
  await vi.advanceTimersByTimeAsync(ms);
  await view.fixture.whenStable();
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: NOW });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Countdown', () => {
  it('counts the days, hours, minutes and seconds down to the date', async () => {
    const to = NOW + 2 * DAY + 3 * HOUR + 4 * MINUTE + 2 * SECOND;
    const view = await render(`<div t0Countdown [to]="to" aria-label="Launch">${ALL}</div>`, { imports, componentProperties: { to } });
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['2 days', '03 hours', '04 minutes', '02 seconds']);
    expect(view.getByRole('timer', { name: 'Launch' })).toHaveAttribute('data-slot', 'countdown');
    await pass(view, SECOND);
    expect(shown(view.container)).toEqual(['2 days', '03 hours', '04 minutes', '01 second']);
    await pass(view, 2 * SECOND);
    expect(shown(view.container)).toEqual(['2 days', '03 hours', '03 minutes', '59 seconds']);
  });

  it('takes the date as a Date and as a string too', async () => {
    const at = new Date(NOW + 90 * SECOND);
    const times = [at, at.toISOString(), at.getTime()];
    const view = await render(`@for (to of times; track $index) { <div t0Countdown [to]="to">${segments(['minutes', 'seconds'])}</div> }`, {
      imports,
      componentProperties: { times },
    });
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(times.flatMap(() => ['1 minute', '30 seconds']));
  });

  it('puts the time of a unit that has no segment into the next smaller one', async () => {
    const componentProperties = { to: NOW + 2 * DAY + 5 * HOUR + 7 * MINUTE };
    const template = `
      <div t0Countdown [to]="to">${segments(['hours', 'minutes'])}</div>
      <div t0Countdown [to]="to">${segments(['days', 'minutes'])}</div>
      <div t0Countdown [to]="to">${segments(['minutes'])}</div>`;
    const view = await render(template, { imports, componentProperties });
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['53 hours', '07 minutes', '2 days', '307 minutes', '3187 minutes']);
  });

  it('follows segments that come and go', async () => {
    const view = await render(
      `<div t0Countdown [to]="to">@for (unit of units; track unit) { <span t0CountdownSegment [unit]="unit"></span> }</div>`,
      { imports, componentProperties: { to: NOW + 25 * HOUR, units: ['days', 'hours'] } },
    );
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['1 day', '01 hour']);
    await view.rerender({ componentProperties: { units: ['hours'] }, partialUpdate: true });
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['25 hours']);
  });

  it('draws the time of `now` on a server, and dashes without it, and starts no timer there', async () => {
    vi.stubGlobal('ngServerMode', true);
    const to = NOW + 10 * MINUTE;
    const template = `<div t0Countdown [to]="to" [now]="now">${segments(['minutes', 'seconds'])}</div><div t0Countdown [to]="to">${segments(['minutes'])}</div>`;
    const view = await render(template, { imports, componentProperties: { to, now: NOW + MINUTE } });
    await pass(view, 5 * SECOND);
    expect(shown(view.container)).toEqual(['9 minutes', '00 seconds', '-- minutes']);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('goes from `now` to the clock of the browser once it runs', async () => {
    const view = await render(`<div t0Countdown [to]="to" [now]="now">${segments(['seconds'])}</div>`, {
      imports,
      componentProperties: { to: NOW + 30 * SECOND, now: NOW - 10 * SECOND },
    });
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['30 seconds']);
  });

  it('shows dashes for a date that is none, and runs no timer', async () => {
    const view = await render(`<div t0Countdown to="soon">${segments(['days'])}</div>`, { imports });
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['-- days']);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('completes once, at the moment itself, and then stands at 0', async () => {
    const done = vi.fn();
    const template = `<div t0Countdown #countdown="t0Countdown" [to]="to" (complete)="done()">${segments(['seconds'])}</div><output>{{ countdown.remaining() }}</output>`;
    const view = await render(template, { imports, componentProperties: { to: NOW + 1500, done } });
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['2 seconds']);
    await pass(view, 1499);
    expect(shown(view.container)).toEqual(['1 second']);
    expect(done).not.toHaveBeenCalled();
    const timer = view.container.querySelector('[role="timer"]')!;
    expect(timer).not.toHaveAttribute('data-complete');
    await pass(view, 1);
    expect(shown(view.container)).toEqual(['0 seconds']);
    expect(timer).toHaveAttribute('data-complete', '');
    expect(view.container.querySelector('output')!.textContent).toBe('0');
    await pass(view, 10 * SECOND);
    expect(done).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not complete for a date that has passed, and starts again with a new one', async () => {
    const done = vi.fn();
    const view = await render(`<div t0Countdown [to]="to" (complete)="done()">${segments(['seconds'])}</div>`, {
      imports,
      componentProperties: { to: NOW - DAY, done },
    });
    await pass(view, 2 * SECOND);
    expect(shown(view.container)).toEqual(['0 seconds']);
    expect(done).not.toHaveBeenCalled();
    await view.rerender({ componentProperties: { to: Date.now() + 3 * SECOND }, partialUpdate: true });
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['3 seconds']);
    await pass(view, 3 * SECOND);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('is right at once after the tab slept, and completes when the moment passed meanwhile', async () => {
    const done = vi.fn();
    const view = await render(`<div t0Countdown [to]="to" (complete)="done()">${ALL}</div>`, { imports, componentProperties: { to: NOW + 2 * HOUR, done } });
    await view.fixture.whenStable();
    vi.setSystemTime(NOW + HOUR);
    await pass(view, SECOND);
    expect(shown(view.container)).toEqual(['0 days', '00 hours', '59 minutes', '59 seconds']);
    vi.setSystemTime(NOW + 3 * HOUR);
    await pass(view, SECOND);
    expect(shown(view.container)).toEqual(['0 days', '00 hours', '00 minutes', '00 seconds']);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('stops its timer when it goes', async () => {
    const view = await render(`<div t0Countdown [to]="to">${ALL}</div>`, { imports, componentProperties: { to: NOW + DAY } });
    await view.fixture.whenStable();
    expect(vi.getTimerCount()).toBe(1);
    view.fixture.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('says nothing unless asked, and then the time that is left as each minute ends', async () => {
    @Component({
      imports,
      template: `<div t0Countdown [to]="to" [announce]="announce()" aria-label="Launch"><span t0CountdownSegment unit="hours"></span></div>`,
    })
    class Host {
      readonly to = NOW + HOUR + 2 * MINUTE + SECOND;
      readonly announce = signal(false);
    }
    const view = await render(Host);
    await view.fixture.whenStable();
    expect(view.container.querySelector('[role="timer"]')).not.toHaveAttribute('aria-live');
    await pass(view, 5 * SECOND);
    expect(announced()).toBe('');

    view.fixture.componentInstance.announce.set(true);
    await view.fixture.whenStable();
    await pass(view, 50 * SECOND);
    expect(announced()).toBe('');
    await pass(view, 7 * SECOND);
    expect(announced()).toContain('Launch: 1 hour, 1 minute');
    expect(announced()).not.toContain('Launch: 1 hour, 1 minuteLaunch');
  });

  it('announces the end as 0 minutes', async () => {
    const view = await render(`<div t0Countdown announce [to]="to" locale="de-DE" aria-label="Start">${segments(['seconds'])}</div>`, {
      imports,
      componentProperties: { to: NOW + 2 * SECOND },
    });
    await view.fixture.whenStable();
    await pass(view, 2500);
    expect(announced()).toContain('Start: 0 Minuten');
  });

  it('writes the units in the language of `locale`, or as the app does', async () => {
    const view = await render(
      `<div t0Countdown [to]="to" locale="de-DE"><span t0CountdownSegment unit="days"></span><span t0CountdownSegment unit="hours">Std.</span></div>`,
      { imports, componentProperties: { to: NOW + DAY + 2 * HOUR } },
    );
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['1 Tag', '02 Std.']);
  });

  it('draws a short unit on one line and gives a screen reader the long one', async () => {
    const view = await render(`<span t0Countdown variant="inline" [to]="to">${segments(['days', 'hours'])}</span>`, {
      imports,
      componentProperties: { to: NOW + DAY + 2 * HOUR },
    });
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['1 day', '02 hours']);
    const short = [...view.container.querySelectorAll('[data-slot="countdown-label"] > [aria-hidden="true"]')];
    expect(short.map((label) => label.textContent)).toEqual(['d', 'h']);
  });

  it('takes a number of digits', async () => {
    const view = await render(`<div t0Countdown [to]="to"><span t0CountdownSegment unit="hours" [digits]="3"></span><span t0CountdownSegment unit="minutes" digits="1"></span></div>`, {
      imports,
      componentProperties: { to: NOW + 2 * HOUR + 5 * MINUTE },
    });
    await view.fixture.whenStable();
    expect(shown(view.container)).toEqual(['002 hours', '5 minutes']);
  });
});
