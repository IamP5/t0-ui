import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

const FILE = 'bubble/bubble.ts';

// The Bubble writes each variant's colors for the child with data-slot="bubble-content", and its
// host writes `data-variant` from the same input, so the check measures the content once for each
// variant. The content's `data-[slot=button]:` classes are a state of the content itself.
export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Bubble', {
      children: [part(FILE, 'BubbleContent'), part(FILE, 'BubbleReactions')],
    }),
    on: ANYWHERE,
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: "the destructive Bubble draws its text in shadcn's plain --destructive",
    file: FILE,
    find: '*:data-[slot=bubble-content]:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] ',
    replace: '*:data-[slot=bubble-content]:text-destructive ',
    expect: 'NEW',
  },
  {
    name: 'a destructive content that is a ui-sdk button draws its text in plain --destructive',
    file: FILE,
    find: 'data-[slot=button]:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] ',
    replace: 'data-[slot=button]:text-destructive ',
    expect: 'NEW',
  },
  {
    name: 'the muted Bubble draws its text in --muted-foreground at 70% opacity',
    file: FILE,
    find: "'*:data-[slot=bubble-content]:bg-muted ",
    replace:
      "'*:data-[slot=bubble-content]:bg-muted *:data-[slot=bubble-content]:text-muted-foreground/70 ",
    expect: 'NEW',
  },
  {
    name: 'the tinted Bubble in light mode takes the lightness of the dark one',
    file: FILE,
    find: "'*:data-[slot=bubble-content]:bg-[oklch(from_var(--primary)_0.93_calc(c*0.4)_h)] ",
    replace: "'*:data-[slot=bubble-content]:bg-[oklch(from_var(--primary)_0.3_calc(c*0.4)_h)] ",
    expect: 'NEW',
  },
  {
    name: 'the BubbleContent takes another data-slot, so no class of the Bubble reaches it',
    file: FILE,
    find: "host: { 'data-slot': 'bubble-content', ",
    replace: "host: { 'data-slot': 'bubble-body', ",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '2b8174132583', commit: '55511186' };
