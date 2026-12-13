import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/carousel/carousel.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the row of slides pulls back by a margin the scale does not have',
    file: FILE,
    find: "'flex group-data-[orientation=horizontal]/carousel:-ms-4",
    replace: "'flex group-data-[orientation=horizontal]/carousel:-ms-gap",
  },
  {
    name: 'a CarouselItem names a flex basis that compiles to nothing',
    file: FILE,
    find: "'min-w-0 shrink-0 grow-0 basis-full",
    replace: "'min-w-0 shrink-0 grow-0 basis-whole",
  },
];
