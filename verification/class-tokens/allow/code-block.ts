import type { Allow, Mutation } from '../model';

const FILE = 'projects/registry/src/ui/code-block/code-block.ts';
const WHY =
  "shadcn's class for the fade at the edge of code that scrolls. The `scroll-fade` utilities are not in this repo's stylesheets yet, so the token compiles to nothing until they are added. Remove this entry then.";

export const allow: readonly Allow[] = [
  { file: FILE, token: 'scroll-fade-x', why: WHY },
  { file: FILE, token: 'data-wrap:scroll-fade-y', why: WHY },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the class that lays a CodeBlock out as a column is a token that compiles to nothing',
    file: FILE,
    find: 'relative flex w-full min-w-0 flex-col overflow-hidden',
    replace: 'relative flex w-full min-w-0 flex-column overflow-hidden',
  },
  {
    name: 'the text of a CodeBlockFooter names a color the theme does not have',
    file: FILE,
    find: 'px-3 pb-3 text-muted-foreground',
    replace: 'px-3 pb-3 text-muted-foregound',
  },
];
