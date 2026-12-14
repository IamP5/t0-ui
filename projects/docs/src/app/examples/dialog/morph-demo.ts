import { Component, ElementRef, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { Button } from '@/components/ui/button/button';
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
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';
import { AutoSize } from '@/lib/auto-size';
import { PopupLazy } from '@/lib/popup';

// The header and the footer stay in the page. The step between them is replaced, and `t0AutoSize` moves
// the dialog to its height. The old step fades out on top of the new one, so `absolute` takes it out of
// the height, and the two are in one element, which `t0AutoSize` watches. The `-m-1` of the wrapper and the `p-1` of the step leave room for a focus ring, which
// the wrapper would cut.
@Component({
  selector: 'docs-dialog-morph-demo',
  imports: [
    AutoSize,
    Button,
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
    FieldContent,
    FieldDescription,
    FieldLabel,
    Input,
    PopupLazy,
    Radio,
    RadioGroup,
  ],
  template: `
    <ng-container t0Dialog (openChangeComplete)="startOver($event)">
      <button t0DialogTrigger variant="outline">Invite teammate</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent>
        <form *t0PopupLazy class="contents" (submit)="$event.preventDefault(); go(step() + 1)">
          <div t0DialogHeader>
            <h2 t0DialogTitle>Invite a teammate</h2>
            <p t0DialogDescription aria-live="polite">Step {{ step() + 1 }} of 3: {{ names[step()] }}</p>
          </div>
          <div t0AutoSize class="motion-morph -m-1 flow-root overflow-clip">
            <div class="relative">
              @switch (step()) {
                @case (0) {
                  <div #panel animate.enter="motion-enter" animate.leave="motion-leave absolute inset-x-0 top-0" class="motion-fade p-1">
                    <div t0Field>
                      <label t0FieldLabel>Email</label>
                      <input t0Input type="email" required [value]="email()" (valueChange)="email.set($event)" />
                    </div>
                  </div>
                }
                @case (1) {
                  <div #panel animate.enter="motion-enter" animate.leave="motion-leave absolute inset-x-0 top-0" class="motion-fade p-1">
                    <div t0RadioGroup aria-label="Role" [value]="role()" (valueChange)="role.set($event ?? role())">
                      @for (option of roles; track option.name) {
                        <div t0Field orientation="horizontal">
                          <button t0Radio [value]="option.name"></button>
                          <div t0FieldContent>
                            <label t0FieldLabel>{{ option.name }}</label>
                            <p t0FieldDescription>{{ option.can }}</p>
                          </div>
                        </div>
                      }
                    </div>
                  </div>
                }
                @default {
                  <div #panel tabindex="-1" animate.enter="motion-enter" animate.leave="motion-leave absolute inset-x-0 top-0" class="motion-fade p-1 outline-none">
                    <p class="break-words">We send an invite to {{ email() }}. They join as {{ role() }}.</p>
                  </div>
                }
              }
            </div>
          </div>
          <div t0DialogFooter>
            @if (step() === 0) {
              <button t0DialogClose variant="outline">Cancel</button>
            } @else {
              <button t0Button variant="outline" type="button" (click)="go(step() - 1)">Back</button>
            }
            @if (step() < 2) {
              <button t0Button type="submit">Continue</button>
            } @else {
              <button t0DialogClose variant="default">Send invite</button>
            }
          </div>
        </form>
      </div>
    </ng-container>
  `,
})
export class DialogMorphDemo {
  protected readonly names = ['who to invite', 'choose a role', 'check and send'];
  protected readonly roles = [
    { name: 'Viewer', can: 'Can open every project and comment.' },
    { name: 'Editor', can: 'Can also change projects.' },
    { name: 'Admin', can: 'Can also invite people and change the plan.' },
  ];
  protected readonly step = signal(0);
  protected readonly email = signal('ada@example.com');
  protected readonly role = signal('Editor');

  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly injector = inject(Injector);

  /** The old step is gone from the page, so focus goes to the first control of the new one. */
  protected go(step: number) {
    this.step.set(step);
    afterNextRender(
      () => {
        const panel = this.panel()?.nativeElement;
        (panel?.querySelector<HTMLElement>('input:not([type=radio]), [role=radio][tabindex="0"]') ?? panel)?.focus();
      },
      { injector: this.injector },
    );
  }

  protected startOver(open: boolean) {
    if (!open) this.step.set(0);
  }
}
