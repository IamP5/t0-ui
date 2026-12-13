import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/message-scroller/message-scroller.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the MessageScrollerButton centers on an inset the scale does not have',
    file: FILE,
    find: "'absolute inset-s-1/2",
    replace: "'absolute inset-s-half",
  },
];
