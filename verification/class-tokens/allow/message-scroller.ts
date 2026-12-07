import type { Mutation } from '../model';

const FILE = 'projects/registry/src/ui/message-scroller/message-scroller.ts';

export const mutations: readonly Mutation[] = [
  {
    name: "the viewport takes shadcn's one-sided fade, which this stylesheet does not have",
    file: FILE,
    find: 'scroll-fade-y [--scroll-fade-t-size:0px]',
    replace: 'scroll-fade-b',
  },
  {
    name: 'the MessageScrollerButton centers on an inset the scale does not have',
    file: FILE,
    find: "'absolute inset-s-1/2",
    replace: "'absolute inset-s-half",
  },
];
