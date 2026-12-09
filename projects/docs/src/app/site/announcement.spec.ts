import '../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { createAgent } from '@ui-sdk/angular/agent';
import { routes } from '../app.routes';
import { ANNOUNCEMENT } from './announcement';
import { scaled } from '../../../../registry/testing/timeouts';

// Upstream draws components/announcement.tsx first in the hero of the landing page and of every
// section page. `pnpm parity` masks the badge's pixels and judges the hero's box around it. ui-sdk's
// Button owns the link's data-slot, so the badge is found as the link of site-announcement.

async function hero(url: string) {
  TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding())] });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return (harness.fixture.nativeElement as HTMLElement).querySelector('main section.border-grid')!;
}

describe('announcement', () => {
  it.each(['/', '/blocks', '/charts/area', '/colors', '/examples/dashboard'])('%s opens its hero with the badge', async (url) => {
    const section = await hero(url);
    const badges = section.querySelectorAll('site-announcement > a');
    expect(badges).toHaveLength(1);

    const badge = badges[0];
    const heading = section.querySelector('h1')!;
    expect(badge.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Its element lays out no box, so the link is the flex item of the hero, as upstream's is.
    expect(badge.parentElement!.classList).toContain('contents');
    expect(badge.parentElement!.parentElement).toBe(heading.parentElement);
  }, scaled(60_000));

  it('is a link that says what is new, with an arrow', async () => {
    const badge = (await hero('/')).querySelector('site-announcement > a')!;
    expect(badge.textContent!.trim()).toBe(ANNOUNCEMENT.text);
    expect(badge.getAttribute('href')).toBe(ANNOUNCEMENT.path);
    expect(badge.querySelectorAll(':scope > svg')).toHaveLength(1);
  }, scaled(60_000));

  it('lets an agent find and follow the link', async () => {
    await hero('/blocks');
    const agent = createAgent();
    const entry = agent.snapshot().find((entry) => !entry.offPage && entry.label?.startsWith(ANNOUNCEMENT.text));
    expect(entry, 'the badge is missing from the snapshot').toBeDefined();

    const result = await agent.act({ steps: [{ ref: entry!.ref, action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe(ANNOUNCEMENT.path));
  }, scaled(60_000));

  it("carries the new-york-v4 secondary badge's box with bg-muted over it", async () => {
    const badge = (await hero('/')).querySelector('site-announcement > a')!;
    // 16px of text, 2px of padding and 1px of border on each side: 22px tall.
    expect([...badge.classList]).toEqual(
      expect.arrayContaining(['inline-flex', 'rounded-full', 'border', 'px-2', 'py-0.5', 'text-xs', 'font-medium', '[&>svg]:size-3', 'bg-muted', 'text-secondary-foreground']),
    );
    expect(badge.classList).not.toContain('bg-secondary');
    expect(badge.classList).not.toContain('h-5');
  }, scaled(60_000));
});
