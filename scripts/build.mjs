import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

process.chdir(dirname(import.meta.dirname));
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/en', { recursive: true });
cpSync('assets', 'dist/assets', {
  recursive: true,
  // The public CV URL is a Vercel redirect, never a local PDF.
  filter: path => !path.endsWith('.pdf')
});
// Copy only sequences used on a page, never archived or experimental renders.
for (const page of ['index.html', 'en/index.html']) {
  const html = readFileSync(page, 'utf8').replace(/data-sequence="([\w-]+)"/g, (attr, slug) => {
    const source = join('public/sequences', slug);
    const target = join('dist/sequences', slug);
    if (!existsSync(join(source, '0001.webp'))) return attr + ' data-no-frames';
    if (!existsSync(target)) {
      cpSync(source, target, {
        recursive: true,
        filter: path => path === source || /[\\/](?:\d{4}|preview-\d+)\.webp$/.test(path)
      });
    }
    return attr + ` data-frames="/sequences/${slug}/0001.webp"`;
  });
  writeFileSync(join('dist', page), html);
}
