// The editable Korean and English copy lives in projects/{ko,en}.json.
// Only plain text is accepted there. Markup and supporting media live here.
function escape(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

const arrow = direction => `<img src="/assets/portfolio/Arrow${direction}.svg" width="24" height="24" alt="">`;
const number = n => String(n).padStart(2, '0');

function results(copy) {
  return `<figure class="study">
    <table>
      <caption>${copy('테스트 평균 절대 오차 (K)', 'Test mean absolute error (K)')} · 19,945 ${copy('분자', 'molecules')} · 68–790 K</caption>
      <thead><tr><th scope="col">${copy('모델','Model')}</th><th scope="col">Random</th><th scope="col">Scaffold</th></tr></thead>
      <tbody>
        <tr><th scope="row">${copy('수업 기준선 (XGBoost)','Course baseline (XGBoost)')}</th><td>27.50</td><td>35.85</td></tr>
        <tr><th scope="row">${copy('+ AI가 제안한 구조 규칙','+ AI-suggested structural rules')}</th><td>26.51</td><td>34.92</td></tr>
        <tr><th scope="row">${copy('가중 앙상블','Weighted ensemble')} (GBDT + GIN)</th><td>24.75</td><td>33.65</td></tr>
      </tbody>
    </table>
    <figcaption>${copy('세 모델 모두 테스트 분자 1,995개 기준입니다. 수치가 낮을수록 오차가 작습니다. 두 개선 모델은 두 분할 모두에서 기준선보다 오차가 작았습니다(부트스트랩 95% 구간).','Each row uses 1,995 test molecules. Lower is better. Both improved models beat the baseline on both splits (95% bootstrap intervals).')}</figcaption>
  </figure>`;
}

function timComparison(copy) {
  return `<figure class="study tim-study">
    <img src="/assets/gallery/sample.webp" loading="lazy" width="630" height="840" alt="${copy('실험에서 만든 사각형 TIM 시편', 'A square TIM sample from the study')}">
    <div>
      <table>
        <caption>${copy('기준 시편과 8회차 시편의 물성 비교', 'Reference sample and round 8 measurements')}</caption>
        <thead><tr><th scope="col">${copy('측정 항목','Property')}</th><th scope="col">${copy('초기 기준','Reference')}</th><th scope="col">${copy('실험군 8회차','Round 8')}</th></tr></thead>
        <tbody>
          <tr><th scope="row">${copy('알루미나 부피분율','Alumina by volume')}</th><td>54.0%</td><td>51.3%</td></tr>
          <tr><th scope="row">${copy('겉보기 열전도도','Apparent thermal conductivity')} <span>W/(m·K)</span></th><td>1.215</td><td>1.218</td></tr>
          <tr><th scope="row">${copy('점도','Viscosity')} <span>Pa·s</span></th><td>122.9</td><td>63.6</td></tr>
        </tbody>
      </table>
      <p>${copy('기준 시편은 초기 15개 중 열전도도가 가장 높았던 시편입니다. 같은 지그에서 측정한 겉보기 열전도도에는 접촉 열저항이 반영됩니다.', 'The reference had the highest thermal conductivity of the 15 initial samples. Both measurements used the same jig and include the effect of thermal contact resistance.')}</p>
    </div>
  </figure>`;
}

function timErrors(copy) {
  return `<figure class="tim-errors">
    <figcaption>${copy('겉보기 열전도도 예측 오차', 'Prediction error for apparent thermal conductivity')}</figcaption>
    <dl>
      <div>
        <dt>${copy('사진에서 측정한 분산도 · 시편 25개 교차검증', 'Measured dispersion · cross-validation on 25 samples')}</dt>
        <dd>RMSE 0.142 → 0.052 W/(m·K) <strong>${copy('63.4% 감소', '63.4% lower')}</strong></dd>
      </div>
      <div>
        <dt>${copy('배합 추천 시점의 추정 분산도 · 실험군 10회', 'Estimated dispersion before mixing · 10 experimental rounds')}</dt>
        <dd>${copy('평균 절대 오차(MAE) 약 21% 감소', 'Mean absolute error (MAE) fell by about 21%')} <span>(p = 0.23)</span></dd>
      </div>
    </dl>
    <p>${copy('알루미나 함량만 사용한 모델과 각각 비교했습니다. 추천 시점의 차이는 통계적으로 유의하지 않았습니다.', 'Each comparison uses an alumina-content-only baseline. The difference before mixing was not statistically significant.')}</p>
  </figure>`;
}

function media(item, copy) {
  if (item.id === 'tim') return timComparison(copy);
  if (item.id === 'molecule') return results(copy);
  if (item.id === 'sync') {
    return `<video id="film" class="project-film" controls playsinline preload="none" poster="/assets/sync-happy.webp" aria-label="${copy('SYNC 소개 영상','SYNC introduction')}" src="/assets/sync-intro.mp4"></video>`;
  }
  const gallery = {
    podo:['podo',2,1,3], clockout:['clock',2,1,3], bolab:['bo',1,3,2]
  }[item.id];
  if (!gallery) return '';
  const [name, ...shots] = gallery;
  const app = name === 'bo' ? 'BO Lab' : item.title;
  return `<div class="project-screens ${name}">${shots.map((n,i) =>
    `<img loading="lazy" decoding="async" src="/assets/shots/${name}-${n}.jpg" alt="${app} ${copy('화면','screen')} ${i+1}">`).join('')}</div>`;
}

export function projectArticle(items, index, text, copy, root) {
  const item = items[index];
  const next = items[(index + 1) % items.length];
  const previous = items[(index + items.length - 1) % items.length];
  const facts = text.facts.map(({label, value}) =>
    `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('');
  const links = text.links.map(({label,href}) => {
    if (!/^(https:\/\/|\/(?!\/))/.test(href)) throw new Error('Invalid link for ' + item.id);
    const film = href === '/assets/sync-intro.mp4';
    const external = href.startsWith('https://');
    return `<a href="${film ? '#film' : escape(href)}"${external ? ' target="_blank" rel="noopener"' : ''}>${escape(label)}${arrow(external ? 'UpRight' : 'Right')}</a>`;
  }).join('');
  const sections = text.sections.map(({heading,paragraphs}) => `<section class="chapter">
    <h2>${escape(heading)}</h2>
    <div>${paragraphs.map(p => `<p>${escape(p)}</p>`).join('')}</div>
  </section>`);
  const visual = media(item, copy);
  if (visual) sections.splice(item.id === 'molecule' ? 2 : 1, 0, visual);
  if (item.id === 'tim') sections.splice(-1, 0, timErrors(copy));

  return `<main class="project" id="top" tabindex="-1">
    <nav class="project-nav" aria-label="${copy('프로젝트 이동','Project navigation')}">
      <a href="${root}portfolio/">${arrow('Left')} ${copy('전체 포트폴리오','All projects')}</a>
      <span>${number(index+1)} / ${number(items.length)}</span>
      <a href="${previous.href}" aria-label="${copy('이전 작품','Previous project')} · ${previous.title}">${arrow('Left')}</a>
      <a href="${next.href}" aria-label="${copy('다음 작품','Next project')} · ${next.title}">${arrow('Right')}</a>
    </nav>
    <article>
      <div class="project-lead">
        <div class="project-title">
          <div class="kind">${escape(item.category)}</div>
          <h1>${item.title}</h1>
          <p>${escape(text.summary)}</p>
        </div>
        <img class="project-cover" src="${item.cover}" width="1000" height="1000" fetchpriority="high" alt="">
        <div class="project-meta">
          ${facts ? `<dl>${facts}</dl>` : ''}
          ${links ? `<div class="project-links">${links}</div>` : ''}
        </div>
      </div>
      ${sections.join('\n')}
    </article>
    <a class="project-next" href="${next.href}">
      <img src="${next.cover}" loading="lazy" width="82" height="82" alt="">
      <span><small>${copy('다음 프로젝트','Next project')}</small>${next.title}</span>
      ${arrow('Right')}
    </a>
  </main>`;
}
