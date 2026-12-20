import {readFileSync} from 'node:fs';
import {projectArticle} from './project.mjs';

// Each pair is a column (top, bottom) in the archive.
const projects = [
  {id:'sync', title:'SYNC', category:'App'},
  {id:'tim', title:'TIM 배합비 최적화', en:'TIM Optimization', category:'AI & Research', image:'gallery/micrograph.webp'},
  {id:'eecl', title:'서강대학교 EECL', en:'Sogang EECL', category:'Web'},
  {id:'clockout', title:'CLOCK OUT.exe', category:'App'},
  {id:'podo', title:'PODO', category:'App'},
  {id:'blocksite', title:'blocksite', category:'Web'},
  {id:'bolab', title:'BO Lab', category:'App'},
  {id:'molecule', title:'분자 녹는점 예측', en:'Melting Point Prediction', category:'AI & Research'},
  {id:'osc', title:'OSC 서강 캠퍼스', en:'OSC Sogang', category:'Web', image:'gallery/showcase.webp'},
  {id:'attendance', title:'attendance-helper', category:'Tools'}
];

function archive(items, copy, intro) {
  const categories = ['All', 'Web', 'App', 'AI & Research', 'Tools'];
  const filters = categories.map((name, index) =>
    `<button type="button" aria-pressed="${index === 0}">${name}</button>`).join('\n');
  const cards = items.map(({id, title, category, cover, href}) =>
    `<a class="cover" href="${href}" target="_blank" rel="noopener" data-id="${id}" data-category="${category}" aria-describedby="new-tab">
      <span class="art"><img src="${cover}" alt="" width="1000" height="1000" decoding="async"></span>
      <span class="caption">${title}<img src="/assets/portfolio/ArrowUpRight.svg" alt=""></span>
    </a>`).join('\n');

  return `<main id="top" tabindex="-1" class="archive wrap">
  <div class="rail">
    <h1>Portfolio</h1>
    <p>${intro}</p>
    <div class="filters" role="group" aria-label="${copy('작품 분류','Project categories')}">${filters}</div>
    <div class="pager">
      <button type="button" aria-controls="works" aria-label="${copy('이전 작품', 'Previous projects')}" disabled><img src="/assets/portfolio/ArrowLeft.svg" alt=""></button>
      <div class="track" aria-hidden="true"><div></div></div>
      <button type="button" aria-controls="works" aria-label="${copy('다음 작품','Next projects')}"><img src="/assets/portfolio/ArrowRight.svg" alt=""></button>
    </div>
    <span class="status" role="status"></span>
    <span id="new-tab" hidden>${copy('새 탭에서 상세 보기','Opens project in a new tab')}</span>
  </div>
  <div id="works" class="shelf" role="region" aria-label="${copy('작품 목록','Projects')}" tabindex="0">
    ${cards}
  </div>
</main>`;
}

export function portfolioPages(home, en) {
  const copy = (ko, english) => en ? english : ko;
  const lang = copy('ko', 'en');
  const root = copy('/', '/en/');
  const content = JSON.parse(readFileSync('projects/' + lang + '.json','utf8'));
  const fonts = home.match(/<link rel="preconnect"[\s\S]*?(?=<link rel="alternate")/)[0];
  const mast = home.match(/<header>[\s\S]*?<\/header>/)[0]
    .replaceAll(/(?:\.\.\/)?assets\//g, '/assets/')
    .replace('href="portfolio/" data-section="work"', 'href="' + root + 'portfolio/" aria-current="page"')
    .replace(/href="#/g, 'href="' + root + '#');
  const items = projects.map(project => ({
    ...project,
    title:en && project.en || project.title,
    cover:'/assets/' + (project.image || 'portfolio/' + project.id + '.webp'),
    href:root + 'portfolio/' + project.id + '/'
  }));
  const origin = 'https://hogeon-kim.vercel.app';
  const intro = copy('지금까지 만들고, 실험하고, 출시한 것들입니다.', 'Things I’ve built, tested and released.');
  function page(body, item) {
    const path = '/portfolio/' + (item ? item.id + '/' : '');
    const other = copy('/en/', '/') + path.slice(1);
    const header = mast.replace(/class="pill lang" href="[^"]+"/, 'class="pill lang" href="' + other + '"');
    const title = (item?.title || 'Portfolio') + ' · ' + copy('김호건', 'Hogeon Kim');
    const description = item ? content[item.id].summary : intro;
    return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')}">
<meta property="og:title" content="${title}">
<meta property="og:image" content="${origin}${item?.cover || '/assets/og.jpg'}">
<link rel="icon" type="image/svg+xml" href="/assets/logos/favicon.svg">
${fonts}<link rel="alternate" hreflang="ko" href="${origin}${path}">
<link rel="alternate" hreflang="en" href="${origin}/en${path}">
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/theme.css">
<link rel="stylesheet" href="/assets/navigation.css">
<link rel="stylesheet" href="/assets/portfolio.css">
${item ? '<link rel="stylesheet" href="/assets/project.css">' : '<script type="module" src="/assets/portfolio.js"></script>'}
</head>
<body>
<a class="skip-link" href="#top">${copy('본문 바로가기','Skip to content')}</a>
${header}
${body}
</body>
</html>\n`;
  }
  const pages = new Map([[root + 'portfolio/', page(archive(items,copy,intro))]]);
  for (const [index, item] of items.entries()) {
    const text = content[item.id];
    if (!text?.summary || !text.sections?.length || pages.has(item.href)) {
      throw new Error('Missing or duplicate project ' + item.href);
    }
    pages.set(item.href, page(projectArticle(items, index, text, copy, root), item));
  }
  return pages;
}
