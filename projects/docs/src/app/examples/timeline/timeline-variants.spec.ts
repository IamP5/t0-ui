// The demos of the timeline page, as a reader sees them: the events and their names, the status after
// each step, the articles a feed adds and where focus is, and each demo clean through ui-sdk's
// bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { scaled } from '../../../../../registry/testing/timeouts';
import { TimelineDemo } from '../timeline-demo';
import { TimelineDetailsDemo } from './details-demo';
import { TimelineFeedDemo } from './feed-demo';
import { TimelineHorizontalDemo } from './horizontal-demo';
import { TimelineRevealDemo } from './reveal-demo';
import { TimelineStatusDemo } from './status-demo';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, events: number])[] = [
  ['timeline', TimelineDemo, 4],
  ['timeline-status', TimelineStatusDemo, 4],
  ['timeline-horizontal', TimelineHorizontalDemo, 4],
  ['timeline-details', TimelineDetailsDemo, 2],
  ['timeline-reveal', TimelineRevealDemo, 4],
  ['timeline-feed', TimelineFeedDemo, 2],
];
const button = (name: string) => screen.getByRole('button', { name });

describe('timeline demos', () => {
  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s names its list and every event, dates each one, and is agent-ready', async (key, demo, events) => {
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const root: HTMLElement = fixture.nativeElement;
      expect(root.querySelector('[data-slot="timeline"]')!.getAttribute('aria-label')).toBeTruthy();
      const items = [...root.querySelectorAll('[data-slot="timeline-item"]')];
      expect(items).toHaveLength(events);
      const titles = items.map((item) => root.ownerDocument.getElementById(item.getAttribute('aria-labelledby') ?? '')?.textContent?.trim());
      expect(new Set(titles).size).toBe(events);
      expect(titles.every(Boolean)).toBe(true);
      expect(items.every((item) => item.querySelector('time[datetime]'))).toBe(true);
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('moves the order one step on, and starts over', async () => {
    const { container, getAllByRole } = await render(TimelineStatusDemo);
    const texts = () => getAllByRole('listitem').map((item) => item.querySelector('[data-slot="timeline-description"]')!.textContent);
    expect(texts()).toEqual(['Done', 'Done', 'In progress', 'Not started']);
    await userEvent.click(button('Next step'));
    expect(texts()).toEqual(['Done', 'Done', 'Done', 'In progress']);
    expect(container.querySelector('[aria-current="step"]')!.textContent).toContain('Delivered');
    await userEvent.click(button('Next step'));
    expect(texts()).toEqual(['Done', 'Done', 'Done', 'Done']);
    await userEvent.click(button('Start over'));
    expect(texts()).toEqual(['In progress', 'Not started', 'Not started', 'Not started']);
  });

  it('opens the details of an event, and an arrow key on the button leaves focus there', async () => {
    await render(TimelineDetailsDemo);
    const trigger = button('Changes in Version 2.4');
    await userEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(trigger);
  });

  it('adds articles to the feed, and is busy while it loads', { timeout: scaled(8000) }, async () => {
    const { getAllByRole } = await render(TimelineFeedDemo);
    await userEvent.click(button('Load more'));
    expect(screen.getByRole('feed').getAttribute('aria-busy')).toBe('true');
    await waitFor(() => expect(getAllByRole('article')).toHaveLength(4), { timeout: scaled(4000) });
    expect(screen.getByRole('feed').getAttribute('aria-busy')).not.toBe('true');
    expect(getAllByRole('article').map((item) => item.getAttribute('aria-posinset'))).toEqual(['1', '2', '3', '4']);
  });
});
