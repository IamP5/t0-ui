import type { Mutation } from '../model';

const FILE = 'projects/registry/src/ui/alert-dialog/alert-dialog.ts';

export const mutations: readonly Mutation[] = [
  {
    name: 'the tint of the AlertDialogFooter is a token the theme does not have',
    file: FILE,
    find: 'rounded-b-xl border-t bg-muted/50 p-4',
    replace: 'rounded-b-xl border-t bg-mutd/50 p-4',
  },
];
