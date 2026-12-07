// K3 for marker. Property: for every combination of variant, of an icon or none, and of a user
// class on each part, the three parts render with their data-slot, the root says its variant in
// `data-variant`, the icon is hidden from assistive technology, and each part has the classes of
// shadcn's style-nova rules with the user class on top of the class it replaces.
// Harm when it breaks: a separator that draws no rule, or a content the root's own selector
// (`group-data-[variant=separator]/marker:`) no longer centers, or an icon read aloud as noise.
import { attrs, forkPart, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Marker, MarkerContent, MarkerIcon, type MarkerVariant } from './marker';

const imports = [Marker, MarkerIcon, MarkerContent];

// `allOf` stops compiling when markerVariants gains or loses a value, so the product stays full.
const axes = {
  variant: [undefined, ...allOf<MarkerVariant>()(['default', 'separator', 'border'])],
  icon: [false, true],
  markerClass: [undefined, 'gap-4'],
  iconClass: [undefined, 'size-6'],
  contentClass: [undefined, 'min-w-8'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ variant, icon, markerClass, iconClass, contentClass }: Inputs) => `
  <div t0Marker ${attrs({ variant, class: markerClass })}>
    ${icon ? `<span t0MarkerIcon ${attrs({ class: iconClass })}>*</span>` : ''}
    <span t0MarkerContent ${attrs({ class: contentClass })}>Switched to a new branch</span>
  </div>`;

// Written from the .cn-marker* rules of shadcn's style-nova.css, not read from the component.
const MARKER =
  "group/marker relative flex w-full items-center text-sm text-muted-foreground [a]:hover:text-foreground [a]:underline-offset-3 [a]:underline [&_svg:not([class*='size-'])]:size-4 min-h-4 text-left";
// shadcn draws each rule as `h-px bg-border`. K1 cannot model a background on a pseudo-element, so
// the rule is a top border in the same color: marker.meta.json records the difference.
const SEPARATOR =
  'before:border-t before:min-w-0 before:flex-1 before:border-border after:border-t after:min-w-0 after:flex-1 after:border-border before:mr-1 after:ml-1';
const BORDER = 'border-b border-border pb-2';
const VARIANT: Record<MarkerVariant, { has: string[]; lacks: string[] }> = {
  default: { has: [], lacks: ['before:border-t', 'border-b'] },
  separator: { has: SEPARATOR.split(' '), lacks: ['border-b', 'pb-2'] },
  border: { has: BORDER.split(' '), lacks: ['before:border-t', 'after:border-t'] },
};

const parts = ({ variant = 'default', icon, markerClass, iconClass, contentClass }: Inputs): PartContract[] => [
  {
    // A div has no role of its own, and the Marker sets none.
    part: 'Marker',
    selector: '[t0Marker]',
    slot: 'marker',
    attributes: { 'data-variant': variant, role: null },
    classes: [...MARKER.split(' '), ...VARIANT[variant].has, markerClass ?? 'gap-2'],
    absent: [...VARIANT[variant].lacks, ...(markerClass ? ['gap-2'] : [])],
  },
  {
    part: 'MarkerIcon',
    selector: '[t0MarkerIcon]',
    count: icon ? 1 : 0,
    slot: 'marker-icon',
    attributes: { 'aria-hidden': 'true' },
    classes: ['shrink-0', "[&_svg:not([class*='size-'])]:size-4", iconClass ?? 'size-4'],
    absent: iconClass ? ['size-4'] : [],
  },
  {
    part: 'MarkerContent',
    selector: '[t0MarkerContent]',
    slot: 'marker-content',
    classes: [
      'wrap-break-word',
      'group-data-[variant=separator]/marker:flex-none',
      'group-data-[variant=separator]/marker:text-center',
      '*:[a]:hover:text-foreground',
      '*:[a]:underline',
      '*:[a]:underline-offset-3',
      contentClass ?? 'min-w-0',
    ],
    absent: contentClass ? ['min-w-0'] : [],
  },
];

describe('Marker rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'marker', axes, imports, template, parts }));
  });

  it('catches a broken variant: a Marker that does not say its variant, so the content is not centered', async ({ task }) => {
    const Broken = forkPart(Marker, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({ component: 'marker', axes, imports: swap(imports, Marker, Broken), template, parts });
    catches(task, result, /Marker \[variant=separator, .*data-variant is null, expected "separator"/);
  });

  it('catches a broken class binding: a Marker that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Marker, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'marker', axes, imports: swap(imports, Marker, Broken), template, parts });
    catches(task, result, /Marker \[variant=separator, .*lacks the class before:border-border/);
  });

  it('catches a broken icon: a MarkerIcon that a screen reader reads', async ({ task }) => {
    const Broken = forkPart(MarkerIcon, withHost('aria-hidden', undefined));
    const result = await checkVariants({
      component: 'marker',
      axes,
      imports: swap(imports, MarkerIcon, Broken),
      template,
      parts,
    });
    catches(task, result, /MarkerIcon \[.*aria-hidden is null, expected "true"/);
  });

  it('catches a broken slot: a MarkerContent with no data-slot', async ({ task }) => {
    const Broken = forkPart(MarkerContent, withHost('data-slot', undefined));
    const result = await checkVariants({
      component: 'marker',
      axes,
      imports: swap(imports, MarkerContent, Broken),
      template,
      parts,
    });
    catches(task, result, /MarkerContent \[.*data-slot is null, expected "marker-content"/);
  });
});
