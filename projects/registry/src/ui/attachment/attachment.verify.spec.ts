// K3 for attachment. Property: for every combination of state, size, orientation, media variant,
// progress value,
// button variant and size, host element, disabled and a user class, each part renders with its
// data-slot, the attributes the parts inside are styled from, its role and name or none, the
// classes of that combination, and the user class on top.
// Harm when it breaks: a failed upload that draws as a finished one, a vertical attachment that
// lays out as a row, an image that stays dimmed, or a remove button an agent cannot find or press.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';
import { attrs, forkPart, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentTitle,
  AttachmentTrigger,
  type AttachmentMediaVariant,
  type AttachmentOrientation,
  type AttachmentSize,
  type AttachmentState,
} from './attachment';
import { scaled } from '../../../testing/timeouts';

const tokens = (classes: string) => classes.split(' ').filter(Boolean);

// The classes of shadcn's attachment.tsx with the .cn-attachment* rules of style-nova.css written
// inline, and the two differences attachment.meta.json records.
const ROOT_BASE =
  'group/attachment relative flex w-fit max-w-full min-w-0 shrink-0 flex-wrap rounded-xl border bg-card text-card-foreground transition-colors focus-within:ring-1 focus-within:ring-ring/50 has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed';
const SIZE: Record<AttachmentSize, { has: string; lacks: string }> = {
  default: {
    has: 'gap-2 text-sm has-data-[slot=attachment-content]:px-2.5 has-data-[slot=attachment-content]:py-2 has-data-[slot=attachment-media]:p-2',
    lacks: 'gap-2.5 gap-1.5 text-xs rounded-lg',
  },
  sm: {
    has: 'gap-2.5 text-xs has-data-[slot=attachment-content]:px-2 has-data-[slot=attachment-content]:py-1.5 has-data-[slot=attachment-media]:p-1.5',
    lacks: 'gap-2 gap-1.5 text-sm rounded-lg',
  },
  xs: {
    has: 'gap-1.5 rounded-lg text-xs has-data-[slot=attachment-content]:px-1.5 has-data-[slot=attachment-content]:py-1 has-data-[slot=attachment-media]:p-1',
    // The radius of the smallest size replaces the one of the base.
    lacks: 'gap-2 gap-2.5 text-sm rounded-xl',
  },
};
const ORIENTATION: Record<AttachmentOrientation, { has: string; lacks: string }> = {
  // Each orientation replaces one size of the base: the row its least width, the column its width.
  horizontal: { has: 'min-w-40 items-center', lacks: 'min-w-0 w-24 flex-col has-data-[slot=attachment-content]:w-30' },
  vertical: { has: 'w-24 flex-col has-data-[slot=attachment-content]:w-30', lacks: 'w-fit min-w-40 items-center' },
};

// `allOf` stops compiling when a union gains or loses a value, so the product stays full.
const rootAxes = {
  state: [undefined, ...allOf<AttachmentState>()(['idle', 'uploading', 'processing', 'error', 'done'])],
  size: [undefined, ...allOf<AttachmentSize>()(['default', 'sm', 'xs'])],
  orientation: [undefined, ...allOf<AttachmentOrientation>()(['horizontal', 'vertical'])],
  userClass: [undefined, 'gap-9 rounded-none'],
} as const;
type RootInputs = Combination<typeof rootAxes>;

const rootTemplate = ({ state, size, orientation, userClass }: RootInputs) =>
  `<div t0Attachment ${attrs({ state, size, orientation, class: userClass })}>report.pdf</div>`;

const rootParts = ({
  state = 'done',
  size = 'default',
  orientation = 'horizontal',
  userClass,
}: RootInputs): PartContract[] => {
  const user = tokens(userClass ?? '');
  const lacks = [
    ...tokens(SIZE[size].lacks),
    ...tokens(ORIENTATION[orientation].lacks),
    ...(userClass ? ['gap-2', 'gap-2.5', 'gap-1.5', 'rounded-xl', 'rounded-lg'] : []),
  ];
  return [
    {
      part: 'Attachment',
      selector: '[t0Attachment]',
      slot: 'attachment',
      // shadcn's attachment.tsx writes no role on the attachment.
      attributes: { 'data-state': state, 'data-size': size, 'data-orientation': orientation, role: null },
      classes: [
        ...[...tokens(ROOT_BASE), ...tokens(SIZE[size].has), ...tokens(ORIENTATION[orientation].has)].filter(
          (token) => !lacks.includes(token),
        ),
        ...user,
      ],
      absent: lacks,
    },
  ];
};

const checkRoot = (imports: readonly unknown[]) =>
  checkVariants({ component: 'attachment', axes: rootAxes, imports, template: rootTemplate, parts: rootParts });

const MEDIA_BASE =
  "relative flex aspect-square w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-foreground group-data-[orientation=vertical]/attachment:w-full group-data-[size=sm]/attachment:w-8 group-data-[size=xs]/attachment:w-7 group-data-[size=xs]/attachment:rounded-md group-data-[state=error]/attachment:bg-destructive/10 group-data-[state=error]/attachment:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] group-data-[orientation=vertical]/attachment:*:data-[slot=spinner]:size-6! [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 group-data-[orientation=vertical]/attachment:[&_svg:not([class*='size-'])]:size-6 group-data-[size=xs]/attachment:[&_svg:not([class*='size-'])]:size-3.5";
const MEDIA_IMAGE =
  'opacity-60 group-data-[state=done]/attachment:opacity-100 group-data-[state=idle]/attachment:opacity-100 *:[img]:aspect-square *:[img]:w-full *:[img]:object-cover';

const PLAIN = {
  AttachmentGroup: {
    slot: 'attachment-group',
    classes:
      'flex min-w-0 scroll-fade-x snap-x snap-mandatory scroll-px-1 scrollbar-none gap-3 overflow-x-auto overscroll-x-contain py-1 *:data-[slot=attachment]:flex-none *:data-[slot=attachment]:snap-start',
    replaced: ['gap-3'],
  },
  AttachmentContent: {
    slot: 'attachment-content',
    classes: 'max-w-full min-w-0 flex-1 leading-tight group-data-[orientation=vertical]/attachment:px-1',
    replaced: ['max-w-full'],
  },
  AttachmentTitle: {
    slot: 'attachment-title',
    classes:
      'block max-w-full min-w-0 truncate font-medium group-data-[state=processing]/attachment:shimmer group-data-[state=uploading]/attachment:shimmer',
    replaced: ['max-w-full'],
  },
  AttachmentDescription: {
    slot: 'attachment-description',
    classes:
      'mt-0.5 block max-w-full min-w-0 truncate text-xs text-muted-foreground group-data-[state=error]/attachment:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
    replaced: ['max-w-full'],
  },
  AttachmentActions: {
    slot: 'attachment-actions',
    classes:
      'relative z-20 flex shrink-0 items-center group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:top-3 group-data-[orientation=vertical]/attachment:end-3 group-data-[orientation=vertical]/attachment:gap-1',
    replaced: ['group-data-[orientation=vertical]/attachment:gap-1'],
  },
} as const;
type Plain = keyof typeof PLAIN;

// The user class goes on every part at once: each part merges it on its own, so crossing the
// parts with each other would render nothing new.
const insideAxes = {
  media: [undefined, ...allOf<AttachmentMediaVariant>()(['icon', 'image'])],
  userClass: [undefined, 'max-w-xs gap-9'],
} as const;
type InsideInputs = Combination<typeof insideAxes>;

const insideTemplate = ({ media, userClass }: InsideInputs) => {
  const user = attrs({ class: userClass });
  return `
    <div t0AttachmentGroup ${user}>
      <div t0Attachment>
        <div t0AttachmentMedia ${attrs({ variant: media })} ${user}></div>
        <div t0AttachmentContent ${user}>
          <span t0AttachmentTitle ${user}>report.pdf</span>
          <span t0AttachmentDescription ${user}>PDF · 2 MB</span>
        </div>
        <div t0AttachmentActions ${user}>Actions</div>
      </div>
    </div>`;
};

const plain = (part: Plain, userClass: InsideInputs['userClass']): PartContract => {
  const { slot, classes, replaced } = PLAIN[part];
  return {
    part,
    selector: `[t0${part}]`,
    slot,
    // shadcn's attachment.tsx writes no role on any part.
    attributes: { role: null },
    classes: userClass
      ? [...tokens(classes).filter((token) => !(replaced as readonly string[]).includes(token)), ...tokens(userClass)]
      : tokens(classes),
    absent: userClass ? replaced : [],
  };
};

const insideParts = ({ media = 'icon', userClass }: InsideInputs): PartContract[] => [
  ...(Object.keys(PLAIN) as Plain[]).map((part) => plain(part, userClass)),
  {
    part: 'AttachmentMedia',
    selector: '[t0AttachmentMedia]',
    slot: 'attachment-media',
    attributes: { 'data-variant': media, role: null },
    classes: [...tokens(MEDIA_BASE), ...(media === 'image' ? tokens(MEDIA_IMAGE) : []), ...tokens(userClass ?? '')],
    absent: media === 'image' ? [] : tokens(MEDIA_IMAGE),
  },
];

const insideImports = [
  Attachment,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
];

const checkInside = (imports: readonly unknown[]) =>
  checkVariants({
    component: 'attachment',
    axes: insideAxes,
    imports,
    template: insideTemplate,
    parts: insideParts,
  });

const actionAxes = {
  host: ['button', 'link'],
  variant: [
    undefined,
    ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link']),
  ],
  size: [
    undefined,
    ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']),
  ],
  disabled: [undefined, true],
  userClass: [undefined, 'rounded-full'],
} as const;
type ActionInputs = Combination<typeof actionAxes>;

const actionTemplate = ({ host, variant, size, disabled, userClass }: ActionInputs) => {
  const inputs = attrs({ variant, size, disabled, class: userClass });
  return host === 'link'
    ? `<a t0AttachmentAction href="/files/report.pdf" aria-label="Download report.pdf" ${inputs}></a>`
    : `<button t0AttachmentAction aria-label="Download report.pdf" ${inputs}></button>`;
};

// A disabled button is natively disabled, and a disabled link says so with aria-disabled.
const disabledAttributes = (
  host: ActionInputs['host'],
  disabled: ActionInputs['disabled'],
): Record<string, string | null> =>
  host === 'link'
    ? {
        href: '/files/report.pdf',
        type: null,
        disabled: null,
        'aria-disabled': disabled ? 'true' : null,
        'data-disabled': disabled ? '' : null,
      }
    : { type: 'button', disabled: disabled ? '' : null, 'data-disabled': disabled ? '' : null };

const actionParts = ({
  host,
  variant = 'ghost',
  size = 'icon-xs',
  disabled,
  userClass,
}: ActionInputs): PartContract[] => [
  {
    part: 'AttachmentAction',
    selector: '[t0AttachmentAction]',
    role: host === 'link' ? 'link' : 'button',
    name: 'Download report.pdf',
    // ui-sdk's Button sets the slot, where shadcn writes `attachment-action`.
    slot: 'button',
    attributes: { 'data-variant': variant, 'data-size': size, ...disabledAttributes(host, disabled) },
    // The expected classes come from t0Button's cva, which button.verify.spec.ts holds to shadcn's.
    classes: tokens(override(buttonVariants({ variant, size }), userClass)),
    absent: [...(variant === 'ghost' ? ['bg-primary'] : []), ...(size === 'icon-xs' ? ['size-8', 'h-8'] : [])],
  },
];

const checkAction = (imports: readonly unknown[]) =>
  checkVariants({
    component: 'attachment',
    axes: actionAxes,
    imports,
    template: actionTemplate,
    parts: actionParts,
  });

const triggerAxes = {
  host: ['button', 'link'],
  disabled: [undefined, true],
  userClass: [undefined, 'inset-2 rounded-xl'],
} as const;
type TriggerInputs = Combination<typeof triggerAxes>;

const triggerTemplate = ({ host, disabled, userClass }: TriggerInputs) => {
  const inputs = attrs({ disabled, class: userClass });
  const trigger =
    host === 'link'
      ? `<a t0AttachmentTrigger href="/files/report.pdf" aria-label="Open report.pdf" ${inputs}></a>`
      : `<button t0AttachmentTrigger aria-label="Open report.pdf" ${inputs}></button>`;
  return `<div t0Attachment><div t0AttachmentContent><span t0AttachmentTitle>report.pdf</span></div>${trigger}</div>`;
};

const triggerParts = ({ host, disabled, userClass }: TriggerInputs): PartContract[] => [
  {
    part: 'AttachmentTrigger',
    selector: '[t0AttachmentTrigger]',
    role: host === 'link' ? 'link' : 'button',
    name: 'Open report.pdf',
    // ui-sdk's Button sets the slot, where shadcn writes `attachment-trigger`.
    slot: 'button',
    attributes: disabledAttributes(host, disabled),
    classes: ['absolute', 'z-10', 'outline-none', ...(userClass ? tokens(userClass) : ['inset-0'])],
    absent: userClass ? ['inset-0'] : [],
  },
];

const triggerImports = [Attachment, AttachmentContent, AttachmentTitle, AttachmentTrigger];

const checkTrigger = (imports: readonly unknown[]) =>
  checkVariants({
    component: 'attachment',
    axes: triggerAxes,
    imports,
    template: triggerTemplate,
    parts: triggerParts,
  });

// Where the bar ends, in percent of the track. A null value has no end, and the bar says so.
const progressAxes = {
  orientation: [undefined, ...allOf<AttachmentOrientation>()(['horizontal', 'vertical'])],
  value: [null, 0, 40, 100],
  userClass: [undefined, 'gap-4'],
} as const;
type ProgressInputs = Combination<typeof progressAxes>;

const progressTemplate = ({ orientation, value, userClass }: ProgressInputs) => `
  <div t0Attachment state="uploading" ${attrs({ orientation })}>
    <div t0AttachmentContent>
      <span t0AttachmentTitle>report.pdf</span>
      <div t0AttachmentProgress aria-label="Upload of report.pdf" ${attrs({ value, class: userClass })}></div>
    </div>
  </div>`;

const progressParts = ({ value, userClass }: ProgressInputs): PartContract[] => [
  {
    part: 'AttachmentProgress',
    selector: '[t0AttachmentProgress]',
    role: 'progressbar',
    name: 'Upload of report.pdf',
    slot: 'progress',
    attributes: { 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': value === null ? null : String(value) },
    classes: [...tokens('mt-0.5 flex min-h-[1lh] max-w-full min-w-0 items-center text-xs text-muted-foreground'), userClass ?? 'gap-2'],
    absent: userClass ? ['gap-2'] : [],
  },
  {
    part: 'the track of AttachmentProgress',
    selector: '[t0AttachmentProgress] > [t0ProgressTrack]',
    slot: 'progress-track',
    classes: ['h-1', 'flex-1', 'overflow-x-hidden'],
  },
  {
    part: 'the bar of AttachmentProgress',
    selector: '[t0AttachmentProgress] > [t0ProgressTrack] > *',
    slot: 'progress-indicator',
    classes: ['motion-morph', 'h-full', 'bg-primary'],
    // Two drivers on one property fight, and this one is not a motion token.
    absent: ['transition-all'],
  },
  {
    part: 'the value of AttachmentProgress',
    selector: '[t0AttachmentProgress] > span',
    slot: 'progress-value',
    classes: ['min-w-[4ch]', 'shrink-0', 'text-end', 'tabular-nums'],
  },
];

const progressImports = [Attachment, AttachmentContent, AttachmentProgress, AttachmentTitle];

const checkProgress = (imports: readonly unknown[]) =>
  checkVariants({
    component: 'attachment',
    axes: progressAxes,
    imports,
    template: progressTemplate,
    parts: progressParts,
  });

describe('Attachment rules', { timeout: scaled(120_000) }, () => {
  it('K3: the attachment holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkRoot([Attachment]));
  });

  it('K3: the parts inside an attachment hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkInside(insideImports));
  });

  it('K3: the action holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkAction([AttachmentAction]));
  });

  it('K3: the progress holds its contract for every value, orientation and user class', async ({ task }) => {
    holds(task, await checkProgress(progressImports));
  });

  it('catches a broken progress: an AttachmentProgress that does not take `value`', async ({ task }) => {
    const Broken = forkPart(AttachmentProgress, (config) => ({
      ...config,
      hostDirectives: config.hostDirectives?.map((entry) =>
        typeof entry === 'function' ? entry : { ...entry, inputs: entry.inputs?.filter((name) => name !== 'value') },
      ),
    }));
    catches(task, await checkProgress(swap(progressImports, AttachmentProgress, Broken)), /AttachmentProgress \[.*value=40.*aria-valuenow is null, expected "40"/);
  });

  it('K3: the trigger holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkTrigger(triggerImports));
  });

  it('catches a broken state attribute: an Attachment that does not write `state` to data-state', async ({ task }) => {
    const Broken = forkPart(Attachment, withHost('[attr.data-state]', undefined));
    catches(task, await checkRoot([Broken]), /Attachment \[state=error, .*data-state is null, expected "error"/);
  });

  it('catches a broken orientation attribute: an Attachment the parts inside cannot tell is vertical', async ({ task }) => {
    const Broken = forkPart(Attachment, withHost('[attr.data-orientation]', undefined));
    catches(
      task,
      await checkRoot([Broken]),
      /Attachment \[.*orientation=vertical, .*data-orientation is null, expected "vertical"/,
    );
  });

  it('catches a broken class binding: an Attachment that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Attachment, withHost('[class]', undefined));
    catches(task, await checkRoot([Broken]), /Attachment \[.*lacks the class bg-card/);
  });

  it('catches a broken variant binding: an AttachmentMedia that does not write `variant` to data-variant', async ({ task }) => {
    const Broken = forkPart(AttachmentMedia, withHost('[attr.data-variant]', undefined));
    catches(
      task,
      await checkInside(swap(insideImports, AttachmentMedia, Broken)),
      /AttachmentMedia \[media=image, .*data-variant is null, expected "image"/,
    );
  });

  it('catches a broken slot: an AttachmentContent the attachment can no longer pad itself for', async ({ task }) => {
    const Broken = forkPart(AttachmentContent, withHost('data-slot', undefined));
    catches(
      task,
      await checkInside(swap(insideImports, AttachmentContent, Broken)),
      /AttachmentContent \[.*data-slot is null, expected "attachment-content"/,
    );
  });

  it('catches a broken disabled input: an AttachmentAction that does not forward `disabled` to the ui-sdk Button', async ({ task }) => {
    const Broken = forkPart(AttachmentAction, withoutInput(ButtonPrimitive, 'disabled'));
    catches(
      task,
      await checkAction([Broken]),
      /AttachmentAction \[host=button, .*disabled=true, .*data-disabled is null, expected ""/,
    );
  });

  it('catches a broken size attribute: an AttachmentAction that does not write `size` to data-size', async ({ task }) => {
    const Broken = forkPart(AttachmentAction, withHost('[attr.data-size]', undefined));
    catches(task, await checkAction([Broken]), /AttachmentAction \[.*data-size is null, expected "icon-xs"/);
  });

  it('catches a broken class binding: an AttachmentTrigger that does not cover the attachment', async ({ task }) => {
    const Broken = forkPart(AttachmentTrigger, withHost('[class]', undefined));
    catches(
      task,
      await checkTrigger(swap(triggerImports, AttachmentTrigger, Broken)),
      /AttachmentTrigger \[.*lacks the class absolute/,
    );
  });
});
