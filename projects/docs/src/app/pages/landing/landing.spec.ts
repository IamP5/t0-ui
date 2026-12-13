import '../../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { ThemeClasses } from '../../docs/preview/theme-classes';
import { CardsDemo } from './cards-demo';
import { scaled } from '../../../../../registry/testing/timeouts';

// jsdom applies no stylesheet and answers no media query, so these read the responsive class
// tokens the way Tailwind orders them. `pnpm parity home` judges the boxes and the pixels in a
// browser. What a capture cannot name is checked here against upstream's
// app/(app)/(root)/cards and page.tsx: which card is where, and what each one says.

const SCREENS: Readonly<Record<string, number>> = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 };

/** The min-width of a token's variant in px, 0 with no variant, or null for a variant that is not a width. */
function minWidth(variant: string | undefined): number | null {
  if (variant === undefined) return 0;
  const arbitrary = /^min-\[(\d+)px\]$/.exec(variant);
  if (arbitrary) return Number(arbitrary[1]);
  return SCREENS[variant] ?? null;
}

/**
 * The value that wins at a viewport width among the tokens that set one property. Tailwind emits
 * min-width variants in rising order, so the widest one that applies wins, and `!` beats them all.
 */
function resolve(element: Element, width: number, values: (utility: string) => string | undefined): string | undefined {
  let best: { value: string; important: boolean; from: number } | undefined;
  for (const token of element.classList) {
    const parts = token.split(':');
    if (parts.length > 2) continue;
    const important = token.endsWith('!');
    const value = values(parts.at(-1)!.replace(/!$/, ''));
    const from = minWidth(parts.length === 2 ? parts[0] : undefined);
    if (value === undefined || from === null || from > width) continue;
    if (!best || (important && !best.important) || (important === best.important && from >= best.from)) {
      best = { value, important, from };
    }
  }
  return best?.value;
}

const DISPLAY = new Set(['hidden', 'flex', 'block', 'grid']);
const shownAt = (element: Element, width: number) =>
  resolve(element, width, (utility) => (DISPLAY.has(utility) ? utility : undefined)) !== 'hidden';
const tracksAt = (grid: Element, width: number) =>
  Number(resolve(grid, width, (utility) => /^grid-cols-(\d+)$/.exec(utility)?.[1]) ?? 1);

// Upstream's five columns in source order, and the width each one shows from.
const UPSTREAM_COLUMNS = [
  { from: 0, cards: ['docs-landing-ui-elements', 'docs-landing-sidebar-nav', 'docs-landing-savings-targets'] },
  { from: 1024, cards: ['docs-landing-contribution-history', 'docs-landing-claimable-balance', 'docs-landing-dividend-income'] },
  { from: 1400, cards: ['docs-landing-new-milestone', 'docs-landing-payout-threshold', 'docs-landing-account-access'] },
  { from: 768, cards: ['docs-landing-qr-connect', 'docs-message-scroller-demo', 'docs-landing-payments'] },
  { from: 1900, cards: ['docs-landing-empty-distribute-track', 'docs-landing-analytics-card', 'docs-landing-notification-settings', 'docs-landing-power-usage'] },
];

// Viewport width to the columns upstream shows there, by their place in the source.
const UPSTREAM_AT: readonly (readonly [number, readonly number[]])[] = [
  [768, [1, 4]],
  [1023, [1, 4]],
  [1024, [1, 2, 4]],
  [1280, [1, 2, 4]],
  [1399, [1, 2, 4]],
  [1400, [1, 2, 3, 4]],
  [1440, [1, 2, 3, 4]],
  [1536, [1, 2, 3, 4]],
  [1899, [1, 2, 3, 4]],
  [1900, [1, 2, 3, 4, 5]],
  [1920, [1, 2, 3, 4, 5]],
  [2560, [1, 2, 3, 4, 5]],
];

describe('landing card grid', () => {
  function draw() {
    const fixture = TestBed.createComponent(CardsDemo);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const grid = host.querySelector(':scope > .grid')!;
    return { host, grid, columns: [...grid.children] };
  }

  // A card is its component's element, or the wrapper upstream puts around the chat demo.
  const cardsOf = (column: Element) =>
    [...column.children].map((child) => (child.tagName.includes('-') ? child : child.firstElementChild!).tagName.toLowerCase());

  it("holds upstream's cards in upstream's column order", () => {
    const { columns } = draw();
    expect(columns.map(cardsOf)).toEqual(UPSTREAM_COLUMNS.map((column) => column.cards));
  });

  it.each(UPSTREAM_AT)('at %ipx shows columns %j, one grid track each', (width, expected) => {
    const { grid, columns } = draw();
    const shown = columns.flatMap((column, index) => (shownAt(column, width) ? [index + 1] : []));
    expect(shown).toEqual(expected);
    expect(tracksAt(grid, width)).toBe(expected.length);
  });

  it('shows each column from the width upstream does', () => {
    const { columns } = draw();
    for (const [index, column] of columns.entries()) {
      const from = UPSTREAM_COLUMNS[index].from;
      expect(shownAt(column, from)).toBe(true);
      if (from > 0) expect(shownAt(column, from - 1)).toBe(false);
    }
  });

  it('is the element the parity region selects, with both fades over it', () => {
    const { host, grid } = draw();
    expect(host.matches('.theme-neutral[data-slot=demo]')).toBe(true);
    const [top, bottom] = [...host.children].filter((child) => child !== grid);
    expect([...top.classList]).toEqual(expect.arrayContaining(['absolute', 'top-0', 'h-120', 'bg-linear-to-b', 'from-background', 'via-muted', 'dark:hidden']));
    expect([...bottom.classList]).toEqual(
      expect.arrayContaining(['absolute', 'bottom-0', 'h-48', 'lg:h-80', 'xl:h-64', 'bg-linear-to-t', 'from-background', 'via-muted/80', 'dark:via-background/80']),
    );
  });

  // The text of an element as a reader sees it: one space between words.
  const text = (element: Element | null | undefined) => (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const texts = (root: Element, selector: string) => [...root.querySelectorAll(selector)].map(text);

  it("draws upstream's first card: three buttons, two fields, the badges and controls, and the two triggers", () => {
    const card = draw().host.querySelector('docs-landing-ui-elements')!;
    expect(texts(card, '[data-slot=card-content] > div:first-child > button')).toEqual(['Button', 'Secondary', 'Outline']);
    expect(card.querySelector('[data-slot=card-content] > div:first-child > button svg[data-icon=inline-end]')).not.toBeNull();
    expect([...card.querySelectorAll('input[placeholder], textarea[placeholder]')].map((field) => field.getAttribute('placeholder'))).toEqual(['Name', 'Message']);
    expect(texts(card, '[data-slot=badge]')).toEqual(['Badge', 'Secondary', 'Outline']);
    // The outline badge, the second checkbox and the second switch show from 2000px only.
    expect([...card.querySelector('[data-slot=badge][data-variant=outline]')!.classList]).toEqual(expect.arrayContaining(['hidden', '4xl:flex']));
    expect(card.querySelectorAll('[role=radio]')).toHaveLength(2);
    expect(card.querySelectorAll('[role=checkbox]')).toHaveLength(2);
    expect(card.querySelectorAll('[role=switch]')).toHaveLength(2);
    expect(card.querySelector('[role=slider]')).toBeNull();
    expect(text(card.querySelector('[data-slot=button-group]'))).toBe('Button Group');
  });

  it("draws upstream's four navigation cards, five rows each", () => {
    const nav = draw().host.querySelector('docs-landing-sidebar-nav')!;
    const sections = [...nav.querySelectorAll('[data-slot=card]')].map((card) => [
      text(card.querySelector('[data-sidebar=group-label]')),
      texts(card, '[data-sidebar=menu-button]'),
      texts(card, '[data-sidebar=menu-button][data-active]'),
    ]);
    expect(sections).toEqual([
      ['Overview', ['Analytics', 'Transactions', 'Investments', 'Accounts', 'Spending'], ['Analytics']],
      ['Planning', ['Documents', 'Budget', 'Reports', 'Goals', 'Calendar'], []],
      ['Support', ['Help Center', 'Docs', 'Contact Us', 'Status', 'Community'], []],
      ['Account', ['Profile', 'Billing', 'Notifications', 'Security', 'Appearance'], ['Billing']],
    ]);
    // From xl Planning and Support are the first row.
    const rows = [...nav.querySelectorAll('[data-slot=card]')].map((card) => [...card.classList].filter((token) => /^xl:(col|row)-start-/.test(token)).sort());
    expect(rows).toEqual([
      ['xl:col-start-1', 'xl:row-start-2'],
      ['xl:col-start-1', 'xl:row-start-1'],
      ['xl:col-start-2', 'xl:row-start-1'],
      ['xl:col-start-2', 'xl:row-start-2'],
    ]);
    expect(nav.querySelectorAll('[data-sidebar=menu-button] > svg')).toHaveLength(20);
    expect(nav.querySelectorAll('[data-sidebar=menu-button] > svg > :is(path, circle)').length).toBeGreaterThan(40);
  });

  it("draws upstream's contribution history: five bars, one chart color each, and the two notes", () => {
    const card = draw().host.querySelector('docs-landing-contribution-history')!;
    const bars = [...card.querySelectorAll<HTMLElement>('[role=img] [data-index]')];
    expect(bars.map((bar) => bar.dataset['index'])).toEqual(['0', '1', '2', '3', '4']);
    expect(bars.map((bar) => Math.round(parseFloat(bar.style.height)))).toEqual([62, 85, 69, 100, 58]);
    expect(texts(card, '[role=img] span')).toEqual(['Dec', 'Jan', 'Feb', 'Mar', 'Apr']);
    expect([...card.querySelectorAll('[data-slot=item-content]')].map((item) => [...item.children].map(text))).toEqual([
      ['Upcoming', 'May 2024', 'Scheduled'],
      ['Savings Plan', 'Accelerated', 'Recurring'],
    ]);
  });

  it("draws upstream's balance, holdings and forms", () => {
    const { host } = draw();
    const balance = host.querySelector('docs-landing-claimable-balance')!;
    expect(text(balance.querySelector('[data-slot=card-title]'))).toBe('$1,211.29');
    expect([...balance.querySelectorAll('[data-slot=item-content] > div.flex')].map((row) => [...row.children].map(text))).toEqual([
      ['Net Royalties', '$1,248.75'],
      ['Processing Fee', '-$37.46'],
      ['Total Ready to Claim', '$1,211.29 USD'],
    ]);

    const dividend = host.querySelector('docs-landing-dividend-income')!;
    expect([...dividend.querySelectorAll('[data-slot=item-content]')].map((item) => [...item.children].map(text))).toEqual([
      ['Vanguard', '450 Shares'],
      ['S&P 500 VOO', '112 Shares'],
      ['Apple AAPL', '85 Shares'],
      ['Realty Income', '320 Shares'],
    ]);
    expect(dividend.querySelectorAll('[role=img] > div')).toHaveLength(16);
    expect(text(dividend)).not.toContain('$');

    const payout = host.querySelector('docs-landing-payout-threshold')!;
    expect(payout.querySelector('[role=slider]')).toBeNull();
    expect(payout.querySelector('[data-slot=progress]')).not.toBeNull();

    const access = host.querySelector('docs-landing-account-access')!;
    const fields = [...access.querySelectorAll<HTMLInputElement>('input')];
    expect(fields.map((field) => [field.type, field.value, field.placeholder])).toEqual([
      ['email', '', 'artist@studio.inc'],
      ['password', '', '••••••••••••••••••••••••'],
    ]);

    const qr = host.querySelector('docs-landing-qr-connect')!;
    expect(qr.querySelector('button')).toBeNull();
    expect(qr.querySelectorAll('svg rect')).toHaveLength(1 + 242);

    const payments = host.querySelector('docs-landing-payments')!;
    expect(texts(payments, '[role=listitem] [data-slot=item-title]')).toEqual(['Change transfer limit', 'Scheduled transfers', 'Recurring card payments']);
  });

  it("draws upstream's fifth column", () => {
    const { host } = draw();
    expect(text(host.querySelector('docs-landing-empty-distribute-track [data-slot=empty-title]'))).toBe('Distribute Track');
    const analytics = host.querySelector('docs-landing-analytics-card')!;
    expect(analytics.querySelectorAll('svg[role=img] > path')).toHaveLength(2);
    const notifications = host.querySelector('docs-landing-notification-settings')!;
    expect(texts(notifications, 'label')).toEqual(['Transaction alerts', 'Security alerts', 'Goal milestones', 'Market updates']);
    expect([...notifications.querySelectorAll('[role=checkbox]')].map((box) => box.getAttribute('aria-checked'))).toEqual(['true', 'true', 'false', 'false']);
    const power = host.querySelector('docs-landing-power-usage')!;
    expect(texts(power, '[role=img] span')).toEqual(['6a', '8a', '10a', '12p', '2p', '4p', '6p', '8p']);
    expect(power.querySelector('[data-slot=card-footer]')).toBeNull();
  });

  it('hides the note under the chat demo, as upstream does', () => {
    const { host } = draw();
    const wrapper = host.querySelector('docs-message-scroller-demo')!.parentElement!;
    expect(wrapper.classList).toContain('**:[.text-center.text-xs]:hidden');
    expect(wrapper.querySelector('.text-center.text-xs')).not.toBeNull();
  });
});

describe('the neutral theme of the landing', () => {
  // The compiled styles of a component: its CSS as the build left it, with Angular's %NS% marker
  // where the renderer puts the namespace of a custom property.
  const stylesOf = (type: object) => (type as { ɵcmp: { styles: string[] } }).ɵcmp.styles.join('\n').replaceAll('%NS%', '');

  /** The declarations of the rule with exactly this selector, as a map from property to value. */
  function rule(css: string, selector: string): Record<string, string> {
    const flat = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ');
    const blocks = [...flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, head]) => head.trim() === selector);
    expect(blocks, `one rule for ${selector}`).toHaveLength(1);
    return Object.fromEntries(
      blocks[0][2]
        .split(';')
        .map((declaration) => declaration.split(':').map((part) => part.trim()))
        .filter(([property]) => property)
        .map(([property, ...value]) => [property, value.join(':')]),
    );
  }

  it.each(['.theme-neutral', '.dark .theme-neutral'])('carries the %s rule of theme-classes.css unchanged', (selector) => {
    const landing = rule(stylesOf(CardsDemo), selector);
    expect(landing['--chart-2']).toBeDefined();
    expect(landing).toEqual(rule(stylesOf(ThemeClasses), selector));
  });
});

describe('/', () => {
  const realMatchMedia = window.matchMedia;
  afterEach(() => (window.matchMedia = realMatchMedia));

  async function open(wide: boolean) {
    const listeners = new Set<() => void>();
    const query = {
      matches: wide,
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    };
    // Only the page's own query is answered. Any other reads the stub of testing/jsdom.
    window.matchMedia = ((media: string) =>
      media === '(min-width: 48rem)' ? query : realMatchMedia(media)) as typeof window.matchMedia;
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create('/');
    await harness.fixture.whenStable();
    const settle = async () => {
      await new Promise((done) => setTimeout(done));
      await harness.fixture.whenStable();
      harness.fixture.detectChanges();
    };
    await settle();
    const resize = async (next: boolean) => {
      query.matches = next;
      for (const listener of listeners) listener();
      await settle();
    };
    return { page: harness.fixture.nativeElement as HTMLElement, resize };
  }

  it("draws upstream's hero: the announcement, the heading, the description and two actions", async () => {
    const { page } = await open(false);
    const hero = page.querySelector('main section.border-grid')!;
    const items = [...hero.querySelector('.container')!.children].flatMap((child) =>
      child.tagName === 'SITE-ANNOUNCEMENT' ? [...child.children] : [child],
    );
    expect(items.map((item) => item.tagName)).toEqual(['A', 'H1', 'P', 'DIV']);
    expect(items[0].parentElement!.tagName).toBe('SITE-ANNOUNCEMENT');
    expect(items[1].textContent).toBe('The Foundation for your Design System');
    expect(items[1].classList).toContain('max-w-4xl');
    expect(items[2].textContent!.trim()).toBe(
      'Composable, accessible components with thoughtful defaults. Build your own component library with code you can customize, extend, and make your own.',
    );

    const actions = [...items[3].querySelectorAll<HTMLAnchorElement>('[data-slot=button]')];
    expect(actions.map((a) => [a.textContent!.trim(), a.getAttribute('href'), a.dataset['variant']])).toEqual([
      ['Get Started', '/docs/installation', 'default'],
      ['View Components', '/docs/components', 'secondary'],
    ]);
    // Upstream's radix-luma pills: the primary one 35px, the secondary one the default 36px.
    expect(actions[0].classList).toContain('h-[35px]');
    expect(actions[0].classList).not.toContain('h-9');
    expect(actions[1].classList).toContain('h-9');
    expect(actions.every((a) => a.classList.contains('rounded-4xl'))).toBe(true);
  }, scaled(60_000));

  it('below md shows the picture of the cards and loads no card', async () => {
    const { page } = await open(false);
    const [picture, cards] = page.querySelectorAll('main section.border-grid ~ div section');
    expect(shownAt(picture, 767)).toBe(true);
    expect(shownAt(picture, 768)).toBe(false);
    expect(shownAt(cards, 767)).toBe(false);
    expect(shownAt(cards, 768)).toBe(true);

    const images = [...picture.querySelectorAll('img')];
    expect(images.map((image) => [image.getAttribute('src'), image.getAttribute('width'), image.getAttribute('height')])).toEqual([
      ['/images/landing-light.png', '2560', '2764'],
      ['/images/landing-dark.png', '2560', '2764'],
    ]);
    expect(page.querySelector('main .theme-neutral')).toBeNull();
    expect(page.querySelector('[data-slot=card]')).toBeNull();
  }, scaled(60_000));

  it('from md draws the grid where the parity region looks for it', async () => {
    const { page } = await open(true);
    const demo = page.querySelector('main section.border-grid ~ div section + section > .theme-neutral');
    expect(demo).not.toBeNull();
    expect(demo!.querySelectorAll(':scope > .grid > div')).toHaveLength(5);
  }, scaled(60_000));

  it('loads the grid when a narrow viewport grows to md', async () => {
    const { page, resize } = await open(false);
    expect(page.querySelector('main .theme-neutral')).toBeNull();
    await resize(true);
    expect(page.querySelector('main .theme-neutral')).not.toBeNull();
  }, scaled(60_000));
});
