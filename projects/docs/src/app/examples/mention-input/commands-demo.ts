import { Component, signal } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuHint,
  TriggerMenuHighlight,
  TriggerMenuInput,
  TriggerMenuList,
  TriggerMenuStatus,
} from '@/components/ui/mention-input/mention-input';
import { Textarea } from '@/components/ui/textarea/textarea';
import type { TriggerDefinition, TriggerMenuSelect } from '@ui-sdk/angular/trigger-menu';

@Component({
  selector: 'docs-mention-input-commands-demo',
  imports: [
    Field,
    FieldDescription,
    FieldLabel,
    Textarea,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuHighlight,
    TriggerMenuHint,
    TriggerMenuInput,
    TriggerMenuList,
    TriggerMenuStatus,
  ],
  template: `
    <ng-container t0TriggerMenu [triggers]="triggers" (itemSelect)="choose($event)">
      <div t0Field class="w-full max-w-sm">
        <label t0FieldLabel>Reply</label>
        <textarea t0Textarea t0TriggerMenuInput placeholder="Type / for commands"></textarea>
        <p t0FieldDescription>{{ chosen() }}</p>
      </div>
      <span t0TriggerMenuHint></span>
      <div t0TriggerMenuStatus></div>
      <div t0TriggerMenuContent class="w-48">
        <span t0TriggerMenuHighlight></span>
        <div t0TriggerMenuList></div>
      </div>
    </ng-container>
  `,
})
export class MentionInputCommandsDemo {
  protected readonly triggers: TriggerDefinition[] = [
    {
      char: '/',
      boundary: 'start',
      items: [
        {
          value: 'status',
          label: 'status',
          arguments: [
            { name: 'status', hint: '<status>', required: true, items: ['available', 'busy', 'away'] },
            { name: 'until', hint: '[until]', items: ['30m', '1h', '4h', 'today'] },
          ],
        },
        { value: 'remind', label: 'remind', arguments: [{ name: 'text', hint: '<what>', required: true }] },
        { value: 'archive', label: 'archive' },
      ],
    },
  ];
  protected readonly chosen = signal('No command yet.');

  protected choose({ value, arguments: args }: TriggerMenuSelect<string>): void {
    this.chosen.set(['Command:', '/' + value, ...Object.values(args)].join(' '));
  }
}
