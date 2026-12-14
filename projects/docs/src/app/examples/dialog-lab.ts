import { Component } from '@angular/core';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-dialog-lab',
  imports: [
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    Field,
    FieldLabel,
    Input,
  ],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <ng-container t0Dialog>
        <button t0DialogTrigger variant="outline">Rename project</button>
        <div t0DialogBackdrop></div>
        <div t0DialogContent class="sm:max-w-md">
          <div t0DialogHeader>
            <h2 t0DialogTitle>Rename this project</h2>
            <p t0DialogDescription>The new name shows everywhere at once.</p>
          </div>
          <div t0Field>
            <label t0FieldLabel>Project name</label>
            <input t0Input defaultValue="Apollo" />
          </div>
          <div t0DialogFooter>
            <button t0DialogClose variant="outline">Cancel</button>
            <button t0DialogClose value="save" variant="default">Save changes</button>
          </div>
        </div>
      </ng-container>

      <ng-container t0Dialog>
        <button t0DialogTrigger variant="outline">Share link</button>
        <div t0DialogBackdrop></div>
        <div t0DialogContent [showCloseButton]="false">
          <div t0DialogHeader>
            <h2 t0DialogTitle>Share this page</h2>
            <p t0DialogDescription>The content draws no close button. The footer draws its own.</p>
          </div>
          <div t0Field>
            <label t0FieldLabel>Page address</label>
            <input t0Input defaultValue="https://example.com/project" readonly />
          </div>
          <div t0DialogFooter showCloseButton></div>
        </div>
      </ng-container>

      <ng-container t0Dialog>
        <button t0DialogTrigger class="text-sm underline underline-offset-4">Keyboard shortcuts</button>
        <div t0DialogBackdrop></div>
        <div t0DialogContent>
          <div t0DialogHeader>
            <h2 t0DialogTitle>Shortcuts</h2>
            <p t0DialogDescription>A trigger with no variant keeps the look of its element. This dialog has no footer.</p>
          </div>
        </div>
      </ng-container>

      <ng-container t0Dialog>
        <button t0DialogTrigger variant="outline">Three layers</button>
        <div t0DialogBackdrop></div>
        <div t0DialogContent closeLabel="Close the first">
          <div t0DialogHeader>
            <h2 t0DialogTitle>First layer</h2>
            <p t0DialogDescription>It steps back once for each dialog above it.</p>
          </div>
          <ng-container t0Dialog>
            <button t0DialogTrigger variant="outline">Open the second</button>
            <div t0DialogBackdrop></div>
            <div t0DialogContent class="data-nested-open:scale-100" closeLabel="Close the second">
              <div t0DialogHeader>
                <h2 t0DialogTitle>Second layer</h2>
                <p t0DialogDescription>Its class keeps it at its full size under the third.</p>
              </div>
              <ng-container t0Dialog>
                <button t0DialogTrigger variant="outline">Open the third</button>
                <div t0DialogBackdrop></div>
                <div t0DialogContent closeLabel="Close the third">
                  <h2 t0DialogTitle>Third layer</h2>
                </div>
              </ng-container>
            </div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class DialogLab {}
