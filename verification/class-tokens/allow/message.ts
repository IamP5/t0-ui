import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/message/message.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the class that turns a Message at the end around is a token that compiles to nothing',
    file: FILE,
    find: 'data-[align=end]:flex-row-reverse',
    replace: 'data-[align=end]:flex-row-reversed',
  },
  {
    name: 'the MessageFooter text names a color the theme does not have',
    file: FILE,
    find: 'text-muted-foreground px-3 group-has-data-[variant=ghost]/message:px-0 flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end',
    replace: 'text-muted-foregound px-3 group-has-data-[variant=ghost]/message:px-0 flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end',
  },
];
