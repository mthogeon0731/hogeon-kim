import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

process.chdir(dirname(import.meta.dirname));
for (const dir of ['assets', 'scripts']) {
  for (const file of readdirSync(dir).filter(name => /\.m?js$/.test(name))) {
    execFileSync(process.execPath, ['--check', join(dir, file)], { stdio: 'inherit' });
  }
}

for (const page of ['index.html', 'en/index.html']) {
  const html = readFileSync(page, 'utf8');
  const ids = new Set();
  for (const [, id] of html.matchAll(/\sid="([^"]+)"/g)) {
    if (ids.has(id)) throw new Error(page + ' duplicate id ' + id);
    ids.add(id);
  }
  for (const [, url] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
    if (/^(?:https?:|mailto:)/.test(url)) continue;
    const file = join(dirname(page), url);
    if (file === join('assets', 'Hogeon-Kim-CV.pdf')) continue;
    const valid = url.startsWith('#') ? ids.has(url.slice(1)) : existsSync(file);
    if (!valid) throw new Error(page + ' broken reference ' + url);
  }
}
