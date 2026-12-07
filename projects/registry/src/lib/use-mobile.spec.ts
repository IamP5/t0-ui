import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { injectIsMobile } from './use-mobile';

@Component({ template: '{{ isMobile() }}' })
class Host {
  readonly isMobile = injectIsMobile();
}

function stubViewport(mobile: boolean) {
  const target = new EventTarget();
  let matches = mobile;
  const queries: string[] = [];
  vi.stubGlobal('matchMedia', (query: string) => {
    queries.push(query);
    return {
      get matches() {
        return matches;
      },
      addEventListener: target.addEventListener.bind(target),
      removeEventListener: target.removeEventListener.bind(target),
    };
  });
  return {
    queries,
    resize(nowMobile: boolean) {
      matches = nowMobile;
      target.dispatchEvent(new Event('change'));
    },
  };
}

function render() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  return fixture;
}

describe('injectIsMobile', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('starts true on a viewport narrower than 768px', () => {
    const viewport = stubViewport(true);
    expect(render().componentInstance.isMobile()).toBe(true);
    expect(viewport.queries).toEqual(['(max-width: 767px)']);
  });

  it('starts false on a wider viewport', () => {
    stubViewport(false);
    expect(render().componentInstance.isMobile()).toBe(false);
  });

  it('follows the viewport across the breakpoint in both directions', () => {
    const viewport = stubViewport(false);
    const fixture = render();

    viewport.resize(true);
    fixture.detectChanges();
    expect(fixture.componentInstance.isMobile()).toBe(true);
    expect(fixture.nativeElement.textContent).toBe('true');

    viewport.resize(false);
    expect(fixture.componentInstance.isMobile()).toBe(false);
  });

  it('stops following the viewport once its owner is destroyed', () => {
    const viewport = stubViewport(false);
    const fixture = render();
    const { isMobile } = fixture.componentInstance;

    fixture.destroy();
    viewport.resize(true);

    expect(isMobile()).toBe(false);
  });

  it('is false where matchMedia does not exist', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(render().componentInstance.isMobile()).toBe(false);
  });
});
