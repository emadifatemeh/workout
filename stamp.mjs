/* Gives the service worker a new version whenever a file of the app changes, so phones pick the update up. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const sw = readFileSync('public/sw.js', 'utf8'), files = eval(/const FILES = (\[.*?\]);/s.exec(sw)[1]);
const h = createHash('sha256').update(sw.replace(/const V = '.*?'/, ''));
for (const f of files) h.update(readFileSync('public' + (f === '/' ? '/index.html' : f)));
writeFileSync('public/sw.js', sw.replace(/const V = '.*?'/, `const V = 'workout-${h.digest('hex').slice(0, 12)}'`));
