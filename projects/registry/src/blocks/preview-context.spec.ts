import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { DEFAULT_PREVIEW_CONTEXT, PREVIEW_CONTEXT, type PreviewContext } from './preview-context';

@Component({
  selector: 'test-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>{{ heading() }}</h3>
    <div data-bar [class]="context().rounded ? 'rounded-md' : 'rounded-none'"></div>
  `,
})
class TestCard {
  protected readonly context = inject(PREVIEW_CONTEXT);
  protected readonly heading = computed(() => {
    const { styleTitle, font, fontHeading } = this.context();
    return `${styleTitle} - ${fontHeading ?? font}`;
  });
}

function render() {
  const fixture = TestBed.createComponent(TestCard);
  fixture.detectChanges();
  const host: HTMLElement = fixture.nativeElement;
  return {
    fixture,
    heading: () => host.querySelector('h3')!.textContent,
    bar: () => host.querySelector('[data-bar]')!.className,
  };
}

describe('PREVIEW_CONTEXT', () => {
  it('gives a card the default when no page provides a value', () => {
    const card = render();

    expect(card.heading()).toBe('Default - Geist');
    expect(card.bar()).toBe('rounded-md');
  });

  it('gives a card the value its page provides, and each later value', () => {
    const live = signal<PreviewContext>({
      styleTitle: 'Sharp',
      font: 'Inter',
      fontHeading: 'Playfair Display',
      rounded: false,
    });
    TestBed.configureTestingModule({
      providers: [{ provide: PREVIEW_CONTEXT, useValue: live.asReadonly() }],
    });
    const card = render();

    expect(card.heading()).toBe('Sharp - Playfair Display');
    expect(card.bar()).toBe('rounded-none');

    live.set({ ...DEFAULT_PREVIEW_CONTEXT, font: 'Inter' });
    card.fixture.detectChanges();

    expect(card.heading()).toBe('Default - Inter');
    expect(card.bar()).toBe('rounded-md');
  });
});
