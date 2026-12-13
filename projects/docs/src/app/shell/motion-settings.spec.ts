import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MOTION_CHANGE } from '@/lib/motion-policy';

import { MotionSettings } from './motion-settings';

// As site-layout.ts does: the template writes `reduced`, below the root.
@Component({ template: `<div [attr.data-motion]="motion.state().reduced ? 'reduced' : null"></div>` })
class Layout {
  readonly motion = inject(MotionSettings);
}

describe('MotionSettings', () => {
  const root = document.documentElement;
  afterEach(() => {
    root.removeAttribute('data-motion');
    root.removeAttribute('style');
  });

  it('says that the settings changed once each change is in the DOM', async () => {
    const fixture = TestBed.createComponent(Layout);
    const { motion } = fixture.componentInstance;
    await fixture.whenStable();
    const seen: Array<readonly [string | null, string, string | null]> = [];
    const listener = () =>
      seen.push([
        root.getAttribute('data-motion'),
        root.style.getPropertyValue('--motion-speed'),
        (fixture.nativeElement as Element).querySelector('div')!.getAttribute('data-motion'),
      ]);
    root.addEventListener(MOTION_CHANGE, listener);
    try {
      motion.setLevel('subtle');
      await fixture.whenStable();
      motion.setSpeed(2);
      await fixture.whenStable();
      motion.setReduced(true);
      await fixture.whenStable();
    } finally {
      root.removeEventListener(MOTION_CHANGE, listener);
    }
    expect(seen).toEqual([
      ['subtle', '0.8', null],
      ['subtle', '2', null],
      ['subtle', '2', 'reduced'],
    ]);
  });
});
