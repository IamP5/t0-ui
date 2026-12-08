import { Component } from '@angular/core';
import { Resizable, ResizableHandle, ResizablePanel } from '@/components/ui/resizable/resizable';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ one: string; two: string; three: string; resizeOne: string; resizeTwo: string }> = {
  en: {
    dir: 'ltr',
    values: { one: 'One', two: 'Two', three: 'Three', resizeOne: 'Resize One', resizeTwo: 'Resize Two' },
  },
  ar: {
    dir: 'rtl',
    values: { one: 'واحد', two: 'اثنان', three: 'ثلاثة', resizeOne: 'تغيير حجم واحد', resizeTwo: 'تغيير حجم اثنان' },
  },
  he: {
    dir: 'rtl',
    values: { one: 'אחד', two: 'שניים', three: 'שלושה', resizeOne: 'שינוי גודל אחד', resizeTwo: 'שינוי גודל שניים' },
  },
};

@Component({
  selector: 'docs-resizable-rtl-demo',
  imports: [Resizable, ResizableHandle, ResizablePanel],
  template: `
    <div t0Resizable orientation="horizontal" class="max-w-sm rounded-lg border" [attr.dir]="dir()">
      <div t0ResizablePanel defaultSize="50%">
        <div class="flex h-[200px] items-center justify-center p-6">
          <span class="font-semibold">{{ t().one }}</span>
        </div>
      </div>
      <div t0ResizableHandle withHandle [attr.aria-label]="t().resizeOne"></div>
      <div t0ResizablePanel defaultSize="50%">
        <div t0Resizable orientation="vertical" [attr.dir]="dir()">
          <div t0ResizablePanel defaultSize="25%">
            <div class="flex h-full items-center justify-center p-6">
              <span class="font-semibold">{{ t().two }}</span>
            </div>
          </div>
          <div t0ResizableHandle withHandle [attr.aria-label]="t().resizeTwo"></div>
          <div t0ResizablePanel defaultSize="75%">
            <div class="flex h-full items-center justify-center p-6">
              <span class="font-semibold">{{ t().three }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ResizableRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}
