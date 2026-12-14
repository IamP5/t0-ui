import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createFileInputController, type FileInputReject } from '@ui-sdk/angular/file-input';
import { AttachmentActions, AttachmentContent, AttachmentTitle } from '@/components/ui/attachment/attachment';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { presenceList } from '@/lib/presence';
import {
  FileInput,
  FileInputDropzone,
  FileInputDropzoneIcon,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
} from './file-dropzone';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [
  AttachmentActions,
  AttachmentContent,
  AttachmentTitle,
  FileInput,
  FileInputDropzone,
  FileInputDropzoneIcon,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
];
const file = (name: string, type = 'text/plain') => new File(['text'], name, { type });

@Component({
  imports,
  template: `
    <div
      t0FileInput
      multiple
      accept="text/plain"
      [maxFiles]="3"
      [(value)]="files"
      [controller]="controller"
      (reject)="rejected.push($event)"
      (touch)="touches = touches + 1"
    >
      <div t0FileInputDropzone>
        <div t0FileInputDropzoneIcon></div>
        <button t0FileInputTrigger variant="outline">Choose files</button>
      </div>
      <ul t0FileInputList aria-label="Files">
        @for (row of rows(); track row.item) {
          <li t0FileInputItem [file]="row.item" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
            <div t0AttachmentContent><span t0AttachmentTitle>{{ row.item.name }}</span></div>
            <div t0AttachmentActions><button t0FileInputItemRemove></button></div>
          </li>
        }
      </ul>
    </div>
    <button>After</button>
  `,
})
class Host {
  readonly controller = createFileInputController();
  readonly files = signal<File[]>([file('a.txt'), file('b.txt')]);
  readonly rows = presenceList(this.files, (one) => one);
  readonly rejected: FileInputReject[] = [];
  touches = 0;
}

@Component({
  imports: [FileInput, FileInputTrigger, FormField],
  template: `<div t0FileInput multiple [formField]="post.files"><button t0FileInputTrigger>Choose</button></div><button>Next</button>`,
})
class SignalFormHost {
  readonly model = signal<{ files: File[]; locked: boolean }>({ files: [], locked: false });
  readonly post = form(this.model, (path) => disabled(path.files, ({ valueOf }) => valueOf(path.locked)));
}

const zone = () => document.querySelector<HTMLElement>('[data-slot="file-input-dropzone"]')!;
const input = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;
const trigger = (name = 'Choose files') => screen.getByRole('button', { name: new RegExp(name) });
const names = (list: readonly File[]) => list.map((one) => one.name);
// ui-sdk's file input is hidden and takes no pointer, and user-event would not put a file in it.
const choosing = () => userEvent.setup({ applyAccept: false, pointerEventsCheck: 0 });
const transfer = (...files: File[]) => ({
  dataTransfer: { files, items: files.map((one) => ({ kind: 'file', type: one.type, getAsFile: () => one })), types: ['Files'] },
});

describe('FileInput', () => {
  it('opens the picker from the trigger, with a click, Enter and Space', async () => {
    const user = userEvent.setup();
    await render(Host);
    const opened = vi.spyOn(input(), 'click').mockImplementation(() => {});
    await user.click(trigger());
    trigger().focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(opened).toHaveBeenCalledTimes(3);
  });

  // jsdom has no DragEvent, which ui-sdk asks for when a drop changes the value. So the drop of a
  // file it takes is in verification/motion/file-dropzone.test.ts.
  it('adds what the picker gives, and reports what it refuses', async () => {
    const user = choosing();
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    await user.upload(input(), [file('c.txt')]);
    expect(names(host.files())).toEqual(['a.txt', 'b.txt', 'c.txt']);
    fireEvent.drop(zone(), transfer(file('d.txt'), file('e.png', 'image/png')));
    await vi.waitFor(() => expect(host.rejected).toHaveLength(1));
    expect(host.rejected[0]!.value.map((one) => [one.file.name, ...one.reasons])).toEqual([
      ['d.txt', 'too-many-files'],
      ['e.png', 'file-type'],
    ]);
    expect(names(host.files())).toEqual(['a.txt', 'b.txt', 'c.txt']);
  });

  it('marks the zone while files are over it, by whether it takes their type', async () => {
    const { fixture } = await render(Host);
    const marks = () => ['data-dragging', 'data-drag-accept', 'data-drag-reject'].filter((name) => zone().hasAttribute(name));
    expect(marks()).toEqual([]);
    fireEvent.dragEnter(zone(), transfer(file('c.txt')));
    fireEvent.dragOver(zone(), transfer(file('c.txt')));
    await fixture.whenStable();
    expect(marks()).toEqual(['data-dragging', 'data-drag-accept']);
    fireEvent.dragLeave(zone(), transfer(file('c.txt')));
    await vi.waitFor(() => expect(marks()).toEqual([]));
    fireEvent.dragEnter(zone(), transfer(file('e.png', 'image/png')));
    await vi.waitFor(() => expect(marks()).toEqual(['data-dragging', 'data-drag-reject']));
  });

  it('shakes the zone for a refused file, once', async () => {
    await render(Host);
    fireEvent.drop(zone(), transfer(file('e.png', 'image/png')));
    await vi.waitFor(() => expect(zone()).toHaveAttribute('data-shake'));
    fireEvent.animationEnd(trigger());
    expect(zone()).toHaveAttribute('data-shake');
    fireEvent.animationEnd(zone());
    await vi.waitFor(() => expect(zone()).not.toHaveAttribute('data-shake'));
  });

  it('names each remove button by its file, removes it, and keeps the others', async () => {
    const user = userEvent.setup();
    const { fixture, getAllByRole } = await render(Host);
    await user.click(screen.getByRole('button', { name: 'Remove a.txt', hidden: true }));
    await vi.waitFor(() => expect(getAllByRole('listitem')).toHaveLength(1));
    expect(names(fixture.componentInstance.files())).toEqual(['b.txt']);
  });

  it('emits touch when focus leaves the field, not when it moves inside', async () => {
    const user = userEvent.setup();
    const { fixture, getAllByRole } = await render(Host);
    trigger().focus();
    await user.tab();
    expect(getAllByRole('listitem')[0]).toHaveFocus();
    expect(fixture.componentInstance.touches).toBe(0);
    await user.tab();
    expect(fixture.componentInstance.touches).toBe(1);
  });

  it('is driven by a controller', async () => {
    const { fixture } = await render(Host);
    const { controller, files } = fixture.componentInstance;
    controller.removeFile(files()[0]!);
    await fixture.whenStable();
    expect(names(files())).toEqual(['b.txt']);
  });

  it('takes no file and no press while it is disabled', async () => {
    const user = userEvent.setup();
    const changed = vi.fn();
    await render(
      `<div t0FileInput disabled (valueChange)="changed($event)"><div t0FileInputDropzone><button t0FileInputTrigger>Choose files</button></div></div>`,
      { imports, componentProperties: { changed } },
    );
    const opened = vi.spyOn(input(), 'click').mockImplementation(() => {});
    await user.click(trigger());
    fireEvent.drop(zone(), transfer(file('c.txt')));
    expect(opened).not.toHaveBeenCalled();
    expect(changed).not.toHaveBeenCalled();
    expect(zone()).toHaveAttribute('data-disabled');
  });

  it('gives its name to the files of a form', async () => {
    const user = choosing();
    await render(`<form><div t0FileInput name="proof"><button t0FileInputTrigger>Choose files</button></div></form>`, { imports });
    await user.upload(input(), [file('a.txt')]);
    expect(input()).toHaveAttribute('name', 'proof');
  });

  it('is named by the label of its field and the text of the trigger', async () => {
    await render(`<div t0Field><label t0FieldLabel>Photos</label><div t0FileInput><button t0FileInputTrigger>Choose files</button></div></div>`, {
      imports: [...imports, Field, FieldLabel],
    });
    expect(screen.getByRole('button')).toHaveAccessibleName(/Photos.*Choose files/);
  });

  it('lets a user class win on each part', async () => {
    await render(
      `<div t0FileInput class="gap-8" [defaultValue]="files">
        <div t0FileInputDropzone class="p-2"><div t0FileInputDropzoneIcon class="bg-primary"></div><button t0FileInputTrigger variant="outline" class="h-12">Choose files</button></div>
        <ul t0FileInputList class="my-4"><li t0FileInputItem [file]="files[0]" class="bg-muted"><button t0FileInputItemRemove class="size-9"></button></li></ul>
      </div>`,
      { imports, componentProperties: { files: [file('a.txt')] } },
    );
    const won = (selector: string, won: string, lost: string) => {
      expect(document.querySelector(selector)).toHaveClass(won);
      expect(document.querySelector(selector)).not.toHaveClass(lost);
    };
    won('[t0FileInput]', 'gap-8', 'gap-2');
    won('[data-slot="file-input-dropzone"]', 'p-2', 'p-6');
    won('[data-slot="file-input-dropzone-icon"]', 'bg-primary', 'bg-muted');
    won('[data-slot="file-input-trigger"]', 'h-12', 'h-8');
    won('[data-slot="file-input-list"]', 'my-4', '-my-1');
    won('[data-slot="attachment"]', 'bg-muted', 'bg-card');
    won('[data-slot="file-input-item-remove"]', 'size-9', 'size-6');
  });

  it('works with Signal Forms', async () => {
    const user = choosing();
    const { fixture } = await render(SignalFormHost);
    const host = fixture.componentInstance;
    await user.upload(input(), [file('a.txt')]);
    expect(names(host.model().files)).toEqual(['a.txt']);
    trigger('Choose').focus();
    await user.tab();
    expect(host.post.files().touched()).toBe(true);
    host.model.update((value) => ({ ...value, locked: true }));
    await fixture.whenStable();
    expect(trigger('Choose')).toHaveAttribute('data-disabled');
  });

  it('lets an agent find the field by name and remove a file', async () => {
    const { fixture } = await render(Host);
    for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    const found = entries().find((entry) => entry.label === 'Choose files');
    expect(found?.actions).toEqual(expect.arrayContaining(['removeFile', 'clear', 'open']));
    expect(found?.items?.map((item) => item.label)).toEqual(['a.txt', 'b.txt']);
    const result = await agent.act({ steps: [{ ref: 'Choose files', action: 'removeFile', args: ['a.txt'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(names(fixture.componentInstance.files())).toEqual(['b.txt']);
  });
});
