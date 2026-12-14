import { Component, ErrorHandler, afterNextRender, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { agentEntries } from '../../../testing/agent';
import {
  AnnouncementBar,
  AnnouncementBarClose,
  AnnouncementBarContent,
  AnnouncementBarItem,
  AnnouncementBarPause,
  type AnnouncementBarItemChange,
  type AnnouncementBarOpenChange,
  type AnnouncementBarPausedChange,
} from './announcement-bar';

const parts = [AnnouncementBar, AnnouncementBarContent, AnnouncementBarItem];
const imports = [...parts, AnnouncementBarClose, AnnouncementBarPause];
const agent = createAgent();
const root = () => document.querySelector<HTMLElement>('[t0AnnouncementBar]')!;
const content = () => document.querySelector<HTMLElement>('[t0AnnouncementBarContent]')!;
const shown = () => [...document.querySelectorAll('[t0AnnouncementBarItem]')].filter((item) => !item.hasAttribute('inert')).map((item) => item.textContent!.trim());
const pause = () => screen.queryByRole('button', { name: 'Pause announcements' });
const live = () => content().getAttribute('aria-live');

@Component({
  imports: [...parts, AnnouncementBarClose],
  template: `
    <button>Before</button>
    <div
      t0AnnouncementBar
      #bar="t0AnnouncementBar"
      [interval]="interval()"
      [(open)]="open"
      [(item)]="item"
      [(paused)]="paused"
      (beforeOpenChange)="before('open', $event)"
      (beforeItemChange)="before('item', $event)"
      (beforePausedChange)="before('paused', $event)"
    >
      <div t0AnnouncementBarContent>
        @for (name of names(); track name) {
          <div t0AnnouncementBarItem [value]="name">{{ name }} <a href="#">{{ name }} link</a></div>
        }
      </div>
      <button (click)="bar.previous()">Back</button>
      <button (click)="bar.next()">On</button>
      <button t0AnnouncementBarClose></button>
    </div>
    <button>After</button>
  `,
})
class Controlled {
  readonly names = signal(['one', 'two', 'three']);
  readonly interval = signal(1000);
  readonly open = signal(true);
  readonly item = signal<string | undefined>(undefined);
  readonly paused = signal(false);
  readonly seen: string[] = [];
  refuse = false;

  before(what: string, change: AnnouncementBarOpenChange | AnnouncementBarItemChange | AnnouncementBarPausedChange) {
    this.seen.push(`${what} ${change.value} ${change.reason}`);
    if (this.refuse) change.cancel();
  }
}

const simple = (count: number, inputs = '', rest = '') =>
  `<div t0AnnouncementBar ${inputs}><div t0AnnouncementBarContent>${Array.from({ length: count }, (_, at) => `<div t0AnnouncementBarItem>${at + 1}</div>`).join('')}</div>${rest}</div>`;

describe('AnnouncementBar', () => {
  // Not `setInterval`: jsdom draws its frames from one, and an interval made on the fake clock is never
  // made again, so no frame would run in the spec files that share the page with this one.
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'Date', 'performance'] }));
  afterEach(() => {
    document.documentElement.style.removeProperty('--motion-speed');
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const setup = async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const view = await render(Controlled);
    const pass = async (ms: number) => {
      await vi.advanceTimersByTimeAsync(ms);
      await view.fixture.whenStable();
    };
    return { user, pass, fixture: view.fixture, app: view.fixture.componentInstance };
  };

  it('says it when a message is not straight inside the content of its own template', async () => {
    @Component({ selector: 'inner-message', imports: [AnnouncementBarItem], template: '<div t0AnnouncementBarItem>Two</div>' })
    class InnerMessage {}
    const errors: string[] = [];
    const opened = async (item: string) => {
      TestBed.resetTestingModule();
      errors.length = 0;
      await render(`<div t0AnnouncementBar><div t0AnnouncementBarContent><div t0AnnouncementBarItem>One</div>${item}</div></div>`, {
        imports: [...parts, InnerMessage],
        configureTestBed: (bed) => bed.configureTestingModule({ rethrowApplicationErrors: false, providers: [{ provide: ErrorHandler, useValue: { handleError: (error: Error) => errors.push(error.message) } }] }),
      });
      return [...errors];
    };
    expect(await opened('<inner-message />')).toEqual([expect.stringContaining('must be a direct child of t0AnnouncementBarContent')]);
    expect(await opened('<p><span t0AnnouncementBarItem>Two</span></p>')).toEqual([expect.stringContaining('must be a direct child')]);
    expect(await opened('<inner-message t0AnnouncementBarItem />')).toHaveLength(1);
    expect(await opened('<div t0AnnouncementBarItem>Two</div>')).toEqual([]);
  });

  it('shows one message after the other and begins again after the last', async () => {
    const { pass, app, fixture } = await setup();
    expect([shown(), within(fixture.nativeElement).getAllByRole('link').length]).toEqual([['one one link'], 1]);
    const order: (string | undefined)[] = [];
    for (let at = 0; at < 4; at++) {
      await pass(1000);
      order.push(app.item());
    }
    expect(order).toEqual(['two', 'three', 'one', 'two']);
    expect(shown()).toEqual(['two two link']);
    expect(app.seen[0]).toBe('item two timeout');
  });

  it.each([
    ['one message', simple(1), ['1']],
    ['an interval of 0', simple(2, '[interval]="0"'), ['1']],
  ])('stands still with %s, and has nothing to pause', async (_name, template, expected) => {
    const { fixture } = await render(template, { imports });
    await vi.advanceTimersByTimeAsync(20_000);
    await fixture.whenStable();
    expect([pause(), live(), shown()]).toEqual([null, 'polite', expected]);
  });

  it('goes on after an app cancels a change', async () => {
    const { pass, app, fixture } = await setup();
    app.refuse = true;
    await pass(2000);
    expect([app.seen, shown()]).toEqual([['item two timeout', 'item two timeout'], ['one one link']]);
    app.refuse = false;
    await pass(1000);
    expect(shown()).toEqual(['two two link']);

    // The app shows the message that the timer asked for and did not get, so it is read out.
    app.refuse = true;
    await pass(1000);
    app.item.set('three');
    await fixture.whenStable();
    expect([shown(), live()]).toEqual([['three three link'], 'polite']);
  });

  it('stops for its button and gives the message its whole time after it', async () => {
    const { user, pass, app } = await setup();
    await pass(600);
    await user.click(pause()!);
    expect([app.paused(), pause()!.getAttribute('aria-pressed'), live()]).toEqual([true, 'true', 'polite']);
    await pass(5000);
    expect(shown()).toEqual(['one one link']);

    // The pointer and focus are still on the button, and that does not hold the messages.
    await user.click(pause()!);
    await pass(900);
    expect(shown()).toEqual(['one one link']);
    await pass(200);
    expect(shown()).toEqual(['two two link']);
  });

  it('waits for a pointer on a message, for focus in it and for a hidden tab', async () => {
    const { user, pass } = await setup();
    const link = () => screen.getByRole('link');
    await user.hover(link());
    await pass(3000);
    expect(shown()).toEqual(['one one link']);
    await user.hover(screen.getByRole('button', { name: 'After' }));
    link().focus();
    await pass(3000);
    expect(shown()).toEqual(['one one link']);
    screen.getByRole('button', { name: 'After' }).focus();
    const tab = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await pass(3000);
    expect(shown()).toEqual(['one one link']);
    tab.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    await pass(1000);
    expect(shown()).toEqual(['two two link']);
  });

  it('is silent for a message that comes on its own, and reads the one a person asks for', async () => {
    const { user, pass, app, fixture } = await setup();
    expect(live()).toBe('off');
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect([app.item(), live()]).toEqual(['three', 'polite']);
    await user.click(screen.getByRole('button', { name: 'On' }));
    expect([app.item(), live()]).toEqual(['one', 'polite']);
    expect(app.seen).toEqual(['item three imperative', 'item one imperative']);
    await pass(1000);
    expect([app.item(), live()]).toEqual(['two', 'off']);
    app.item.set('three');
    await fixture.whenStable();
    expect([shown(), live()]).toEqual([['three three link'], 'polite']);
  });

  it('shows the first message when the one on show goes away', async () => {
    const { app, fixture } = await setup();
    app.item.set('two');
    await fixture.whenStable();
    app.names.set(['one', 'three']);
    await fixture.whenStable();
    expect(shown()).toEqual(['one one link']);
  });

  it('keeps focus in the bar when its message goes out', async () => {
    const { app, fixture } = await setup();
    screen.getByRole('link').focus();
    app.item.set('two');
    await fixture.whenStable();
    expect(document.activeElement).toBe(content());
    screen.getByRole('button', { name: 'After' }).focus();
    expect(content()).not.toHaveAttribute('tabindex');
  });

  it('closes, and then nothing in it can be reached', async () => {
    const { user, pass, app } = await setup();
    expect(screen.getByRole('region', { name: 'Announcement bar' })).toBe(root());
    await user.click(screen.getByRole('button', { name: 'Close announcements' }));
    expect([app.open(), app.seen.at(-1), root().hasAttribute('data-open')]).toEqual([false, 'open false close-press', false]);
    expect(screen.queryByRole('region')).toBeNull();
    expect(root()).not.toHaveAttribute('aria-label');
    expect(root().firstElementChild).toHaveAttribute('inert');
    await pass(5000);
    expect(app.item()).toBeUndefined();
  });

  it('stays open when the app cancels the close', async () => {
    const { user, app } = await setup();
    app.refuse = true;
    await user.click(screen.getByRole('button', { name: 'Close announcements' }));
    expect([app.open(), root().hasAttribute('data-open')]).toEqual([true, true]);
  });

  it('moves focus to the control after it when the keyboard closes it, and before it when there is none after', async () => {
    const { user } = await setup();
    screen.getByRole('button', { name: 'Close announcements' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('moves focus back when it is the last on the page', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await render(`<button>Before</button>${simple(1, '', '<button t0AnnouncementBarClose></button>')}`, { imports });
    screen.getByRole('button', { name: 'Close announcements' }).focus();
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
  });

  it('shows every message and no pause button when nothing may move, and takes turns again after it', async () => {
    const { pass, fixture } = await setup();
    const level = async (speed: string) => {
      document.documentElement.style.setProperty('--motion-speed', speed);
      document.documentElement.dispatchEvent(new Event('t0-motion-change'));
      await fixture.whenStable();
    };
    await level('0');
    expect([shown().length, pause(), live(), content().classList.contains('motion-swap')]).toEqual([3, null, 'polite', false]);
    await pass(5000);
    expect(root()).toHaveAttribute('data-stacked');
    await level('1');
    expect([shown(), live()]).toEqual([['one one link'], 'off']);
    await pass(1000);
    expect(shown()).toEqual(['two two link']);
  });

  it('draws in the first render what the server drew, also when nothing may move', async () => {
    let first: unknown;
    @Component({
      imports: parts,
      template: `<div t0AnnouncementBar><div t0AnnouncementBarContent><p t0AnnouncementBarItem>1</p><p t0AnnouncementBarItem>2</p></div></div>`,
    })
    class Page {
      constructor() {
        afterNextRender(() => (first = [shown(), pause() !== null]));
      }
    }
    document.documentElement.style.setProperty('--motion-speed', '0');
    await render(Page);
    expect(first).toEqual([['1'], true]);
    expect([shown(), pause()]).toEqual([['1', '2'], null]);
  });

  it('takes a pause button of its own in place of the one it draws', async () => {
    const { getAllByRole } = await render(simple(2, '', '<button t0AnnouncementBarPause aria-label="Hold the news"></button>'), { imports });
    expect(getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual(['Hold the news']);
  });

  it('is for an agent one bar it can turn, pause and close', async () => {
    const { fixture, app } = await setup();
    expect(agentEntries(agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['announcement-bar', 'Announcement bar'],
      ['toggle', 'Pause announcements'],
      ['button', 'Close announcements'],
    ]);
    for (const [action, args] of [['next', []], ['previous', []], ['setPaused', [true]], ['close', []]] as const) {
      const result = await agent.act({ steps: [{ ref: 'Announcement bar', action, args: [...args] }] });
      expect(result.ok, result.error?.message).toBe(true);
      await fixture.whenStable();
    }
    expect([app.item(), app.paused(), app.open()]).toEqual(['one', true, false]);
    // What is in the closed bar is inert, so an agent can do nothing with it.
    expect(agentEntries(agent).flatMap((entry) => entry.actions)).toEqual([]);
  });
});
