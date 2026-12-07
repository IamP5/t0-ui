// K3 for alert. Property: for every combination of variant and of a user class on each part, the
// four parts render with their data-slot, the classes of shadcn's style-nova rules for that
// variant, and the user class on top of the class it replaces.
// Harm when it breaks: a destructive alert that reads as a neutral one, or a title, description or
// action the alert's own selectors (`*:data-[slot=alert-description]`, `has-data-[slot=alert-action]`)
// no longer find, so the description keeps the muted color and the text runs under the action.
import { attrs, forkPart, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Alert, AlertAction, AlertDescription, AlertTitle, type AlertVariant } from './alert';

const imports = [Alert, AlertTitle, AlertDescription, AlertAction];

// `allOf` stops compiling when alertVariants gains or loses a value, so the product stays full.
const axes = {
  variant: [undefined, ...allOf<AlertVariant>()(['default', 'destructive'])],
  alertClass: [undefined, 'px-9'],
  titleClass: [undefined, 'font-bold'],
  descriptionClass: [undefined, 'text-xs'],
  actionClass: [undefined, 'top-4'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ variant, alertClass, titleClass, descriptionClass, actionClass }: Inputs) => `
  <div t0Alert ${attrs({ variant, class: alertClass })}>
    <div t0AlertTitle ${attrs({ class: titleClass })}>Payment failed</div>
    <div t0AlertDescription ${attrs({ class: descriptionClass })}>Check the card number.</div>
    <div t0AlertAction ${attrs({ class: actionClass })}>Later</div>
  </div>`;

// Written from the .cn-alert* rules of shadcn's style-nova.css, not read from the component.
const ALERT =
  "group/alert relative grid w-full gap-0.5 rounded-lg border py-2 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4";
const ACTION_PADDING = 'has-data-[slot=alert-action]:pr-18';
const VARIANT: Record<AlertVariant, { has: string; lacks: string[] }> = {
  default: { has: 'bg-card text-card-foreground', lacks: ['text-destructive'] },
  destructive: {
    has: 'bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90',
    lacks: ['text-card-foreground'],
  },
};
const LINKS = '[&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground';

const parts = ({ variant = 'default', alertClass, titleClass, descriptionClass, actionClass }: Inputs): PartContract[] => [
  {
    // The alert role takes no name from its content, so the contract gives none.
    part: 'Alert',
    selector: '[t0Alert]',
    role: 'alert',
    slot: 'alert',
    // A padding of the consumer replaces the padding the alert takes beside an action too.
    classes: [...ALERT.split(' ').filter((token) => !alertClass || token !== ACTION_PADDING), ...VARIANT[variant].has.split(' '), alertClass ?? 'px-2.5'],
    absent: [...VARIANT[variant].lacks, ...(alertClass ? ['px-2.5', ACTION_PADDING] : [])],
  },
  {
    part: 'AlertTitle',
    selector: '[t0AlertTitle]',
    slot: 'alert-title',
    classes: ['group-has-[>svg]/alert:col-start-2', ...LINKS.split(' '), titleClass ?? 'font-medium'],
    absent: titleClass ? ['font-medium'] : [],
  },
  {
    part: 'AlertDescription',
    selector: '[t0AlertDescription]',
    slot: 'alert-description',
    classes: [
      'text-balance',
      'text-muted-foreground',
      'md:text-pretty',
      '[&_p:not(:last-child)]:mb-4',
      ...LINKS.split(' '),
      descriptionClass ?? 'text-sm',
    ],
    absent: descriptionClass ? ['text-sm'] : [],
  },
  {
    part: 'AlertAction',
    selector: '[t0AlertAction]',
    slot: 'alert-action',
    classes: ['absolute', 'right-2', actionClass ?? 'top-2'],
    absent: actionClass ? ['top-2'] : [],
  },
];

describe('Alert rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'alert', axes, imports, template, parts }));
  });

  it('catches a broken class binding: an Alert that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Alert, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'alert', axes, imports: swap(imports, Alert, Broken), template, parts });
    catches(task, result, /Alert \[variant=destructive, .*lacks the class text-destructive/);
  });

  it('catches a broken role: an Alert a screen reader does not announce', async ({ task }) => {
    const Broken = forkPart(Alert, withHost('role', undefined));
    const result = await checkVariants({ component: 'alert', axes, imports: swap(imports, Alert, Broken), template, parts });
    catches(task, result, /Alert \[.*does not have the role alert/);
  });

  it('catches a broken slot: an AlertDescription the destructive Alert cannot find', async ({ task }) => {
    const Broken = forkPart(AlertDescription, withHost('data-slot', undefined));
    const result = await checkVariants({
      component: 'alert',
      axes,
      imports: swap(imports, AlertDescription, Broken),
      template,
      parts,
    });
    catches(task, result, /AlertDescription \[variant=destructive, .*data-slot is null, expected "alert-description"/);
  });

  it('catches a broken slot: an AlertAction the Alert leaves no room for', async ({ task }) => {
    const Broken = forkPart(AlertAction, withHost('data-slot', undefined));
    const result = await checkVariants({
      component: 'alert',
      axes,
      imports: swap(imports, AlertAction, Broken),
      template,
      parts,
    });
    catches(task, result, /AlertAction \[.*data-slot is null, expected "alert-action"/);
  });
});
