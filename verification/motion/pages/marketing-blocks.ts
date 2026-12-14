import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Cta01 } from '../../../projects/registry/src/blocks/cta-01/index';
import { Hero01 } from '../../../projects/registry/src/blocks/hero-01/index';
import { LogoCloud01 } from '../../../projects/registry/src/blocks/logo-cloud-01/index';
import { Pricing01 } from '../../../projects/registry/src/blocks/pricing-01/index';

// A landing page: the hero is on the screen at load, and each other block is below it.
@Component({
  selector: 'app-root',
  imports: [Cta01, Hero01, LogoCloud01, Pricing01],
  template: `
    <t0-hero-01 id="hero" />
    <div style="height: 1200px"></div>
    <t0-logo-cloud-01 id="logos" />
    <t0-pricing-01 id="pricing" />
    <div style="height: 600px"></div>
    <t0-cta-01 id="cta" />
    <div style="height: 600px"></div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
