import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/alert-dialog/alert-dialog.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the tint of the AlertDialogFooter is a token the theme does not have',
    file: FILE,
    find: 'bg-muted/50 -mx-4 -mb-4 rounded-b-xl border-t p-4',
    replace: 'bg-mutd/50 -mx-4 -mb-4 rounded-b-xl border-t p-4',
  },
];
