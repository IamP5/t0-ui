import { Component, computed, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { TextMorph } from '@/components/ui/text-morph/text-morph';

const TEXTS = ['Publish', 'Publishing', 'Published', 'Unpublished', 'Not published yet'];
const WORDS = [
  { name: 'Order', texts: ['Connect', 'Disconnect'] },
  { name: 'Kerning', texts: ['AVATAR To', 'To AVATARS'] },
  { name: 'Numbers', texts: ['3 of 12 files', '12 of 12 files'] },
  { name: 'Hebrew', texts: ['שמור', 'נשמר'] },
  { name: 'Arabic', texts: ['حفظ الملف', 'تم حفظ الملف'] },
  { name: 'Japanese', texts: ['保存', '保存しました'] },
  { name: 'Empty', texts: ['', 'One error'] },
];

@Component({
  selector: 'docs-text-morph-lab',
  imports: [Button, TextMorph],
  template: `
    <div class="flex flex-col items-start gap-6 text-sm">
      <div class="flex gap-2">
        <button t0Button variant="secondary" (action)="step.set(step() + 1)">Next text</button>
        <button t0Button variant="outline" (action)="burst()">Change five times</button>
      </div>

      <div class="flex flex-wrap items-baseline gap-6">
        <span t0TextMorph [text]="text()" class="text-xs"></span>
        <span t0TextMorph [text]="text()" class="font-heading text-3xl font-semibold tracking-tight"></span>
        <span t0TextMorph [text]="text()" class="font-mono text-base"></span>
        <span t0TextMorph [text]="text()" class="text-base italic"></span>
        <span t0TextMorph [text]="text()" class="text-xs tracking-widest uppercase"></span>
        <span t0TextMorph [text]="text()" class="text-base capitalize"></span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        @for (variant of variants; track variant; let index = $index) {
          <button t0Button [variant]="variant" [attr.aria-label]="'Sample ' + (index + 1)"><span t0TextMorph [text]="text()"></span></button>
        }
      </div>

      <p>The page is <span t0TextMorph [text]="text()" class="font-medium"></span>, and this text follows it.</p>
      <p t0TextMorph [text]="text()" class="block w-full text-center font-medium"></p>

      <dl class="grid grid-cols-[auto_1fr] items-baseline gap-x-6 gap-y-2">
        @for (item of words; track item.name) {
          <dt class="text-muted-foreground">{{ item.name }}</dt>
          <dd t0TextMorph [text]="item.texts[step() % 2]!" class="min-h-5 font-medium"></dd>
        }
      </dl>
    </div>
  `,
})
export class TextMorphLab {
  protected readonly variants = ['default', 'outline', 'secondary', 'ghost', 'link'] as const;
  protected readonly words = WORDS;
  protected readonly step = signal(0);
  protected readonly text = computed(() => TEXTS[this.step() % TEXTS.length]!);

  protected burst() {
    for (let turn = 1; turn <= 5; turn++) setTimeout(() => this.step.update((step) => step + 1), turn * 80);
  }
}
