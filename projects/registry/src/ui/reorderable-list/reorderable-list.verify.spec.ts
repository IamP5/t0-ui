// K3 and K4 for reorderable-list.
//
// K3 property: for every combination of orientation, disabled and user class on the list, of variant,
// size, disabled and user class on an item, and of size and user class on a handle, each part
// renders with its role, name, data-slot, the state attributes of that combination and every class of
// the nova style. Harm: a handle that looks locked and is not, or one that a touch scrolls.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: focus lost when the item under it moves,
// an order the app never got, or an item that stays up after its move ended.
// K4 scope: three items, of which one is disabled, between two buttons, in jsdom, in a vertical list.
// Not covered: the pointer, a row, a grid, right to left and motion, which
// verification/motion/reorderable-list.test.ts covers in a browser.
import { Directive, signal } from '@angular/core';
import { buttonVariants, type ButtonSize } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';
import { ariaSnapshot, explore, press, type Model } from '../../../testing/explore';
import { COMMON, type Invariant } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import {
  allOf,
  checkVariants,
  type Combination,
  type PartContract,
} from '../../../testing/variants';
import { scaled } from '../../../testing/timeouts';
import {
  ReorderableHandle,
  ReorderableItem,
  ReorderableList,
  reorderableItemVariants,
} from './reorderable-list';

const imports = [ReorderableHandle, ReorderableItem, ReorderableList];
const flag = (on: boolean) => (on ? '' : null);

// ---- K3 ----------------------------------------------------------------------------------

const LIST =
  'flex flex-col gap-2 data-[orientation=grid]:grid data-[orientation=horizontal]:flex-row';
const ITEM =
  'group/item relative flex scroll-m-10 items-center bg-background motion-presence motion-fade data-dragging:opacity-0 data-dropping:z-10 data-lifted:z-10 data-lifted:bg-popover data-lifted:shadow-md data-lifted:scale-[calc(1+0.02*var(--motion-intensity)*var(--motion-movement))]';
const HANDLE =
  'cursor-grab touch-none text-muted-foreground active:cursor-grabbing in-data-lifted:bg-muted in-data-lifted:text-foreground';

const template = (list: object, item: object, handle: object) =>
  `<ul t0ReorderableList aria-label="Queue" [order]="['a']" ${attrs({ ...list })}>
    <li t0ReorderableItem value="a" ${attrs({ ...item })}><button t0ReorderableHandle aria-label="Reorder a" ${attrs({ ...handle })}></button></li>
  </ul>`;

const listAxes = {
  orientation: [undefined, 'vertical', 'horizontal', 'grid'],
  disabled: [false, true],
  itemDisabled: [false, true],
  userClass: [undefined, 'flex-wrap gap-4'],
} as const;
type ListInputs = Combination<typeof listAxes>;
const listRule = {
  component: 'reorderable-list',
  axes: listAxes,
  template: ({ orientation, disabled, itemDisabled, userClass }: ListInputs) =>
    template({ orientation, disabled, class: userClass }, { disabled: itemDisabled }, {}),
  parts: ({ orientation, disabled, itemDisabled, userClass }: ListInputs): PartContract[] => {
    const locked = disabled || itemDisabled;
    return [
      {
        part: 'ReorderableList',
        selector: '[data-slot="reorderable-list"]',
        role: 'list',
        name: 'Queue',
        slot: 'reorderable-list',
        attributes: {
          'data-orientation': orientation ?? 'vertical',
          'data-disabled': flag(disabled),
        },
        classes: override(LIST, userClass).split(' '),
        absent: userClass ? ['gap-2'] : [],
      },
      {
        part: 'ReorderableItem',
        selector: '[data-slot="reorderable-list-item"]',
        role: 'listitem',
        slot: 'reorderable-list-item',
        attributes: {
          'data-disabled': flag(locked),
          'data-dragging': null,
          'data-lifted': null,
          'data-instant': null,
        },
      },
      {
        part: 'ReorderableHandle',
        selector: '[data-slot="reorderable-list-handle"]',
        role: 'button',
        name: 'Reorder a',
        slot: 'reorderable-list-handle',
        attributes: {
          type: 'button',
          disabled: null,
          'data-agent-hidden': '',
          'aria-disabled': locked ? 'true' : null,
          'data-disabled': flag(locked),
        },
      },
    ];
  },
};

const itemAxes = {
  variant: [undefined, 'outline', 'default'],
  size: [undefined, 'default', 'sm', 'xs'],
  userClass: [undefined, 'bg-card px-8'],
} as const;
type ItemInputs = Combination<typeof itemAxes>;
const itemRule = {
  component: 'reorderable-list',
  axes: itemAxes,
  template: ({ variant, size, userClass }: ItemInputs) =>
    template({}, { variant, size, class: userClass }, {}),
  parts: ({ variant, size, userClass }: ItemInputs): PartContract[] => [
    {
      part: 'ReorderableItem',
      selector: '[data-slot="reorderable-list-item"]',
      attributes: { 'data-variant': variant ?? 'outline', 'data-size': size ?? 'sm' },
      classes: override(cn(reorderableItemVariants({ variant, size }), ITEM), userClass).split(' '),
      absent: userClass ? ['bg-background'] : [],
    },
  ],
};

const handleAxes = {
  size: [
    undefined,
    ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']),
  ],
  userClass: [undefined, 'h-20 text-foreground'],
} as const;
type HandleInputs = Combination<typeof handleAxes>;
const handleRule = {
  component: 'reorderable-list',
  axes: handleAxes,
  template: ({ size, userClass }: HandleInputs) => template({}, {}, { size, class: userClass }),
  parts: ({ size, userClass }: HandleInputs): PartContract[] => [
    {
      part: 'ReorderableHandle',
      selector: '[data-slot="reorderable-list-handle"]',
      classes: override(
        cn(buttonVariants({ variant: 'ghost', size: size ?? 'icon-sm' }), HANDLE),
        userClass,
      ).split(' '),
      absent: userClass ? ['text-muted-foreground'] : [],
    },
  ],
};

describe('ReorderableList rules: K3', () => {
  it('K3: the list, its item and its handle hold their contract for every combination of inputs', async ({
    task,
  }) => {
    holds(task, await checkVariants({ ...listRule, imports }));
  });

  it('K3: an item holds its contract for every look', async ({ task }) => {
    holds(task, await checkVariants({ ...itemRule, imports }));
  });

  it(
    'K3: a handle holds its contract for every look of a button',
    { timeout: scaled(30_000) },
    async ({ task }) => {
      holds(task, await checkVariants({ ...handleRule, imports }));
    },
  );

  it('catches a broken class binding: a ReorderableList that does not bind its classes to the host', async ({
    task,
  }) => {
    const Broken = forkPart(ReorderableList, withHost('[class]', undefined));
    catches(
      task,
      await checkVariants({ ...listRule, imports: swap(imports, ReorderableList, Broken) }),
      /ReorderableList \[.*lacks the class flex-col/,
    );
  });

  it('catches a broken size: a ReorderableItem that does not say its size', async ({ task }) => {
    const Broken = forkPart(ReorderableItem, withHost('[attr.data-size]', undefined));
    catches(
      task,
      await checkVariants({ ...itemRule, imports: swap(imports, ReorderableItem, Broken) }),
      /data-size is null, expected "sm"/,
    );
  });

  it(
    'catches a broken class binding: a ReorderableHandle that does not bind its classes to the host',
    { timeout: scaled(30_000) },
    async ({ task }) => {
      const Broken = forkPart(ReorderableHandle, withHost('[class]', undefined));
      catches(
        task,
        await checkVariants({ ...handleRule, imports: swap(imports, ReorderableHandle, Broken) }),
        /ReorderableHandle \[.*lacks the class touch-none/,
      );
    },
  );
});

// ---- K4 ----------------------------------------------------------------------------------

/** The app: it owns the order. */
@Directive({ selector: '[songs]', exportAs: 'songs' })
class Songs {
  readonly order = signal(['A', 'B', 'C']);
}

const fixture = `
  <button>Before</button>
  <div songs #app="songs" hidden></div>
  <output>{{ app.order().join('') }}</output>
  <ul t0ReorderableList #list="t0ReorderableList" aria-label="Queue" [(order)]="app.order">
    @for (song of list.items(); track song) {
      <li t0ReorderableItem [value]="song" [disabled]="song === 'B'"><button t0ReorderableHandle [attr.aria-label]="song"></button></li>
    }
  </ul>
  <button>After</button>`;

// The reference model. Tab goes over the handles in the order shown, that of the disabled item too.
// Space or Enter on the handle of an item that is not disabled picks it up. Then the arrow keys move it
// by one, Home and End to an edge, and focus stays on its handle. Space or Enter drops it, and only
// then does the app get the order. Escape puts it back, and so does Tab, which then moves on.
interface State {
  /** What the app holds. */
  readonly own: string;
  /** What the page shows. */
  readonly shown: string;
  readonly up: string | null;
  readonly focus: string;
}
const moveTo = (order: string, key: string, at: number): string => {
  const rest = [...order].filter((other) => other !== key);
  rest.splice(Math.max(0, Math.min(at, rest.length)), 0, key);
  return rest.join('');
};
const tab = (state: State, by: 1 | -1): State => {
  const { own, focus } = state;
  const stops = ['page', 'Before', ...own, 'After'];
  return {
    own,
    shown: own,
    up: null,
    focus: stops.at((stops.indexOf(focus) + by + stops.length) % stops.length)!,
  };
};
const model: Model<State> = {
  initial: { own: 'ABC', shown: 'ABC', up: null, focus: 'page' },
  next: (state, step) => {
    const { own, shown, up, focus } = state;
    switch (step) {
      case 'press Tab':
        return tab(state, 1);
      case 'press Shift+Tab':
        return tab(state, -1);
      case 'press Space':
      case 'press Enter':
        if (up) return { own: shown, shown, up: null, focus };
        return focus === 'A' || focus === 'C' ? { ...state, up: focus } : state;
      case 'press Escape':
        return { own, shown: own, up: null, focus };
      default: {
        if (!up) return state;
        const at = shown.indexOf(up);
        const to = {
          'press ArrowUp': at - 1,
          'press ArrowDown': at + 1,
          'press Home': 0,
          'press End': 2,
        }[step];
        return to === undefined ? state : { ...state, shown: moveTo(shown, up, to) };
      }
    }
  },
  view: (body) => {
    const active = body.ownerDocument.activeElement!;
    const handles = [...body.querySelectorAll('[data-slot="reorderable-list-handle"]')];
    return {
      own: body.querySelector('output')!.textContent!,
      shown: handles.map((handle) => handle.getAttribute('aria-label')).join(''),
      up: body.querySelector('[data-lifted] button')?.getAttribute('aria-label') ?? null,
      focus:
        active === body
          ? 'page'
          : (active.getAttribute('aria-label') ?? active.textContent!.trim()),
    };
  },
};

const focusOnTheLiftedItem: Invariant = {
  name: 'an item that is up holds focus, and at most one is up',
  check: ({ body }) => {
    const up = [...body.querySelectorAll('[data-lifted]')];
    return up.length > 1 || up.some((item) => !item.contains(body.ownerDocument.activeElement))
      ? `${up.length} items are up and focus is ${up[0]?.contains(body.ownerDocument.activeElement) ? 'in the first' : 'elsewhere'}`
      : undefined;
  },
};

const steps = [
  'Tab',
  'Shift+Tab',
  'Space',
  'Enter',
  'ArrowUp',
  'ArrowDown',
  'ArrowRight',
  'Home',
  'End',
  'Escape',
].map(press);
// What a live region said last changes nothing that a step does, and it makes many states of each one.
const withoutSpeech = (body: HTMLElement) => ariaSnapshot(body).split('\n').filter((line) => !/^(status|alert)\b/.test(line)).join('\n');
const exploration = (parts: readonly unknown[]) => ({
  component: 'reorderable-list',
  mount: () => mount(fixture, [...parts, Songs]),
  steps,
  observe: withoutSpeech,
  invariants: [...COMMON, focusOnTheLiftedItem],
  model,
  // Two items give six orders, and each is reached by a pick up, a move and a drop, with Tab between.
  bound: { depth: 24, states: 600 },
});

describe('ReorderableList rules: K4', () => {
  it(
    'K4: every state the keys reach agrees with the model',
    { timeout: scaled(120_000) },
    async ({ task }) => {
      holds(task, await explore(exploration(imports)));
    },
  );

  it(
    'catches a broken handle: one that keeps its keys from the list, so nothing is picked up',
    { timeout: scaled(120_000) },
    async ({ task }) => {
      const Broken = forkPart(ReorderableHandle, withHost('(keydown)', '$event.preventDefault()'));
      catches(
        task,
        await explore(exploration(swap(imports, ReorderableHandle, Broken))),
        /the model expects \{.*"up":"A".*the page shows \{.*"up":null/,
      );
    },
  );
});
