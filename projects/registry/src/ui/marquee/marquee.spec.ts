import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { agentEntries } from '../../../testing/agent';
import { Marquee, MarqueeContent, type MarqueePausedChange } from './marquee';

const imports = [Marquee, MarqueeContent];
const agent = createAgent();
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="marquee-${name}"]`);
const toggle = () => screen.getByRole('button', { name: 'Pause animation' });
const paused = () => [toggle().getAttribute('aria-pressed'), slot('track')!.hasAttribute('data-paused')];
const level = async (speed: string) => {
  document.documentElement.style.setProperty('--motion-speed', speed);
  document.documentElement.dispatchEvent(new Event('t0-motion-change'));
};

@Component({
  imports,
  template: `
    <div t0Marquee aria-label="Customers" [(paused)]="paused" (beforePausedChange)="before($event)">
      <ng-template t0MarqueeContent>
        @for (name of names(); track name) {
          <a href="#">{{ name }}</a>
        }
      </ng-template>
    </div>
  `,
})
class Controlled {
  readonly names = signal(['Lumen', 'Quill']);
  readonly paused = signal(false);
  readonly seen: string[] = [];
  refuse = false;

  before(change: MarqueePausedChange) {
    this.seen.push(`${change.value} ${change.reason} ${change.source}`);
    if (this.refuse) change.cancel();
  }
}

describe('Marquee', () => {
  afterEach(() => document.documentElement.style.removeProperty('--motion-speed'));

  it('draws its content twice, and gives a screen reader and Tab one of them', async () => {
    const { fixture, getAllByRole } = await render(Controlled);
    expect([slot('content')!.textContent!.trim(), slot('copy')!.textContent!.trim()]).toEqual(['LumenQuill', 'LumenQuill']);
    expect(getAllByRole('link').map((link) => link.textContent)).toEqual(['Lumen', 'Quill']);

    fixture.componentInstance.names.set(['Nimbus']);
    await fixture.whenStable();
    expect([slot('content')!.textContent!.trim(), slot('copy')!.textContent!.trim()]).toEqual(['Nimbus', 'Nimbus']);
  });

  it('pauses itself with no binding, and starts paused with defaultPaused', async () => {
    const user = userEvent.setup();
    await render('<div t0Marquee defaultPaused aria-label="Customers"><ng-template t0MarqueeContent>Lumen</ng-template></div>', { imports });
    expect(paused()).toEqual(['true', true]);
    await user.click(toggle());
    expect(paused()).toEqual(['false', false]);
    await user.keyboard(' ');
    expect(paused()).toEqual(['true', true]);
  });

  it('follows a bound value, writes it back, and says why it changes', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Controlled);
    const app = fixture.componentInstance;
    app.paused.set(true);
    await fixture.whenStable();
    expect(paused()).toEqual(['true', true]);
    expect(app.seen).toEqual([]);

    await user.click(toggle());
    expect([app.paused(), ...paused()]).toEqual([false, 'false', false]);
    expect(app.seen).toEqual(['false press programmatic']);
  });

  it('keeps its state when a listener cancels the change', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Controlled);
    fixture.componentInstance.refuse = true;
    await user.click(toggle());
    expect([fixture.componentInstance.paused(), ...paused()]).toEqual([false, 'false', false]);
  });

  it('draws the copy in the first render and takes it away after it, when nothing may move', async () => {
    // The server does not know the motion settings, so its HTML has the copy. The first render in the
    // browser has to have it too, or hydration finds other nodes.
    const drawn: string[] = [];
    @Component({ selector: 'spec-item', template: 'Lumen' })
    class Item {
      constructor() {
        drawn.push('item');
      }
    }
    document.documentElement.style.setProperty('--motion-speed', '0');
    const { container } = await render('<div t0Marquee aria-label="Customers"><ng-template t0MarqueeContent><spec-item /></ng-template></div>', { imports: [...imports, Item] });
    expect(drawn).toHaveLength(2);
    expect(container.querySelectorAll('spec-item')).toHaveLength(1);
    expect(slot('copy')).toBeNull();
  });

  it('turns into a strip and back as the motion settings change, and keeps the paused state', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Controlled);
    await user.click(toggle());
    await level('0');
    await fixture.whenStable();
    expect(screen.queryByRole('button')).toBeNull();
    expect(slot('copy')).toBeNull();
    expect(screen.getByRole('group', { name: 'Customers' })).toHaveAttribute('tabindex', '0');

    await level('1');
    await fixture.whenStable();
    expect(slot('copy')).not.toBeNull();
    expect(screen.getByRole('group', { name: 'Customers' })).not.toHaveAttribute('tabindex');
    expect(paused()).toEqual(['true', true]);
  });

  it('takes its name from another element with aria-labelledby', async () => {
    await render('<h2 id="title">Our customers</h2><div t0Marquee aria-labelledby="title"><ng-template t0MarqueeContent>Lumen</ng-template></div>', { imports });
    expect(screen.getByRole('group', { name: 'Our customers' })).toBe(slot('viewport'));
    expect(document.querySelector('[t0Marquee]')).not.toHaveAttribute('aria-labelledby');
  });

  it('is for an agent one marquee that it can pause, and the button', async () => {
    const { fixture } = await render(Controlled);
    expect(agentEntries(agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['marquee', 'Customers'],
      ['toggle', 'Pause animation'],
    ]);
    const set = await agent.act({ steps: [{ ref: 'Customers', action: 'setPaused', args: [true] }] });
    expect(set.ok, set.error?.message).toBe(true);
    await fixture.whenStable();
    expect([fixture.componentInstance.paused(), ...paused()]).toEqual([true, 'true', true]);

    const pressed = await agent.act({ steps: [{ ref: 'Pause animation', action: 'toggle' }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    await fixture.whenStable();
    expect(paused()).toEqual(['false', false]);
    expect(fixture.componentInstance.seen).toEqual(['true imperative agent', 'false imperative agent']);
  });
});
