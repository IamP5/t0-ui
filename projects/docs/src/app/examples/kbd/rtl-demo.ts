import { Component } from '@angular/core';
import { Kbd, KbdGroup } from '@/components/ui/kbd/kbd';
import { injectTranslation, type Translations } from '../../docs/preview/language';

// The keys keep their own glyphs in every language, so the words are empty and only `dir` changes.
const translations: Translations = {
  en: { dir: 'ltr', values: {} },
  ar: { dir: 'rtl', values: {} },
  he: { dir: 'rtl', values: {} },
};

@Component({
  selector: 'docs-kbd-rtl-demo',
  imports: [Kbd, KbdGroup],
  template: `
    <div class="flex flex-col items-center gap-4" [attr.dir]="dir()">
      <kbd t0KbdGroup>
        <kbd t0Kbd>⌘</kbd>
        <kbd t0Kbd>⇧</kbd>
        <kbd t0Kbd>⌥</kbd>
        <kbd t0Kbd>⌃</kbd>
      </kbd>
      <kbd t0KbdGroup>
        <kbd t0Kbd>Ctrl</kbd>
        <span>+</span>
        <kbd t0Kbd>B</kbd>
      </kbd>
    </div>
  `,
})
export class KbdRtlDemo {
  protected readonly dir = injectTranslation(translations).dir;
}
