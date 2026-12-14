import { PLATFORM_ID } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createTimelineController } from '@ui-sdk/angular/timeline';
import { InView } from '@/lib/in-view';
import { Button } from '../button/button';
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from './timeline';

const imports = [InView, Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle];
const agent = createAgent();
const order = (attributes = '', item = '') => `
  <div t0Timeline aria-label="Order" ${attributes}>
    @for (title of titles; track title) {
      <div t0TimelineItem [value]="title" ${item}>
        <div t0TimelineMarker></div>
        <div t0TimelineConnector></div>
        <div t0TimelineTitle>{{ title }}</div>
        <time t0TimelineTime datetime="2026-11-03">Nov 3</time>
        <div t0TimelineDescription>About {{ title }}.</div>
      </div>
    }
  </div>`;
const componentProperties = { titles: ['Placed', 'Packed', 'Shipped'] };
const event = (name: string) => screen.getByRole('listitem', { name });

describe('Timeline', () => {
  it('names each event by its title, and describes it by its time and description', async () => {
    await render(order(), { imports, componentProperties });
    expect(screen.getByRole('list', { name: 'Order' })).toHaveAttribute('data-slot', 'timeline');
    expect(event('Packed')).toHaveAccessibleDescription('Nov 3 About Packed.');
    expect(event('Packed').querySelector('time')).toHaveAttribute('datetime', '2026-11-03');
  });

  it('moves along a row with the keys of its direction, and stops at the ends with loop off', async () => {
    const user = userEvent.setup();
    await render(order('orientation="horizontal" [loop]="false"'), { imports, componentProperties });
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(event('Placed')).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(event('Shipped')).toHaveFocus();
  });

  it('is driven by a controller', async () => {
    const controller = createTimelineController();
    await render(order('[controller]="controller"'), { imports, componentProperties: { ...componentProperties, controller } });
    controller.focus('Packed');
    expect(event('Packed')).toHaveFocus();
  });

  it('marks the first and the last event, also after one is added', async () => {
    const { rerender, fixture } = await render(order(), { imports, componentProperties });
    const ends = () => ['Placed', 'Packed', 'Shipped', 'Delivered'].flatMap((name) => {
      const found = screen.queryByRole('listitem', { name });
      return found ? [`${found.hasAttribute('data-first')} ${found.hasAttribute('data-last')}`] : [];
    });
    expect(ends()).toEqual(['true false', 'false false', 'false true']);
    await rerender({ componentProperties: { titles: ['Placed', 'Packed', 'Shipped', 'Delivered'] } });
    await fixture.whenStable();
    expect(ends()).toEqual(['true false', 'false false', 'false false', 'false true']);
  });

  it('gives every event its place, for the stagger of a reveal', async () => {
    await render(order('', 't0InView class="motion-reveal [--motion-index:var(--timeline-index)]"'), { imports, componentProperties });
    expect(['Placed', 'Packed', 'Shipped'].map((name) => event(name).style.getPropertyValue('--timeline-index'))).toEqual(['0', '1', '2']);
    expect(event('Packed')).toHaveClass('motion-reveal', 'relative');
  });

  it('gives the markers of the icon variant their surface', async () => {
    const { container } = await render(order('variant="icon"'), { imports, componentProperties });
    expect(container.querySelector('[data-slot="timeline-marker"]')).toHaveClass('border-input');
    expect(container.querySelector('[data-slot="timeline-marker"]')).not.toHaveClass('border-transparent');
  });

  it('draws the list on the server, with nothing hidden and one tab stop', async () => {
    const { getAllByRole } = await render(order('', 't0InView'), { imports, componentProperties, providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const items = getAllByRole('listitem');
    expect(items.map((item) => item.getAttribute('data-reveal'))).toEqual([null, null, null]);
    expect(items.filter((item) => item.getAttribute('tabindex') === '0')).toHaveLength(1);
  });

  it('shows an agent the list by name, with nothing to press but the buttons of its events', async () => {
    const opened = vi.fn();
    await render(order().replace('<div t0TimelineDescription>', '<button t0Button (action)="opened(title)">Open {{ title }}</button><div t0TimelineDescription>'), {
      imports: [...imports, Button],
      componentProperties: { ...componentProperties, opened },
    });
    const found = agent.snapshot().filter((entry) => !entry.offPage && entry.component === 'timeline');
    expect(found.map((entry) => [entry.label, entry.actions])).toEqual([['Order', []]]);
    const result = await agent.act({ steps: [{ ref: 'Open Packed', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(opened.mock.calls).toEqual([['Packed']]);
  });
});
