import { ANYWHERE, part, type Confirmed, type Mutation, type NoText, type Root } from '../model';

const FILE = 'input-otp/input-otp.ts';

export const roots: readonly Root[] = [
  {
    // A slot holds one character of the code, in the text color of what the input sits on.
    ...part(FILE, 'OTPInput', { children: [part(FILE, 'OTPInputGroup', { children: [part(FILE, 'OTPInputSlot')] })] }),
    on: ANYWHERE,
  },
];

export const noText: readonly NoText[] = [
  { file: FILE, cls: 'OTPInputSlot', member: 'caretLineClasses', why: 'the caret is a one pixel line that holds nothing' },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'the slot draws its character in the color of its dark surface',
    file: FILE,
    find: 'border-input text-sm transition-all',
    replace: 'border-input text-sm text-input transition-all',
    expect: 'NEW',
  },
  {
    name: 'the caret line names a background that is not a theme token',
    file: FILE,
    find: 'animate-caret-blink bg-foreground',
    replace: 'animate-caret-blink bg-caret',
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: '9dfb5b8956a3', commit: '10ffbac' };
