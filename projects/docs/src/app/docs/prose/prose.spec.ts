// The prose components as a reader and an agent meet them. K3 property: for every combination of
// its inputs, each component carries the role, the attributes and the classes that upstream's
// mdx-components.tsx and callout.tsx give it, and a consumer's class replaces the component's own.
// Harm when it breaks: a docs page that no longer looks like upstream's, a step rail with no
// numbers, a wide table that pushes the page sideways, or a heading link that leaves the page.
import '../../../testing/jsdom';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { getByRole } from '@testing-library/dom';
import { Kbd } from '@/components/ui/kbd/kbd';
import { attrs, forkPart, mount, swap, withHost, withTemplate } from '../../../../../registry/testing/mount';
import { catches, holds } from '../../../../../registry/testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../../../registry/testing/variants';
import { Callout } from './callout';
import { KBD_OPEN, headingAnchor, imageHtml } from './html';
import { LinkedCard } from './linked-card';
import { Prose } from './prose';
import { Steps } from './steps';
import { TableScroll } from './table-scroll';

const calloutAxes = {
  variant: [undefined, 'default', 'info', 'warning'],
  title: [undefined, 'Heads up'],
  userClass: [undefined, 'mt-4'],
} as const;

const checkCallout = (imports: readonly unknown[] = [Callout]) =>
  checkVariants({
    component: 'callout',
    axes: calloutAxes,
    imports,
    template: ({ variant, title, userClass }) => `<div docsCallout ${attrs({ variant, title, class: userClass })}><p>The registry is local.</p></div>`,
    parts: ({ variant, title, userClass }): PartContract[] => [
      {
        part: 'callout',
        selector: '[docsCallout]',
        role: 'note',
        slot: 'alert',
        attributes: { 'data-variant': variant ?? 'default' },
        classes: [
          'not-typeset', 'grid', 'w-auto', 'rounded-2xl', 'border', 'px-4', 'py-3', 'text-sm', 'text-surface-foreground', 'md:-mx-1', '**:[code]:border', 'has-[>svg]:gap-x-3', userClass ?? 'mt-6',
          ...(variant === 'warning' ? ['bg-amber-50', 'border-amber-200', 'dark:bg-amber-950/50', 'dark:border-amber-950'] : ['border-surface', 'bg-surface']),
        ],
        absent: [
          'rounded-lg', 'bg-card', 'text-card-foreground', 'px-2.5', 'py-2', 'has-[>svg]:gap-x-2', ...(userClass ? ['mt-6'] : []),
          ...(variant === 'warning' ? ['border-surface', 'bg-surface'] : ['bg-amber-50', 'border-amber-200']),
        ],
      },
      title
        ? { part: 'title', selector: '[docsCallout] > [data-slot="alert-title"]', classes: ['font-medium', 'line-clamp-1', 'min-h-4', 'tracking-tight'] }
        : { part: 'title', selector: '[docsCallout] > [data-slot="alert-title"]', count: 0 },
      {
        part: 'content',
        selector: '[docsCallout] > [data-slot="alert-description"]',
        classes: ['grid', 'justify-items-start', 'gap-1', 'text-sm', 'text-wrap', 'md:text-wrap', 'text-card-foreground/80', '[&_p]:leading-relaxed'],
        absent: ['text-muted-foreground', '[&_p:not(:last-child)]:mb-4', 'text-balance', 'md:text-pretty'],
      },
      { part: 'paragraph', selector: '[docsCallout] > [data-slot="alert-description"] > p' },
    ],
  });

describe('Callout rules', () => {
  it('K3: holds its contract for every combination of variant, title and class', async ({ task }) => {
    holds(task, await checkCallout());
  });

  it('catches a broken variant: a callout that does not write `data-variant`', async ({ task }) => {
    catches(task, await checkCallout([forkPart(Callout, withHost('[attr.data-variant]', undefined))]), /callout \[variant=info, .*data-variant is null, expected "info"/);
  });

  it('catches a broken warning: a warning callout drawn like the default', async ({ task }) => {
    const Broken = forkPart(Callout, withHost('[class]', 'classes().replace("bg-amber-50", "bg-surface")'));
    catches(task, await checkCallout([Broken]), /callout \[variant=warning, .*bg-amber-50/);
  });

  it('catches a broken role: a callout that announces itself as an alert', async ({ task }) => {
    catches(task, await checkCallout([forkPart(Callout, withHost('role', 'alert'))]), /callout \[.*does not have the role note/);
  });

  it('catches a broken title: a callout that never draws it', async ({ task }) => {
    const Broken = forkPart(Callout, withTemplate((html) => html.replace('@if (title(); as title)', '@if (false; as title)')));
    catches(task, await checkCallout([Broken]), /title \[.*title=Heads up, .*0 elements match/);
  });
});

/** A part that is one element with classes: its own, or the consumer's where the two set the same property. */
function checkClasses(component: string, part: unknown, element: (given: string) => string, selector: string, own: readonly string[], replaced: string, consumer: string, rest: Omit<PartContract, 'part' | 'selector'> = {}) {
  const axes = { userClass: [undefined, consumer] } as const;
  return (imports: readonly unknown[] = [part]) =>
    checkVariants({
      component,
      axes,
      imports,
      template: ({ userClass }: Combination<typeof axes>) => element(attrs({ class: userClass })),
      parts: ({ userClass }): PartContract[] => [
        { part: component, selector, ...rest, classes: [...own, ...(userClass ? userClass.split(' ') : [replaced])], absent: userClass ? [replaced] : [] },
      ],
    });
}

const checkSteps = checkClasses(
  'steps',
  Steps,
  (given) => `<div docsSteps ${given}><h3>Add the alias</h3><p>Edit the config.</p></div>`,
  '[docsSteps]',
  ['steps', '[counter-reset:step]', 'md:ml-4', 'md:border-l', 'md:pl-8', '[&>h3]:step'],
  'mb-12',
  'mb-0 pt-2',
);

const checkTableScroll = checkClasses(
  'table scroller',
  TableScroll,
  (given) => `<div docsTableScroll ${given}><table><thead><tr><th>Prop</th></tr></thead></table></div>`,
  '[docsTableScroll]',
  ['typeset-scroll', 'scroll-fade-x', 'scrollbar-none'],
  '*:[table]:w-full',
  '*:[table]:w-max',
);

const checkLinkedCard = checkClasses(
  'linked card',
  LinkedCard,
  (given) => `<a docsLinkedCard href="/docs/installation" ${given}><p>Installation</p></a>`,
  'a[docsLinkedCard]',
  ['flex', 'w-full', 'flex-col', 'items-center', 'bg-surface', 'p-6', 'text-surface-foreground', 'transition-colors', 'hover:bg-surface/80', 'sm:p-10'],
  'rounded-2xl',
  'rounded-lg',
  { role: 'link', name: 'Installation', attributes: { 'data-not-typeset': '', href: '/docs/installation' } },
);

describe('Steps, the table scroller and LinkedCard rules', () => {
  it('K3: Steps carries the rail and the counter, and a consumer class replaces its margin', async ({ task }) => {
    holds(task, await checkSteps());
  });

  it('catches a broken Steps: one that does not bind its classes', async ({ task }) => {
    catches(task, await checkSteps([forkPart(Steps, withHost('[class]', undefined))]), /steps \[userClass=unset\]: .*lacks the class steps/);
  });

  it('K3: the table scroller carries the scroll and the fade classes', async ({ task }) => {
    holds(task, await checkTableScroll());
  });

  it('catches a broken table scroller: one that does not bind its classes', async ({ task }) => {
    catches(task, await checkTableScroll([forkPart(TableScroll, withHost('[class]', undefined))]), /table scroller \[userClass=unset\]: .*lacks the class typeset-scroll/);
  });

  it('K3: LinkedCard is a link named by its content, outside the typeset styles', async ({ task }) => {
    holds(task, await checkLinkedCard());
  });

  it('catches a broken LinkedCard: one the typeset styles would draw as a text link', async ({ task }) => {
    catches(task, await checkLinkedCard([forkPart(LinkedCard, withHost('data-not-typeset', undefined))]), /linked card \[.*data-not-typeset is null, expected ""/);
  });
});

@Component({
  imports: [Prose],
  template: `<div class="typeset">@if (shown()) {<ng-container [docsProse]="html()" />}<p id="after">After</p></div>`,
})
class ProseHost {
  readonly shown = signal(true);
  readonly html = signal('<h2 id="usage">Usage</h2><p>Import the <code>Button</code> class.</p>');
}

describe('Prose', () => {
  async function render() {
    const fixture = TestBed.createComponent(ProseHost);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const typeset = (fixture.nativeElement as HTMLElement).querySelector('.typeset')!;
    return { fixture, typeset, tags: () => [...typeset.children].map((child) => child.tagName) };
  }

  it('draws the HTML as direct children of the element it sits in, before what follows it, and keeps a heading id', async () => {
    const { typeset, tags } = await render();
    expect(tags()).toEqual(['H2', 'P', 'P']);
    expect(typeset.querySelector('h2')!.id).toBe('usage');
    expect(typeset.querySelector('p code')!.textContent).toBe('Button');
  });

  it('replaces what it drew when the HTML changes, and removes it when it is destroyed', async () => {
    const { fixture, typeset, tags } = await render();
    fixture.componentInstance.html.set('<ul><li>One</li></ul>');
    await fixture.whenStable();
    expect(tags()).toEqual(['UL', 'P']);
    fixture.componentInstance.shown.set(false);
    await fixture.whenStable();
    expect(tags()).toEqual(['P']);
    expect(typeset.textContent).toBe('After');
  });
});

const parse = (html: string): HTMLElement => {
  const holder = document.createElement('div');
  holder.innerHTML = html;
  document.body.replaceChildren(holder);
  return holder;
};

describe('the prose HTML', () => {
  // The files of one worker share a page, and `parse` writes to it outside of any fixture.
  afterEach(() => document.body.replaceChildren());

  it('links a heading to itself by the name of the heading, with a "#" that a screen reader skips', () => {
    const holder = parse(`<h2 id="usage">${headingAnchor('/docs/installation#usage', 'Usage of <code>Button</code>')}</h2>`);
    const link = getByRole(holder, 'link', { name: 'Usage of Button' });
    expect(link.getAttribute('href')).toBe('/docs/installation#usage');
    expect(link.parentElement!.id).toBe('usage');
    expect([...link.classList]).toEqual(['group', 'no-underline']);
    const [label, hash] = link.children;
    expect([...label.classList]).toEqual(['underline-offset-4', 'group-hover:underline']);
    expect(hash.textContent).toBe('#');
    expect(hash.getAttribute('aria-hidden')).toBe('true');
    expect([...hash.classList]).toEqual(['ml-2', 'text-muted-foreground', 'opacity-0', 'group-hover:opacity-100']);
  });

  it('writes a `<kbd>` with the slot and every class of the registry Kbd part', async () => {
    const { root } = await mount(`<kbd t0Kbd>K</kbd>`, [Kbd]);
    const part = root.querySelector('kbd')!;
    const partClasses = [...part.classList].sort();
    const slot = part.getAttribute('data-slot');
    const written = parse(`${KBD_OPEN}K</kbd>`).querySelector('kbd')!;
    expect([...written.classList].sort()).toEqual(partClasses);
    expect(written.getAttribute('data-slot')).toBe(slot);
    expect(slot).toBe('kbd');
  });

  it('writes an image with its name, its size and upstream classes, and escapes what the page wrote', () => {
    const holder = parse(imageHtml({ src: '/images/a.png?x=1&y="2"', alt: 'The <Create> page', width: 1432, height: 960 }));
    const image = getByRole(holder, 'img', { name: 'The <Create> page' }) as HTMLImageElement;
    expect(image.getAttribute('src')).toBe('/images/a.png?x=1&y="2"');
    expect([image.getAttribute('width'), image.getAttribute('height'), image.getAttribute('loading')]).toEqual(['1432', '960', 'lazy']);
    expect([...image.classList]).toEqual(['mt-6', 'rounded-2xl', 'border']);
    expect(holder.children).toHaveLength(1);
  });
});
