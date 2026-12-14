import { Component, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  ExpandableText,
  ExpandableTextContent,
  ExpandableTextTrigger,
} from '@/components/ui/expandable-text/expandable-text';

@Component({
  selector: 'docs-expandable-text-lab',
  imports: [Button, ExpandableText, ExpandableTextContent, ExpandableTextTrigger, LucideChevronDown],
  template: `
    <div class="flex w-full max-w-md flex-col items-start gap-6 text-sm">
      <div t0ExpandableText>
        <p t0ExpandableTextContent>{{ long }}</p>
        <button t0ExpandableTextTrigger more="Show more of the closed text" less="Show less of the closed text"></button>
      </div>

      <div t0ExpandableText defaultOpen>
        <p t0ExpandableTextContent>{{ long }}</p>
        <button t0ExpandableTextTrigger more="Show more of the open text" less="Show less of the open text">
          <svg lucideChevronDown data-icon="inline-end" class="motion-morph group-aria-expanded/button:rotate-180" />
        </button>
      </div>

      <div t0ExpandableText>
        <p t0ExpandableTextContent>Text that fits has no button and no fade.</p>
        <button t0ExpandableTextTrigger more="Show more of the short text"></button>
      </div>

      <div t0ExpandableText [lines]="1" class="text-lg">
        <p t0ExpandableTextContent>{{ long }}</p>
        <button t0ExpandableTextTrigger variant="secondary" size="sm" more="Show more of the single line" class="mt-1"></button>
      </div>

      <div t0ExpandableText disabled>
        <p t0ExpandableTextContent>{{ long }}</p>
        <button t0ExpandableTextTrigger more="Show more of the locked text"></button>
      </div>

      <div t0ExpandableText dir="rtl" lang="ar" [lines]="2">
        <p t0ExpandableTextContent>{{ arabic }}</p>
        <button t0ExpandableTextTrigger more="عرض المزيد" less="عرض أقل"></button>
      </div>

      <div t0ExpandableText [(open)]="open">
        <div t0ExpandableTextContent>
          {{ long }} <button t0Button variant="link" class="inline h-auto p-0">A button in the cut part</button>
        </div>
        <button t0ExpandableTextTrigger variant="outline" more="Show more of the bound text" less="Show less of the bound text"></button>
      </div>
      <p class="text-muted-foreground">{{ open() ? 'The bound text is open.' : 'The bound text is closed.' }}</p>
    </div>
  `,
})
export class ExpandableTextLab {
  protected readonly open = signal(false);
  protected readonly long =
    'The trail starts behind the station and climbs through a beech forest for the first hour. After the second bridge it leaves the trees and follows the ridge, where the wind is strong in spring. There is water at the hut, and the last bus back leaves at six. Take the path on the left when you come down, because the other one ends at a quarry that is closed on weekdays.';
  protected readonly arabic =
    'يبدأ المسار خلف المحطة ويصعد عبر غابة من أشجار الزان في الساعة الأولى. بعد الجسر الثاني يترك الأشجار ويتبع الحافة حيث تكون الرياح قوية في الربيع. يوجد ماء عند الكوخ وتغادر آخر حافلة في السادسة مساء، فاحرص على العودة قبل ذلك بوقت كاف.';
}
