import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'json-viewer/json-viewer.ts';
const rows = (member: string) => part(FILE, 'JsonViewerRows', { member });

// A row is a `t0TreeItemLabel`, which has a background under the mouse. The viewer draws no surface.
export const roots: readonly Root[] = [
  {
    ...part('tree-view/tree-view.ts', 'TreeItemLabel', {
      children: [{ ...rows('labelClasses'), children: [rows('keyClasses'), rows('valueClasses'), rows('mutedClasses')] }],
    }),
    on: ANYWHERE,
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'JsonViewerRows', member: 'groupClasses', why: 'its color is the one pixel line beside the rows of an open branch' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'strings in the lightest color of a chart on a light page',
    file: FILE,
    find: "'text-[color:color-mix(in_oklab,var(--chart-4),var(--foreground)_20%)] dark:text-chart-1'",
    replace: "'text-chart-1'",
    expect: 'NEW',
  },
  {
    name: 'null, the brackets and the counts at 60% opacity',
    file: FILE,
    find: "const MUTED = 'text-muted-foreground'",
    replace: "const MUTED = 'text-muted-foreground/60'",
    expect: 'NEW',
  },
];

export const confirmed: Confirmed = { fingerprint: '359f92dc8b8f', commit: 'a332ebd8' };
