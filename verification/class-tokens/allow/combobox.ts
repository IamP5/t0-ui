import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/combobox/combobox.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the surface of the ComboboxContent is a token the theme does not have',
    file: FILE,
    find: "'bg-popover text-popover-foreground motion-presence",
    replace: "'bg-popver text-popover-foreground motion-presence",
  },
];
