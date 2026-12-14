import type { Allow, Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/attachment/attachment.ts`;

export const allow: readonly Allow[] = [];

export const mutations: readonly Mutation[] = [
  {
    name: 'the class that stacks a vertical Attachment is a token that compiles to nothing',
    file: FILE,
    find: "w-30 flex-col'",
    replace: "w-30 flex-column'",
  },
  {
    name: 'the AttachmentDescription text names a color the theme does not have',
    file: FILE,
    find: 'truncate text-muted-foreground group-data-',
    replace: 'truncate text-muted-foregound group-data-',
  },
];
