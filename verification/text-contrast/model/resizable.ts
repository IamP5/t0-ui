import { type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'resizable/resizable.ts';

export const roots: readonly Root[] = [];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'ResizableHandle', member: 'classes', why: 'a 1px line and its focus ring' },
  { file: FILE, cls: 'ResizableHandle', member: 'gripClasses', why: 'the grip, a 4px bar on the line' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the grip loses its colors, so the noText entry excuses nothing',
    file: FILE,
    find:
      'bg-border h-6 w-1 rounded-lg z-10 flex shrink-0 motion-effects group-data-hovering/resizable-handle:bg-ring group-data-dragging/resizable-handle:bg-ring group-focus-visible/resizable-handle:bg-ring',
    replace: 'h-6 w-1 rounded-lg z-10 flex shrink-0 motion-effects',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '685a6887bf25', commit: '78aae6a' };
