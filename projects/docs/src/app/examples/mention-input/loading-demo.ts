import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHighlight,
  TriggerMenuInput,
  TriggerMenuList,
  TriggerMenuLoading,
  TriggerMenuStatus,
} from '@/components/ui/mention-input/mention-input';
import { Textarea } from '@/components/ui/textarea/textarea';
import type { TriggerDefinition, TriggerItemsLoader } from '@ui-sdk/angular/trigger-menu';

const CHANNELS = ['announcements', 'design', 'design-reviews', 'engineering', 'general', 'launches', 'support'];

/** Stands for a request to your server. */
const searchChannels: TriggerItemsLoader = (query, { signal }) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(CHANNELS.filter((channel) => channel.includes(query.toLowerCase()))), 600);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

@Component({
  selector: 'docs-mention-input-loading-demo',
  imports: [
    Field,
    FieldLabel,
    Textarea,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuEmpty,
    TriggerMenuHighlight,
    TriggerMenuInput,
    TriggerMenuList,
    TriggerMenuLoading,
    TriggerMenuStatus,
  ],
  template: `
    <ng-container t0TriggerMenu [triggers]="triggers">
      <div t0Field class="w-full max-w-sm">
        <label t0FieldLabel>Message</label>
        <textarea t0Textarea t0TriggerMenuInput placeholder="Type # for a channel, @ for a person"></textarea>
      </div>
      <div t0TriggerMenuStatus #menu="t0TriggerMenuStatus"></div>
      <div t0TriggerMenuContent>
        <span t0TriggerMenuHighlight></span>
        <div t0TriggerMenuLoading>Loading channels</div>
        <div t0TriggerMenuEmpty>{{ menu.state().status === 'error' ? 'Channels did not load' : 'Nothing found' }}</div>
        <div t0TriggerMenuList></div>
      </div>
    </ng-container>
  `,
})
export class MentionInputLoadingDemo {
  protected readonly triggers: TriggerDefinition[] = [
    { char: '#', items: searchChannels },
    { char: '@', items: ['Hollis Grant', 'Kofi Mensah', 'Wren Takahashi'] },
  ];
}
