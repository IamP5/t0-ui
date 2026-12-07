// K3 for breadcrumb. Property: for every combination of a user class, a disabled link and a
// separator with or without its own content, each of the seven parts renders with its data-slot
// and the classes of shadcn's style-nova rules, the nav is a landmark named "breadcrumb", a link
// stays a link with its name and is a ui-sdk button part, the page is a disabled link that carries
// aria-current="page", and the separator and the ellipsis are presentational and hidden from
// assistive technology.
// Harm when it breaks: a path a screen reader cannot tell from other navigation, a current page
// announced as one more step, a chevron read aloud between every two links, or a link no agent
// can follow.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { attrs, forkPart, swap, withHost, withTemplate, withoutHostDirective } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './breadcrumb';

const imports = [
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
];

// The user class goes on every part at once: each part merges it on its own, so crossing the
// parts with each other would render nothing new.
const axes = {
  userClass: [undefined, 'gap-9 size-9 text-lg font-bold'],
  disabled: [undefined, true],
  separator: ['chevron', 'custom'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ userClass, disabled, separator }: Inputs) => {
  const user = attrs({ class: userClass });
  return `
    <nav t0Breadcrumb ${user}>
      <ol t0BreadcrumbList ${user}>
        <li t0BreadcrumbItem ${user}>
          <a t0BreadcrumbLink href="/docs" ${attrs({ disabled })} ${user}>Docs</a>
        </li>
        <li t0BreadcrumbSeparator ${user}>${separator === 'custom' ? '<b>/</b>' : ''}</li>
        <li t0BreadcrumbItem ${user}><span t0BreadcrumbEllipsis ${user}></span></li>
        <li t0BreadcrumbSeparator ${user}>${separator === 'custom' ? '<b>/</b>' : ''}</li>
        <li t0BreadcrumbItem ${user}><span t0BreadcrumbPage ${user}>Breadcrumb</span></li>
      </ol>
    </nav>`;
};

// The classes of shadcn's breadcrumb.tsx with the .cn-breadcrumb* rules of style-nova.css written
// inline, and the motion tokens breadcrumb.meta.json records on the link.
const BASE = {
  breadcrumb: '',
  list: 'flex flex-wrap items-center gap-1.5 text-sm wrap-break-word text-muted-foreground',
  item: 'inline-flex items-center gap-1',
  link: 'transition-colors duration-motion-effects ease-motion-effects hover:text-foreground',
  page: 'font-normal text-foreground',
  separator: '[&>svg]:size-3.5',
  ellipsis: 'flex size-5 items-center justify-center [&>svg]:size-4',
} as const;
type Key = keyof typeof BASE;

// What the user class of the axis replaces on each part, and so what must be gone.
const REPLACED: Record<Key, readonly string[]> = {
  breadcrumb: [],
  list: ['gap-1.5', 'text-sm'],
  item: ['gap-1'],
  link: [],
  page: ['font-normal'],
  separator: [],
  ellipsis: ['size-5'],
};

const classes = (key: Key, userClass: Inputs['userClass']) => {
  const base = BASE[key].split(' ').filter(Boolean);
  if (!userClass) return { classes: base, absent: [] };
  return {
    classes: [...base.filter((name) => !REPLACED[key].includes(name)), ...userClass.split(' ')],
    absent: REPLACED[key],
  };
};

const parts = ({ userClass, disabled, separator }: Inputs): PartContract[] => [
  {
    part: 'Breadcrumb',
    selector: '[t0Breadcrumb]',
    role: 'navigation',
    name: 'breadcrumb',
    slot: 'breadcrumb',
    ...classes('breadcrumb', userClass),
  },
  { part: 'BreadcrumbList', selector: '[t0BreadcrumbList]', role: 'list', slot: 'breadcrumb-list', ...classes('list', userClass) },
  { part: 'BreadcrumbItem', selector: '[t0BreadcrumbItem]', count: 3 },
  {
    part: 'BreadcrumbItem',
    selector: '[t0BreadcrumbItem]:first-child',
    role: 'listitem',
    slot: 'breadcrumb-item',
    ...classes('item', userClass),
  },
  {
    // ui-sdk sets data-slot="button" on a link it hosts, and takes a disabled link out of the tab order.
    part: 'BreadcrumbLink',
    selector: '[t0BreadcrumbLink]',
    role: 'link',
    name: 'Docs',
    slot: 'button',
    attributes: {
      href: '/docs',
      'aria-disabled': disabled ? 'true' : null,
      tabindex: disabled ? '-1' : null,
    },
    ...classes('link', userClass),
  },
  {
    part: 'BreadcrumbPage',
    selector: '[t0BreadcrumbPage]',
    role: 'link',
    name: 'Breadcrumb',
    slot: 'breadcrumb-page',
    attributes: { 'aria-current': 'page', 'aria-disabled': 'true', tabindex: null },
    ...classes('page', userClass),
  },
  { part: 'BreadcrumbSeparator', selector: '[t0BreadcrumbSeparator]', count: 2 },
  {
    part: 'BreadcrumbSeparator',
    selector: '[t0BreadcrumbItem]:first-child + [t0BreadcrumbSeparator]',
    slot: 'breadcrumb-separator',
    attributes: { 'aria-hidden': 'true', role: 'presentation' },
    ...classes('separator', userClass),
  },
  // An empty separator draws the chevron, and one with content draws only that content.
  {
    part: 'BreadcrumbSeparator chevron',
    selector: '[t0BreadcrumbSeparator] > svg.lucide-chevron-right.rtl\\:-scale-x-100',
    count: separator === 'custom' ? 0 : 2,
  },
  { part: 'BreadcrumbSeparator content', selector: '[t0BreadcrumbSeparator] > b', count: separator === 'custom' ? 2 : 0 },
  {
    part: 'BreadcrumbEllipsis',
    selector: '[t0BreadcrumbEllipsis]',
    slot: 'breadcrumb-ellipsis',
    attributes: { 'aria-hidden': 'true', role: 'presentation' },
    ...classes('ellipsis', userClass),
  },
  { part: 'BreadcrumbEllipsis icon', selector: '[t0BreadcrumbEllipsis] > svg.lucide-ellipsis', attributes: { 'aria-hidden': 'true' } },
  { part: 'BreadcrumbEllipsis text', selector: '[t0BreadcrumbEllipsis] > span.sr-only' },
];

const check = (list: readonly unknown[]) => checkVariants({ component: 'breadcrumb', axes, imports: list, template, parts });

describe('Breadcrumb rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check(imports));
  });

  it('catches a broken class binding: a BreadcrumbList that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(BreadcrumbList, withHost('[class]', undefined));
    catches(task, await check(swap(imports, BreadcrumbList, Broken)), /BreadcrumbList \[userClass=unset, .*lacks the class text-muted-foreground/);
  });

  it('catches a broken landmark: a Breadcrumb that does not name its nav', async ({ task }) => {
    const Broken = forkPart(Breadcrumb, withHost('aria-label', undefined));
    catches(task, await check(swap(imports, Breadcrumb, Broken)), /Breadcrumb \[.*its accessible name is not breadcrumb/);
  });

  it('catches a broken current page: a BreadcrumbPage that does not write `aria-current`', async ({ task }) => {
    const Broken = forkPart(BreadcrumbPage, withHost('aria-current', undefined));
    catches(task, await check(swap(imports, BreadcrumbPage, Broken)), /BreadcrumbPage \[.*aria-current is null, expected "page"/);
  });

  it('catches a broken current page: a BreadcrumbPage that loses its role', async ({ task }) => {
    const Broken = forkPart(BreadcrumbPage, withHost('role', undefined));
    catches(task, await check(swap(imports, BreadcrumbPage, Broken)), /BreadcrumbPage \[.*does not have the role link/);
  });

  it('catches a broken link: a BreadcrumbLink that does not compose the ui-sdk Button', async ({ task }) => {
    const Broken = forkPart(BreadcrumbLink, withoutHostDirective(ButtonPrimitive));
    catches(task, await check(swap(imports, BreadcrumbLink, Broken)), /BreadcrumbLink \[.*data-slot is null, expected "button"/);
  });

  it('catches a broken separator: a BreadcrumbSeparator read aloud between the links', async ({ task }) => {
    const Broken = forkPart(BreadcrumbSeparator, withHost('aria-hidden', undefined));
    catches(task, await check(swap(imports, BreadcrumbSeparator, Broken)), /BreadcrumbSeparator \[.*aria-hidden is null, expected "true"/);
  });

  it('catches a broken separator: a BreadcrumbSeparator that draws its chevron beside its own content', async ({ task }) => {
    const Broken = forkPart(
      BreadcrumbSeparator,
      withTemplate(() => `<ng-content /><svg lucideChevronRight class="rtl:-scale-x-100" />`),
    );
    catches(task, await check(swap(imports, BreadcrumbSeparator, Broken)), /separator=custom\]: 2 elements match .*expected 0/);
  });
});
