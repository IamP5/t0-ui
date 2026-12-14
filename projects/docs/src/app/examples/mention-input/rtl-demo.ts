import { Component } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHighlight,
  TriggerMenuInput,
  TriggerMenuList,
  TriggerMenuStatus,
} from '@/components/ui/mention-input/mention-input';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 'docs-mention-input-rtl-demo',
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
    TriggerMenuStatus,
  ],
  template: `
    <div class="w-full max-w-sm" dir="rtl">
      <ng-container t0TriggerMenu [triggers]="triggers">
        <div t0Field>
          <label t0FieldLabel>تعليق</label>
          <textarea t0Textarea t0TriggerMenuInput placeholder="اكتب @ للإشارة إلى شخص"></textarea>
        </div>
        <div t0TriggerMenuStatus #status="t0TriggerMenuStatus">
          @if (status.state().open) {
            عدد الاقتراحات: {{ status.state().count }}
          }
        </div>
        <div t0TriggerMenuContent>
          <span t0TriggerMenuHighlight></span>
          <div t0TriggerMenuEmpty>لا توجد نتائج</div>
          <div t0TriggerMenuList></div>
        </div>
      </ng-container>
    </div>
  `,
})
export class MentionInputRtlDemo {
  protected readonly triggers = [{ char: '@', items: ['سارة حسن', 'عمر خالد', 'ليلى منصور'] }];
}
