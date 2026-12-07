import { Component } from '@angular/core';
import qrcode from 'qrcode-generator';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';

// Draws what react-qr-code draws: no quiet zone, one unit square per module, light ones then dark ones.
function qrPaths(value: string): { readonly modules: number; readonly light: string; readonly dark: string } {
  const code = qrcode(0, 'M');
  code.addData(value);
  code.make();
  const modules = code.getModuleCount();
  const light: string[] = [];
  const dark: string[] = [];
  for (let row = 0; row < modules; row++) {
    for (let column = 0; column < modules; column++) {
      (code.isDark(row, column) ? dark : light).push(`M ${column} ${row} l 1 0 0 1 -1 0 Z`);
    }
  }
  return { modules, light: light.join(' '), dark: dark.join(' ') };
}

@Component({
  selector: 't0-qr-connect',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle],
  template: `
    <div t0Card>
      <div t0CardContent class="flex justify-center pt-6">
        <div class="rounded-xl border bg-white p-4">
          <svg height="160" width="160" [attr.viewBox]="'0 0 ' + qr.modules + ' ' + qr.modules">
            <path [attr.d]="qr.light" fill="#FFFFFF" />
            <path [attr.d]="qr.dark" fill="#000000" />
          </svg>
        </div>
      </div>
      <div t0CardHeader class="text-center">
        <div t0CardTitle>Scan to connect your mobile device</div>
        <div t0CardDescription>Open the Ledger mobile app and scan this code to link your device.</div>
      </div>
      <div t0CardFooter>
        <button t0Button variant="secondary" class="w-full">Got it</button>
      </div>
    </div>
  `,
})
export class QrConnect {
  protected readonly qr = qrPaths('https://ledger.app/connect/jd-4829');
}
