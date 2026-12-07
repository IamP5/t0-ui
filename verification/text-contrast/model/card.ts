import { PAGE, part, type Confirmed, type Mutation, type Root } from '../model';
import { BUTTON } from './button';

const FILE = 'card/card.ts';

export const roots: readonly Root[] = [
  {
    ...part(FILE, 'Card', {
      // The demos put buttons in the tinted footer, so buttons are measured there too.
      children: [part(FILE, 'CardDescription'), part(FILE, 'CardFooter', { children: [BUTTON] })],
    }),
    on: [PAGE],
  },
];

export const mutations: readonly Mutation[] = [
  {
    name: 'CardDescription text at 80% opacity',
    file: FILE,
    find: "override('text-sm text-muted-foreground', this.userClass())",
    replace: "override('text-sm text-muted-foreground/80', this.userClass())",
    expect: 'NEW',
  },
  {
    name: 'a new part CardEyebrow sets text-primary and is not in the model',
    file: FILE,
    find: "@Directive({\n  selector: '[t0CardTitle]',",
    replace:
      "@Directive({ selector: '[t0CardEyebrow]' })\nexport class CardEyebrow {\n  protected readonly classes = computed(() => cn('text-xs text-primary'));\n}\n\n@Directive({\n  selector: '[t0CardTitle]',",
    expect: 'OUT OF STEP',
  },
];

export const confirmed: Confirmed = { fingerprint: 'bb8d7667def6', commit: '7b4683f' };
