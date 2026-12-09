import '../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { createAgent } from '@ui-sdk/angular/agent';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { scaled } from '../../../../registry/testing/timeouts';

// The hero of each section page carries upstream's two actions, drawn with radix-luma's button
// (upstream's app/(app)/<section>/layout.tsx), not the registry's nova button.

async function heroActions(url: string) {
  TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding())] });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  const page: HTMLElement = harness.fixture.nativeElement;
  return {
    heading: page.querySelector<HTMLElement>('section[sitePageHeader] h1')!,
    actions: [...page.querySelectorAll<HTMLAnchorElement>('section[sitePageHeader] [sitePageActions] [data-slot=button]')],
    harness,
  };
}

const agent = createAgent();

const links = (actions: HTMLAnchorElement[]) => actions.map((a) => [a.textContent!.trim(), a.getAttribute('href')]);

describe('section hero', () => {
  it.each([
    ['/blocks', [['Browse Blocks', '/blocks#blocks'], ['View Components', '/docs/components']]],
    ['/charts/area', [['Browse Charts', '/charts/area#charts'], ['Documentation', '/docs/components/chart']]],
    ['/colors', [['Browse Colors', '/colors#colors'], ['Documentation', '/docs/theming']]],
    ['/examples/dashboard', [['Get Started', '/docs/installation'], ['View Components', '/docs/components']]],
  ])('%s links to upstream actions', async (url, expected) => {
    const { actions } = await heroActions(url);
    expect(links(actions)).toEqual(expected);
  }, scaled(60_000));

  it.each([
    ['/', [['Get Started', '/docs/installation'], ['View Components', '/docs/components']]],
    ['/blocks', [['Browse Blocks', '/blocks#blocks'], ['View Components', '/docs/components']]],
    ['/charts/area', [['Browse Charts', '/charts/area#charts'], ['Documentation', '/docs/components/chart']]],
    ['/colors', [['Browse Colors', '/colors#colors'], ['Documentation', '/docs/theming']]],
    ['/examples/dashboard', [['Get Started', '/docs/installation'], ['View Components', '/docs/components']]],
  ])('lets an agent find and press each action on %s', async (url, expected) => {
    for (const [label, href] of expected) {
      const { harness } = await heroActions(url);
      // By ref: the header's "Search documentation..." also holds the word "Documentation".
      const entry = agent.snapshot().find((entry) => !entry.offPage && entry.label === label);
      expect(entry, `${label} is missing from the snapshot`).toBeDefined();

      const result = await agent.act({ steps: [{ ref: entry!.ref, action: 'press' }] });
      await harness.fixture.whenStable();
      expect(result.ok, result.error?.message).toBe(true);
      expect(TestBed.inject(Router).url).toBe(href);
      TestBed.resetTestingModule();
    }
  }, scaled(60_000));

  it('draws a 35px primary pill and a 36px secondary pill', async () => {
    const [primary, secondary] = (await heroActions('/blocks')).actions;

    expect(primary.dataset['variant']).toBe('default');
    expect(primary.classList).toContain('rounded-4xl');
    expect(primary.classList).toContain('bg-primary');
    expect(primary.classList).toContain('h-[35px]');
    expect(primary.classList).not.toContain('h-9');

    expect(secondary.dataset['variant']).toBe('secondary');
    expect(secondary.classList).toContain('rounded-4xl');
    expect(secondary.classList).toContain('bg-secondary');
    expect(secondary.classList).toContain('h-9');
  }, scaled(60_000));

  it('keeps the examples heading on one line as upstream does', async () => {
    const { heading } = await heroActions('/examples/dashboard');
    expect(heading.classList).toContain('max-w-4xl');
    expect(heading.classList).not.toContain('max-w-3xl');
  }, scaled(60_000));
});
