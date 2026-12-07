import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'bubble/bubble.ts';
const VARIANTS = ['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive'];

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Bubble', {
      children: [part(FILE, 'BubbleContent'), part(FILE, 'BubbleReactions')],
    }),
    on: ANYWHERE,
  },
];

// A Bubble has one `data-variant`, so no two of the variant classes on its content apply together.
export const impossible: readonly (readonly string[])[] = VARIANTS.flatMap((first, at) =>
  VARIANTS.slice(at + 1).map((second) => [`data-[variant=${first}]`, `data-[variant=${second}]`]),
);

export const mutations: readonly Mutation[] = [
  {
    name: "the destructive Bubble draws its text in shadcn's plain --destructive",
    file: FILE,
    find: 'bubble:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] ',
    replace: 'bubble:text-destructive ',
    expect: 'NEW',
  },
  {
    name: 'the muted Bubble draws its text in --muted-foreground at 70% opacity',
    file: FILE,
    find: "'group-data-[variant=muted]/bubble:bg-muted ",
    replace:
      "'group-data-[variant=muted]/bubble:bg-muted group-data-[variant=muted]/bubble:text-muted-foreground/70 ",
    expect: 'NEW',
  },
  {
    name: "the tinted Bubble takes shadcn's relative color, which the check cannot read",
    file: FILE,
    find: "'group-data-[variant=tinted]/bubble:bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))] ",
    replace: "'group-data-[variant=tinted]/bubble:bg-[oklch(from_var(--primary)_0.93_calc(c*0.4)_h)] ",
    expect: 'OUT OF STEP',
  },
  {
    name: "the default Bubble colors its content from the Bubble, as shadcn's `*:` classes do",
    file: FILE,
    find: 'data-[variant=ghost]:border-none',
    replace: 'data-[variant=ghost]:border-none *:data-[slot=bubble-content]:bg-primary',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'eb8c2d3333d7', commit: 'c69aa1a' };
