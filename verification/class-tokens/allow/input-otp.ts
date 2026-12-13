import type { Mutation } from '../model';
import { UI_DIR } from '../../ui-dir';

const FILE = `${UI_DIR}/input-otp/input-otp.ts`;

export const mutations: readonly Mutation[] = [
  {
    name: 'the caret of an OTPInputSlot blinks with an animation the stylesheet does not have',
    file: FILE,
    find: 'h-4 w-px animate-caret-blink bg-foreground',
    replace: 'h-4 w-px animate-caret-blinks bg-foreground',
  },
  {
    name: 'the active OTPInputSlot is styled from a variant that compiles to nothing',
    file: FILE,
    find: 'data-active:z-10',
    replace: 'data-active:z-ten',
  },
];
