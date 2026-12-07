import type { Mutation } from '../model';

const FILE = 'projects/registry/src/ui/combobox/combobox.ts';

export const mutations: readonly Mutation[] = [
  {
    name: 'the surface of the ComboboxContent is a token the theme does not have',
    file: FILE,
    find: 'rounded-lg bg-popover text-popover-foreground',
    replace: 'rounded-lg bg-popver text-popover-foreground',
  },
  {
    name: "the ComboboxList hides its scrollbar with shadcn's `no-scrollbar`, which the theme does not define",
    file: FILE,
    find: '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
    replace: 'no-scrollbar',
  },
];
