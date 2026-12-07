// K3 for pagination. Property: for every combination of a user class, an active link, a size and a
// disabled link, each of the seven parts renders with its data-slot and the classes of shadcn's
// style-nova rules, the nav is a landmark named "pagination", a page and a step stay links with
// their names and are ui-sdk button parts that draw as outline when active and ghost otherwise,
// only an active link carries aria-current="page", and the ellipsis is hidden from assistive
// technology.
// Harm when it breaks: pages a screen reader cannot tell from other navigation, a current page
// announced as one more link, a step with no name, three dots read aloud, or a link no agent can
// follow.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { buttonVariants, type ButtonSize } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';
import { attrs, forkPart, swap, withHost, withTemplate, withoutHostDirective, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from './pagination';

const imports = [
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
];

// The plain parts take one input, the user class. It goes on every part at once: each part merges
// it on its own, so crossing the parts with each other would render nothing new.
const frameAxes = { userClass: [undefined, 'mx-0 gap-9 size-9'] } as const;
type FrameInputs = Combination<typeof frameAxes>;

const frameTemplate = ({ userClass }: FrameInputs) => {
  const user = attrs({ class: userClass });
  return `
    <nav t0Pagination ${user}>
      <ul t0PaginationContent ${user}>
        <li t0PaginationItem ${user}><span t0PaginationEllipsis ${user}></span></li>
        <li t0PaginationItem ${user}></li>
      </ul>
    </nav>`;
};

// The classes of shadcn's pagination.tsx with the .cn-pagination* rules of style-nova.css written inline.
const BASE = {
  pagination: 'mx-auto flex w-full justify-center',
  content: 'flex items-center gap-0.5',
  item: '',
  ellipsis: "flex size-8 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
} as const;
type Key = keyof typeof BASE;

// What the user class of the axis replaces on each part, and so what must be gone.
const REPLACED: Record<Key, readonly string[]> = {
  pagination: ['mx-auto', 'w-full'],
  content: ['gap-0.5'],
  item: [],
  ellipsis: ['size-8'],
};

const frameClasses = (key: Key, userClass: FrameInputs['userClass']) => {
  const base = BASE[key].split(' ').filter(Boolean);
  if (!userClass) return { classes: base, absent: [] };
  return {
    classes: [...base.filter((name) => !REPLACED[key].includes(name)), ...userClass.split(' ')],
    absent: REPLACED[key],
  };
};

const frameParts = ({ userClass }: FrameInputs): PartContract[] => [
  {
    part: 'Pagination',
    selector: '[t0Pagination]',
    role: 'navigation',
    name: 'pagination',
    slot: 'pagination',
    // A nav element is a navigation landmark already, so the part writes no role.
    attributes: { role: null },
    ...frameClasses('pagination', userClass),
  },
  {
    part: 'PaginationContent',
    selector: '[t0PaginationContent]',
    role: 'list',
    slot: 'pagination-content',
    ...frameClasses('content', userClass),
  },
  { part: 'PaginationItem', selector: '[t0PaginationItem]', count: 2 },
  {
    part: 'PaginationItem',
    selector: '[t0PaginationItem]:first-child',
    role: 'listitem',
    slot: 'pagination-item',
    ...frameClasses('item', userClass),
  },
  {
    part: 'PaginationEllipsis',
    selector: '[t0PaginationEllipsis]',
    slot: 'pagination-ellipsis',
    attributes: { 'aria-hidden': 'true', role: null },
    ...frameClasses('ellipsis', userClass),
  },
  { part: 'PaginationEllipsis icon', selector: '[t0PaginationEllipsis] > svg.lucide-ellipsis', attributes: { 'aria-hidden': 'true' } },
  { part: 'PaginationEllipsis text', selector: '[t0PaginationEllipsis] > span.sr-only' },
];

const checkFrame = (list: readonly unknown[]) =>
  checkVariants({ component: 'pagination', axes: frameAxes, imports: list, template: frameTemplate, parts: frameParts });

// The three link parts take the same inputs. `text` is left out: it is free text and not a finite
// input, and a contract has no field for text content. pagination.spec.ts asserts it.
// `allOf` stops compiling when buttonVariants gains or loses a size, so the product stays full.
const linkAxes = {
  isActive: [undefined, true],
  size: [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  disabled: [undefined, true],
  userClass: [undefined, 'px-9 font-bold'],
} as const;
type LinkInputs = Combination<typeof linkAxes>;

const linkTemplate = ({ isActive, size, disabled, userClass }: LinkInputs) => {
  const inputs = attrs({ isActive, size, disabled, class: userClass });
  return `
    <a t0PaginationPrevious href="/page/1" ${inputs}></a>
    <a t0PaginationLink href="/page/2" ${inputs}>2</a>
    <a t0PaginationNext href="/page/3" ${inputs}></a>`;
};

const linkParts = ({ isActive, size, disabled, userClass }: LinkInputs): PartContract[] => {
  // shadcn: `variant={isActive ? "outline" : "ghost"}`, and a size of `icon` for a page and
  // `default` for a step.
  const variant = isActive ? 'outline' : 'ghost';
  const link = (part: string, name: string, href: string, defaultSize: ButtonSize, own: string): PartContract => {
    const base = cn(buttonVariants({ variant, size: size ?? defaultSize }), own);
    const merged = override(base, userClass).split(' ');
    return {
      part,
      selector: `[t0${part}]`,
      role: 'link',
      name,
      // ui-sdk sets data-slot="button" on a link it hosts, and takes a disabled link out of the tab order.
      slot: 'button',
      attributes: {
        href,
        'aria-current': isActive ? 'page' : null,
        'data-active': isActive ? 'true' : null,
        'data-variant': variant,
        'data-size': size ?? defaultSize,
        'aria-disabled': disabled ? 'true' : null,
        tabindex: disabled ? '-1' : null,
      },
      classes: merged,
      absent: base.split(' ').filter((name) => !merged.includes(name)),
    };
  };
  return [
    link('PaginationPrevious', 'Go to previous page', '/page/1', 'default', 'pl-1.5!'),
    {
      part: 'PaginationPrevious icon',
      selector: '[t0PaginationPrevious] > svg.lucide-chevron-left.rtl\\:-scale-x-100:first-child',
      attributes: { 'data-icon': 'inline-start', 'aria-hidden': 'true' },
    },
    { part: 'PaginationPrevious text', selector: '[t0PaginationPrevious] > span.hidden.sm\\:block:last-child' },
    link('PaginationLink', '2', '/page/2', 'icon', ''),
    link('PaginationNext', 'Go to next page', '/page/3', 'default', 'pr-1.5!'),
    { part: 'PaginationNext text', selector: '[t0PaginationNext] > span.hidden.sm\\:block:first-child' },
    {
      part: 'PaginationNext icon',
      selector: '[t0PaginationNext] > svg.lucide-chevron-right.rtl\\:-scale-x-100:last-child',
      attributes: { 'data-icon': 'inline-end', 'aria-hidden': 'true' },
    },
  ];
};

const checkLinks = (list: readonly unknown[]) =>
  checkVariants({ component: 'pagination', axes: linkAxes, imports: list, template: linkTemplate, parts: linkParts });

describe('Pagination rules', () => {
  it('K3: holds the contract of the nav, the list, the item and the ellipsis for every combination of inputs', async ({ task }) => {
    holds(task, await checkFrame(imports));
  });

  it('K3: holds the contract of the page link and the two steps for every combination of inputs', async ({ task }) => {
    holds(task, await checkLinks(imports));
  });

  it('catches a broken landmark: a Pagination that does not name its nav', async ({ task }) => {
    const Broken = forkPart(Pagination, withHost('aria-label', undefined));
    catches(task, await checkFrame(swap(imports, Pagination, Broken)), /Pagination \[.*its accessible name is not pagination/);
  });

  it('catches a broken class binding: a PaginationContent that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(PaginationContent, withHost('[class]', undefined));
    catches(task, await checkFrame(swap(imports, PaginationContent, Broken)), /PaginationContent \[userClass=unset\]: lacks the class gap-0\.5/);
  });

  it('catches a broken ellipsis: a PaginationEllipsis read aloud between the pages', async ({ task }) => {
    const Broken = forkPart(PaginationEllipsis, withHost('aria-hidden', undefined));
    catches(task, await checkFrame(swap(imports, PaginationEllipsis, Broken)), /PaginationEllipsis \[.*aria-hidden is null, expected "true"/);
  });

  it('catches a broken link: a PaginationLink that does not compose the ui-sdk Button', async ({ task }) => {
    const Broken = forkPart(PaginationLink, withoutHostDirective(ButtonPrimitive));
    catches(task, await checkLinks(swap(imports, PaginationLink, Broken)), /PaginationLink \[.*data-slot is null, expected "button"/);
  });

  it('catches a broken current page: a PaginationLink that does not write `aria-current`', async ({ task }) => {
    const Broken = forkPart(PaginationLink, withHost('[attr.aria-current]', undefined));
    catches(task, await checkLinks(swap(imports, PaginationLink, Broken)), /PaginationLink \[isActive=true, .*aria-current is null, expected "page"/);
  });

  it('catches a broken disabled input: a PaginationNext that does not forward `disabled` to the ui-sdk Button', async ({ task }) => {
    const Broken = forkPart(PaginationNext, withoutInput(ButtonPrimitive, 'disabled'));
    catches(task, await checkLinks(swap(imports, PaginationNext, Broken)), /PaginationNext \[.*disabled=true, .*aria-disabled is null, expected "true"/);
  });

  it('catches a broken step: a PaginationPrevious that has no name', async ({ task }) => {
    const Broken = forkPart(PaginationPrevious, withHost('aria-label', undefined));
    catches(task, await checkLinks(swap(imports, PaginationPrevious, Broken)), /PaginationPrevious \[.*its accessible name is not Go to previous page/);
  });

  it('catches a broken step: a PaginationNext that draws its chevron before its text', async ({ task }) => {
    const Broken = forkPart(
      PaginationNext,
      withTemplate(
        () => `<svg lucideChevronRight data-icon="inline-end" class="rtl:-scale-x-100" /><span class="hidden sm:block">{{ text() }}</span>`,
      ),
    );
    catches(task, await checkLinks(swap(imports, PaginationNext, Broken)), /PaginationNext icon \[.*0 elements match/);
  });
});
