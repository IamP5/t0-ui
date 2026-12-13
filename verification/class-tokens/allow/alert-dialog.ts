import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/alert-dialog/alert-dialog.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the tint of the AlertDialogFooter is a token the theme does not have',
    file: FILE,
    find: 'rounded-b-xl border-t bg-muted/50 p-4',
    replace: 'rounded-b-xl border-t bg-mutd/50 p-4',
  },
];
