import '../../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { scaled } from '../../../../../registry/testing/timeouts';

describe('/sink', () => {
  it("stacks the six examples in shadcn's order", async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await RouterTestingHarness.create('/sink');
    await harness.fixture.whenStable();

    const page: HTMLElement = harness.fixture.nativeElement;
    const drawn = [...page.querySelectorAll('docs-sink-page > docs-view > *')].map((el) => el.tagName.toLowerCase());
    expect(drawn).toEqual([
      't0-button-example',
      't0-dialog-example',
      't0-dropdown-menu-example',
      't0-select-example',
      't0-tabs-example',
      't0-tooltip-example',
    ]);
  }, scaled(60_000));
});
