// K3 and K4 for file-dropzone.
//
// K3 property: for every combination of holding files, disabled and a user class on the field, and
// of the state, the size and a user class of a file, each part renders with its role, name,
// data-slot, the state attributes of that combination and every class of the nova style. Harm: a
// disabled field whose trigger still opens the picker, a file whose remove button has no name, or a
// failed upload drawn as a finished one.
//
// K4 property: from the first render, every state the steps below can reach agrees with the
// reference model, and the invariants hold in each. Harm: a trigger that does not open the picker
// from the keyboard, a list with two tab stops, or focus lost when a file goes.
// K4 scope: a field that holds three files between two buttons, in jsdom, which runs no
// transition, so an exit is over two frames after it starts. Not covered: the picker itself, which a browser owns, a drop and a
// paste (file-dropzone.spec.ts and verification/motion/file-dropzone.test.ts).
import { Pipe, signal, type PipeTransform } from '@angular/core';
import { FileInput as FileInputPrimitive } from '@ui-sdk/angular/file-input';
import { Presence, presenceList } from '@/lib/presence';
import { override } from '@/lib/utils';
import { click, explore, press, type Model, type Step } from '../../../testing/explore';
import { COMMON } from '../../../testing/invariants';
import { attrs, forkPart, mount, swap, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { scaled } from '../../../testing/timeouts';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import type { AttachmentSize, AttachmentState } from '@/components/ui/attachment/attachment';
import {
  FileInput,
  FileInputDropzone,
  FileInputDropzoneIcon,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
} from './file-dropzone';

const ZONE =
  'gap-4 rounded-xl border-dashed p-6 group/file-input-dropzone motion-effects flex w-full min-w-0 flex-col items-center justify-center border text-center text-balance has-aria-invalid:border-destructive data-disabled:opacity-50 data-disabled:[&_[data-slot=file-input-trigger]]:opacity-100 data-drag-accept:border-primary data-drag-accept:bg-muted/50 data-drag-reject:border-destructive data-shake:motion-shake';
const ICON =
  "mb-2 bg-muted text-foreground size-8 rounded-lg [&_svg:not([class*='size-'])]:size-4 motion-follow flex shrink-0 items-center justify-center group-data-drag-accept/file-input-dropzone:[--motion-y:calc(var(--motion-distance-sm)*var(--motion-intensity)*var(--motion-movement)*-1)] [&_svg]:pointer-events-none [&_svg]:shrink-0";
const ITEM =
  'group/file-input-item motion-presence motion-fade motion-morph grid min-w-0 grid-rows-[1fr] outline-none data-ending-style:grid-rows-[0fr] data-starting-style:grid-rows-[0fr]';

// A template cannot write a File, and an item finds its own by identity. So each name is one File.
const FILES = new Map<string, File>();
@Pipe({ name: 'file' })
class FilePipe implements PipeTransform {
  transform(name: string): File {
    if (!FILES.has(name)) FILES.set(name, new File(['text'], name, { type: 'text/plain' }));
    return FILES.get(name)!;
  }
}

const imports = [FileInput, FileInputDropzone, FileInputDropzoneIcon, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger, FilePipe];
const flag = (on: boolean | undefined) => (on ? '' : null);

const axes = {
  disabled: [false, true],
  userClass: [undefined, 'p-2 rounded-none'],
  state: allOf<AttachmentState>()(['idle', 'uploading', 'processing', 'error', 'done']),
  size: allOf<AttachmentSize>()(['default', 'sm', 'xs']),
} as const;
type Inputs = Combination<typeof axes>;
const template = ({ disabled, userClass, state, size }: Inputs) =>
  `<div t0FileInput ${attrs({ disabled })} [defaultValue]="['a.txt' | file]">
    <div t0FileInputDropzone ${attrs({ class: userClass })}>
      <div t0FileInputDropzoneIcon></div>
      <button t0FileInputTrigger variant="outline">Choose</button>
    </div>
    <ul t0FileInputList aria-label="Files">
      <li t0FileInputItem [presenceEnter]="false" [file]="'a.txt' | file" ${attrs({ state, size, class: userClass })}><button t0FileInputItemRemove></button></li>
    </ul>
  </div>`;
const parts = ({ disabled, userClass, state, size }: Inputs): PartContract[] => [
  { part: 'FileInput', selector: '[t0FileInput]', classes: ['flex', 'w-full', 'flex-col', 'gap-2'] },
  {
    part: 'FileInputDropzone',
    selector: '[data-slot="file-input-dropzone"]',
    slot: 'file-input-dropzone',
    attributes: { 'data-disabled': flag(disabled), 'data-dragging': null, 'data-shake': null },
    classes: override(ZONE, userClass).split(' '),
    absent: userClass ? ['p-6', 'rounded-xl'] : [],
  },
  {
    part: 'FileInputDropzoneIcon',
    selector: '[data-slot="file-input-dropzone-icon"]',
    attributes: { 'aria-hidden': 'true' },
    classes: ICON.split(' '),
  },
  {
    part: 'FileInputTrigger',
    selector: '[data-slot="file-input-trigger"]',
    role: 'button',
    name: 'Choose',
    slot: 'file-input-trigger',
    attributes: { type: 'button', 'data-disabled': flag(disabled), 'data-variant': 'outline' },
    classes: ['border-border', 'h-8'],
  },
  { part: 'FileInputList', selector: '[data-slot="file-input-list"]', role: 'list', name: 'Files', classes: ['-my-1', 'empty:hidden'] },
  {
    part: 'FileInputItem',
    selector: '[data-slot="file-input-item"]',
    role: 'listitem',
    slot: 'file-input-item',
    attributes: { 'data-starting-style': null, 'data-ending-style': null },
    classes: ITEM.split(' '),
  },
  {
    part: 'FileInputItem attachment',
    selector: '[data-slot="file-input-item"] [data-slot="attachment"]',
    attributes: { 'data-state': state, 'data-size': size },
    classes: ['w-full', 'group-focus-visible/file-input-item:ring-3', userClass ? 'rounded-none' : 'border'],
  },
  {
    part: 'FileInputItemRemove',
    selector: '[data-slot="file-input-item-remove"]',
    role: 'button',
    name: 'Remove a.txt',
    slot: 'file-input-item-remove',
    attributes: { type: 'button', tabindex: '-1', 'data-disabled': flag(disabled), 'data-variant': 'ghost', 'data-size': 'icon-xs' },
    classes: ['size-6', 'hover:bg-muted'],
  },
];
const rule = { component: 'file-dropzone', axes, template, parts };

describe('FileInput rules: K3', { timeout: scaled(30_000) }, () => {
  it('K3: every part holds its contract for every combination of state, size and class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken disabled input: a FileInput that does not forward `disabled`', async ({ task }) => {
    const Broken = forkPart(FileInput, withoutInput(FileInputPrimitive, 'disabled'));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, FileInput, Broken) }), /disabled=true, .*data-disabled is null, expected ""/);
  });

  it('catches a broken shake: a FileInputDropzone that shakes before it refuses a file', async ({ task }) => {
    const Broken = forkPart(FileInputDropzone, withHost('[attr.data-shake]', "''"));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, FileInputDropzone, Broken) }), /data-shake is "", expected null/);
  });

  it('catches a broken class binding: a FileInputDropzone that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(FileInputDropzone, withHost('[class]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, FileInputDropzone, Broken) }), /FileInputDropzone \[.*lacks the class border-dashed/);
  });
});

// ---- K4 ----------------------------------------------------------------------------------

const fixture = `
  <button>Before</button>
  <div t0FileInput multiple [(value)]="files">
    <div t0FileInputDropzone><button t0FileInputTrigger>Choose</button></div>
    <ul t0FileInputList aria-label="Files">
      @for (row of rows(); track row.item) {
        <li t0FileInputItem [file]="row.item" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
          {{ row.item.name }}<button t0FileInputItemRemove></button>
        </li>
      }
    </ul>
  </div>
  <button>After</button>`;
const held = () => {
  const files = signal<File[]>(['a', 'b', 'c'].map((name) => new File(['text'], name)));
  return { files, rows: presenceList(files, (file) => file) };
};

const itemsOf = (body: HTMLElement) => [...body.querySelectorAll<HTMLElement>('[data-slot="file-input-item"]')];
const nameOf = (item: Element) => item.textContent!.trim();

interface State {
  readonly focus: string;
  readonly files: readonly string[];
  /** The file the Tab key reaches. */
  readonly stop: string | null;
  /** Whether the last step opened the picker. */
  readonly picker: boolean;
}

let opened = false;
const watched = (step: Step): Step => ({
  ...step,
  run: async (user, body) => {
    opened = false;
    body.querySelector<HTMLInputElement>('input[type="file"]')!.click = () => (opened = true);
    await step.run(user, body);
  },
});
const steps = [
  ...['Tab', 'Shift+Tab', 'Enter', 'Space', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Delete', 'Backspace'].map(press),
  click('Choose', (body) => body.querySelector('[data-slot="file-input-trigger"]')),
  click('remove b', (body) => itemsOf(body).find((item) => nameOf(item) === 'b')?.querySelector('button')),
].map(watched);

// The reference model: the trigger is a button that opens the picker, and the list is one tab stop,
// at the file that had focus last, at first the first one. The arrow keys move between the files and stop at
// the ends, Home and End go to them, and Delete and Backspace remove the file with focus. Focus
// then goes to the next file, else to the one before, else to the trigger.
const remove = (state: State, name: string): State => {
  const at = state.files.indexOf(name);
  const files = state.files.filter((one) => one !== name);
  const focus = files[Math.min(at, files.length - 1)] ?? 'Choose';
  return { ...state, files, focus, stop: files.length ? focus : null };
};
const model: Model<State> = {
  initial: { focus: 'Choose', files: ['a', 'b', 'c'], stop: 'a', picker: false },
  next(before, step) {
    const state = { ...before, picker: false };
    const { files, focus } = state;
    const at = files.indexOf(focus);
    const to = (index: number) => (at < 0 ? state : { ...state, focus: files[index]!, stop: files[index]! });
    if (step === 'press Tab' || step === 'press Shift+Tab') {
      const order = ['page', 'Before', 'Choose', ...(state.stop ? [state.stop] : []), 'After'];
      return { ...state, focus: order[(order.indexOf(focus) + (step === 'press Tab' ? 1 : order.length - 1)) % order.length]! };
    }
    if (step === 'click Choose') return { ...state, focus: 'Choose', picker: true };
    if (step === 'click remove b') return remove(state, 'b');
    if (step === 'press Enter' || step === 'press Space') return { ...state, picker: focus === 'Choose' };
    if (step === 'press ArrowDown') return to(Math.min(at + 1, files.length - 1));
    if (step === 'press ArrowUp') return to(Math.max(at - 1, 0));
    if (step === 'press Home') return to(0);
    if (step === 'press End') return to(files.length - 1);
    return at < 0 ? state : remove(state, focus);
  },
  view(body) {
    const active = body.ownerDocument.activeElement;
    const items = itemsOf(body);
    const stop = items.find((item) => item.getAttribute('tabindex') === '0');
    return { focus: !active || active === body ? 'page' : nameOf(active), files: items.map(nameOf), stop: stop ? nameOf(stop) : null, picker: opened };
  },
};

const exploration = (parts: readonly unknown[]) => ({
  component: 'file-dropzone',
  mount: () => mount(fixture, parts, held()),
  start: [press('Tab'), press('Tab')].map(watched),
  steps,
  model,
  invariants: COMMON,
});

describe('FileInput rules: K4', { timeout: scaled(60_000) }, () => {
  it('K4: every reachable state agrees with the model and keeps the focus and ARIA invariants', async ({ task }) => {
    holds(task, await explore(exploration(imports)));
  });

  it('catches a broken exit: a FileInputItem that does not forward `present`', async ({ task }) => {
    const Broken = forkPart(FileInputItem, withoutInput(Presence, 't0Presence'));
    catches(task, await explore(exploration(swap(imports, FileInputItem, Broken))), /reference model: the model expects .*"files":\["b","c"\]/);
  });

  it('catches a broken value input: a FileInput that does not forward `value`', async ({ task }) => {
    const Broken = forkPart(FileInput, withoutInput(FileInputPrimitive, 'value'));
    catches(task, await explore(exploration(swap(imports, FileInput, Broken))), /reference model/);
  });
});
