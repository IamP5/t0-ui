import { Component } from '@angular/core';
import { JsonViewer } from '@/components/ui/json-viewer/json-viewer';

@Component({
  selector: 'docs-json-viewer-demo',
  imports: [JsonViewer],
  template: `<div t0JsonViewer aria-label="Order" name="order" class="max-w-md" [value]="order" [defaultExpandedDepth]="2"></div>`,
})
export class JsonViewerDemo {
  protected readonly order = {
    id: 'ord_4821',
    total: 129.5,
    paid: true,
    coupon: null,
    customer: {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      address: { street: '12 St James Square', city: 'London', postcode: 'SW1Y 4JH' },
    },
    items: [
      { sku: 'chair-oak', quantity: 2, price: 49.75 },
      { sku: 'lamp-brass', quantity: 1, price: 30 },
    ],
    tags: [],
  };
}
