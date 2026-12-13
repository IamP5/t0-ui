import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/combobox/combobox.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the surface of the ComboboxContent is a token the theme does not have',
    file: FILE,
    find: 'rounded-lg bg-popover text-popover-foreground',
    replace: 'rounded-lg bg-popver text-popover-foreground',
  },
];
