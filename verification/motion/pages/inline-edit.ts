import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog/dialog';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { InlineEdit, InlineEditCancel, InlineEditInput, InlineEditPreview, InlineEditSubmit } from '@/components/ui/inline-edit/inline-edit';

@Component({
  selector: 'app-root',
  imports: [
    Dialog,
    DialogContent,
    DialogTitle,
    DialogTrigger,
    Field,
    FieldLabel,
    InlineEdit,
    InlineEditCancel,
    InlineEditInput,
    InlineEditPreview,
    InlineEditSubmit,
  ],
  template: `
    <div class="flex w-96 flex-col items-start gap-8 p-10">
      <div t0InlineEdit id="name" [(value)]="name" [(editing)]="editing" aria-label="Name">
        <button t0InlineEditPreview id="name-text"></button>
        <input t0InlineEditInput id="name-field" />
        <button t0InlineEditSubmit id="name-save">Save</button>
        <button t0InlineEditCancel id="name-cancel">Cancel</button>
      </div>
      <button id="after">After</button>

      <h2>
        <span t0InlineEdit id="title" defaultValue="Quarterly report" aria-label="Title">
          <button t0InlineEditPreview id="title-text" class="h-12 text-2xl font-semibold"></button>
          <input t0InlineEditInput id="title-field" class="h-12 text-2xl font-semibold" />
        </span>
      </h2>

      <div t0InlineEdit defaultValue="A name that is a lot longer than the room there is for it here" aria-label="Long" class="max-w-40">
        <button t0InlineEditPreview id="long-text"></button>
        <input t0InlineEditInput id="long-field" />
      </div>

      <div t0Field [invalid]="invalid()">
        <label t0FieldLabel id="city-label">City</label>
        <div t0InlineEdit defaultValue="Lisbon">
          <button t0InlineEditPreview id="city-text"></button>
          <input t0InlineEditInput />
          <button t0InlineEditSubmit id="city-save">Save</button>
          <button t0InlineEditCancel variant="destructive" id="city-cancel">Cancel</button>
        </div>
      </div>

      <form (submit)="$event.preventDefault(); sent = sent + 1">
        <div t0InlineEdit aria-label="Email" placeholder="Add an email">
          <button t0InlineEditPreview id="email-text"></button>
          <input t0InlineEditInput id="email-field" name="email" type="email" required />
        </div>
        <button id="send">Send</button>
      </form>

      <div t0InlineEdit defaultValue="Open at first" defaultEditing aria-label="Open">
        <button t0InlineEditPreview></button>
        <input t0InlineEditInput id="open-field" />
      </div>

      <div t0Dialog>
        <button t0DialogTrigger id="dialog-open">Open</button>
        <div t0DialogContent>
          <h2 t0DialogTitle>Rename</h2>
          <div t0InlineEdit defaultValue="Draft" aria-label="In a dialog">
            <button t0InlineEditPreview id="inside-text"></button>
            <input t0InlineEditInput id="inside-field" />
          </div>
        </div>
      </div>
    </div>
  `,
})
export class App {
  readonly name = signal('Ada');
  readonly editing = signal(false);
  readonly invalid = signal(false);
  sent = 0;

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
