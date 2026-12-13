import type { Allow, Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/code-block/code-block.ts`;
export const allow: readonly Allow[] = [];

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
