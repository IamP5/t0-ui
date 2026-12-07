// Reads and writes one capture as the files of a baseline folder.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { shotFiles, type Capture, type DomCapture, type Shot } from './model';

export function writeCapture(dir: string, route: string, shot: Shot, capture: Capture): void {
  const files = shotFiles(dir, route, shot);
  mkdirSync(dirname(files.png), { recursive: true });
  writeFileSync(files.png, capture.shot);
  for (const [region, png] of Object.entries(capture.crops)) writeFileSync(files.crop(region), png);
  // The dom file goes last: a shot with a dom file is a finished shot.
  writeFileSync(files.dom, `${JSON.stringify(capture.dom, null, 1)}\n`);
}

export function readCapture(dir: string, route: string, shot: Shot): Capture | undefined {
  const files = shotFiles(dir, route, shot);
  if (!existsSync(files.dom) || !existsSync(files.png)) return undefined;
  const dom = JSON.parse(readFileSync(files.dom, 'utf8')) as DomCapture;
  const crops: Record<string, Buffer> = {};
  for (const region of Object.keys(dom.regions)) {
    if (existsSync(files.crop(region))) crops[region] = readFileSync(files.crop(region));
  }
  return { dom, shot: readFileSync(files.png), crops };
}
