// The name a text field shares with its trigger menu. ui-sdk names the menu after the field and takes no
// other name, and its docs/agents.md gives the two as a pair one name may fit: "When a name fits more than
// one component". So K5 lets `press` of that pair pass. It must still fail for any other component of the name.
import { Component } from '@angular/core';
import { render } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { Button } from '@/components/ui/button/button';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Textarea } from '@/components/ui/textarea/textarea';
import { TriggerMenu, TriggerMenuContent, TriggerMenuInput, TriggerMenuList } from './mention-input';

const bridge = probeBridge();

@Component({
  imports: [Button, Field, FieldLabel, Textarea, TriggerMenu, TriggerMenuContent, TriggerMenuInput, TriggerMenuList],
  template: '',
})
class Page {
  readonly triggers = [{ char: '@', items: [{ value: 'hollis', label: 'Hollis Grant' }] }];
}

const PAIR = `
  <ng-container t0TriggerMenu [triggers]="triggers">
    <div t0Field><label t0FieldLabel>Comment</label><textarea t0Textarea t0TriggerMenuInput></textarea></div>
    <div t0TriggerMenuContent><div t0TriggerMenuList></div></div>
  </ng-container>
`;

const failuresOf = async (beside = '') => {
  const { fixture } = await render(Page, { configureTestBed: (bed) => bed.overrideComponent(Page, { set: { template: PAIR + beside } }) });
  await fixture.whenStable();
  return (await checkAgentReady(bridge, fixture, 'page')).failures;
};

describe('the name of a field and its trigger menu', () => {
  it('may be one name', async () => {
    expect(await failuresOf()).toEqual([]);
  });

  it.each([
    ['another text field', '<textarea t0Textarea aria-label="Comment"></textarea>'],
    ['a button', '<button t0Button>Comment</button>'],
    ['a second field with a menu', PAIR],
  ])('is not free for %s', async (_what, beside) => {
    expect((await failuresOf(beside)).join('\n')).toMatch(/"Comment" names \d components/);
  });
});
