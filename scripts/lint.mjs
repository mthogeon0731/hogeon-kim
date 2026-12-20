import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { portfolioPages } from './portfolio.mjs';

process.chdir(dirname(import.meta.dirname));
for (const dir of ['assets', 'scripts']) {
  for (const file of readdirSync(dir).filter(name => /\.m?js$/.test(name))) {
    execFileSync(process.execPath, ['--check', join(dir, file)], { stdio: 'inherit' });
  }
}

for (const page of ['index.html', 'en/index.html']) {
  const html = readFileSync(page, 'utf8');
  const en = page.startsWith('en/');
  const pages = portfolioPages(html, en);
  const archive = pages.get(en ? '/en/portfolio/' : '/portfolio/');
  const cards = [...archive.matchAll(/<a class="cover" href="([^"]+)" target="_blank" rel="noopener"/g)];
  if (new Set(cards.map(m => m[1])).size !== pages.size - 1) throw new Error('Missing project tab');
  for (const [route, body] of pages) {
    for (const [, url] of body.matchAll(/\s(?:src|href|poster)="([^"]+)"/g)) {
      if (url.startsWith('/assets/') && !existsSync(url.slice(1))) throw new Error(route + ' missing ' + url);
      if (url.startsWith('#') && !body.includes('id="' + url.slice(1) + '"')) throw new Error(route + ' missing ' + url);
      if (/^\/(en\/)?portfolio\//.test(url) && !pages.has(url.replace(/^\/(en\/)?/, en ? '/en/' : '/'))) {
        throw new Error(route + ' missing project ' + url);
      }
    }
  }
  const ids = new Set();
  for (const [, id] of html.matchAll(/\sid="([^"]+)"/g)) {
    if (ids.has(id)) throw new Error(page + ' duplicate id ' + id);
    ids.add(id);
  }
  for (const [, url] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
    if (/^(?:https?:|mailto:)/.test(url) || url === 'portfolio/') continue;
    const file = join(dirname(page), url);
    if (file === join('assets', 'Hogeon-Kim-CV.pdf')) continue;
    const valid = url.startsWith('#') ? ids.has(url.slice(1)) : existsSync(file);
    if (!valid) throw new Error(page + ' broken reference ' + url);
  }
}
