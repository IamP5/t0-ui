import type { Allow, Mutation } from '../model';

const FILE = 'projects/registry/src/ui/trace/trace.ts';

export const allow: readonly Allow[] = [
  {
    file: FILE,
    token: 'data-[status=running]:*:data-[slot=trace-title]:shimmer',
    why: "shadcn's class for the title of a running line. The `shimmer` utility is not in this repo's stylesheets yet, so the token compiles to nothing until it is added. Remove this entry then.",
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the class that lays a Trace out as a column is a token that compiles to nothing',
    file: FILE,
    find: 'flex w-full min-w-0 flex-col gap-2 *:has-',
    replace: 'flex w-full min-w-0 flex-column gap-2 *:has-',
  },
  {
    name: 'the text of a failed TraceLine names a color the theme does not have',
    file: FILE,
    find: 'data-[status=error]:text-destructive data-[status=error]:in-',
    replace: 'data-[status=error]:text-destructiv data-[status=error]:in-',
  },
];
