// A visual shell only. Read the same public module used by the SYNC cards.
(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!motion.matches || !('ResizeObserver' in window) || location.hash || window.scrollY ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;

  const replay = new URLSearchParams(location.search).get('intro') === '1';
  try {
    if (!replay && sessionStorage.getItem('hk:intro')) return;
    sessionStorage.setItem('hk:intro', '1');
  } catch {
    if (!replay && document.referrer.startsWith(location.origin + '/')) return;
  }

  const intro = document.createElement('button');
  intro.type = 'button';
  intro.className = 'cli-intro';
  const skip = document.documentElement.lang === 'ko' ? '건너뛰기' : 'Skip intro';
  intro.innerHTML = `
    <span class="cli-scene">
      <span class="cli-window">
        <span class="cli-bar">
          <span class="cli-lights" aria-hidden="true"></span>
          <span class="cli-title" aria-hidden="true">
            <svg viewBox="0 0 20 16" width="17" height="14" fill="currentColor">
              <path d="M0 2a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2Z"/>
              <path d="M0 5h20v9a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2Z" fill="#b1d9fc"/>
            </svg>
            hogeon-kim — zsh
          </span>
          <span class="cli-site" aria-hidden="true">hogeon-kim.vercel.app</span>
          <span class="cli-skip">${skip} <kbd aria-hidden="true">esc</kbd></span>
        </span>
        <span class="cli-screen" aria-hidden="true" lang="en"><span class="cli-log"></span></span>
      </span>
    </span>`;
  const screen = intro.querySelector('.cli-screen');
  const log = intro.querySelector('.cli-log');
  const inputs = new AbortController();
  let frame, fallback, follow;
  const opening = [];
  function startPage() {
    if (intro.classList.contains('is-leaving')) return;
    intro.classList.add('is-leaving');
    intro.dispatchEvent(new Event('introend'));
  }
  function finish() {
    if (inputs.signal.aborted) return;
    startPage();
    inputs.abort();
    follow?.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(fallback);
    for (const animation of opening) animation.cancel();
    intro.remove();
    if (opening.length) window.dispatchEvent(new Event('introsettled'));
  }

  // Cut a window through the terminal, leaving the real site underneath.
  // The two rectangles wind in opposite directions. The outer button still
  // catches taps until the page reaches its final position.
  function cutout({left, top, right, bottom}) {
    return `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0,
      ${left}px ${top}px, ${left}px ${bottom}px, ${right}px ${bottom}px,
      ${right}px ${top}px, ${left}px ${top}px)`;
  }

  function launch(address) {
    const scene = intro.querySelector('.cli-scene');
    const shell = intro.querySelector('.cli-window');
    const header = document.querySelector('body > header');
    const grid = document.querySelector('#top > .bento');
    if (!header || !grid || !scene.animate || !CSS.supports('clip-path', 'polygon(0 0, 100% 0, 0 100%)')) {
      startPage();
      return;
    }

    // Read geometry once, including the actual wrapped prompt on narrow phones.
    const view = scene.getBoundingClientRect();
    const box = shell.getBoundingClientRect();
    const bar = intro.querySelector('.cli-bar').getBoundingClientRect();
    const link = address.getBoundingClientRect();
    const pane = {left: box.left, top: bar.bottom, right: box.right, bottom: box.bottom};
    const steps = [link, pane, view];
    const timing = {duration: 1120, fill: 'both'};
    const frames = styles => steps.map((rect, i) => ({
      offset: [0, .52, 1][i],
      easing: i === 0 ? 'cubic-bezier(.44,0,.16,1)' : 'cubic-bezier(.42,0,.18,1)',
      ...styles(rect, i)
    }));
    function move(node, keyframes) {
      const animation = node.animate(keyframes, timing);
      opening.push(animation);
      animation.pause();
      animation.currentTime = 0;
    }
    const page = [header, grid].map(node => ({node, bounds: node.getBoundingClientRect()}));
    clearTimeout(fallback);
    fallback = setTimeout(finish, timing.duration + 400);
    window.addEventListener('resize', finish, {signal: inputs.signal});
    intro.classList.add('is-opening');
    try {
      // Match the page's top-left corner and width to each opening. Only
      // transform the first screen, preserving sticky tracks and scroll ranges.
      for (const {node, bounds} of page) {
        move(node, frames(({left, top, right}) => ({
          transformOrigin: `${-bounds.left}px ${-bounds.top}px`,
          transform: `translate(${left}px,${top}px) scale(${(right - left) / view.width})`
        })));
      }
      // Once the page fills the terminal, carry its title bar off the top.
      const sx = view.width / box.width;
      const sy = view.height / (box.height - bar.height);
      move(shell, frames((_, i) => ({
        transformOrigin: '0 0',
        transform: i < 2 ? 'none' :
          `translate(${-box.left}px,${-box.top - bar.height * sy}px) scale(${sx},${sy})`
      })));
      move(scene, frames(rect => ({clipPath: cutout(rect)})));
      startPage();
      // A polygon can paint on a different thread from transforms. Sample
      // both from the same frame so the growing edge never clips the logo.
      const start = performance.now();
      function expand(now) {
        const time = Math.max(0, now - start);
        if (time >= timing.duration) return finish();
        for (const animation of opening) animation.currentTime = time;
        frame = requestAnimationFrame(expand);
      }
      frame = requestAnimationFrame(expand);
    } catch {
      finish();
    }
  }

  // Highlight only the small vocabulary in the excerpt. Source is always text.
  function span(name, text = '') {
    const el = document.createElement('span');
    el.className = name;
    el.textContent = text;
    return el;
  }
  function sourceLine(text, number) {
    const row = span('cli-code');
    row.dataset.line = number;
    const token = /\/\/.*|'[^']*'|\b(?:function|const|let|if|for|return|break|else|null|true|false)\b|\b\d+(?:\.\d+)?\b|\b\w+(?=\()|\b(?:Math|ScrollSequence)\b/g;
    let cursor = 0;
    for (const match of text.matchAll(token)) {
      const word = match[0];
      row.append(text.slice(cursor, match.index));
      cursor = match.index + word.length;
      const kind = word.startsWith('//') ? 'comment' : word.startsWith("'") ? 'string' :
        /^\d/.test(word) ? 'number' : /^(if|for)$/.test(word) ? 'keyword' :
        text[cursor] === '(' || word === 'Math' ? 'function' : 'keyword';
      row.append(span('cli-' + kind, word));
    }
    row.append(text.slice(cursor));
    return row;
  }

  function play(source) {
    if (inputs.signal.aborted) return;
    // Derive the printed ranges and their line numbers from the live source.
    const lines = source.split(/\r?\n/);
    const find = prefix => lines.findIndex(line => line.trimStart().startsWith(prefix));
    const sync = find('const sync = document.querySelector(');
    const ranges = [[find('function schedule()'), find('function measure()') - 2],
      [sync, lines.indexOf('});', sync)]];
    if (ranges.some(([a, b]) => a < 0 || b <= a)) return finish();
    const rows = [];
    for (const [a, b] of ranges) {
      if (rows.length) rows.push(span('cli-gap', '···'));
      for (let i = a; i <= b; i++) rows.push(sourceLine(lines[i], i + 1));
    }

    // Move the log inside the fixed viewport, never the document. Measure
    // after layout, including wrapped lines on narrow screens.
    follow = new ResizeObserver(() => {
      const overflow = Math.max(0, log.offsetHeight - screen.clientHeight);
      log.style.transform = 'translateY(' + -overflow + 'px)';
      screen.classList.toggle('cli-scrolled', overflow > 0);
    });
    follow.observe(log);
    follow.observe(screen);

    function prompt(name = '', args = '') {
      const row = span('cli-prompt');
      row.innerHTML = '<span class="cli-cwd">~/hogeon-kim <span>git:(<b>main</b>)</span></span> <b>❯</b> ';
      const action = span('cli-action', name);
      const rest = span('cli-args', args);
      row.append(action, rest);
      log.append(row);
      return {row, action, rest};
    }

    // Keep a little terminal history on screen before the first keystroke.
    const first = find('const sheetOrder');
    const end = find('function loadImage(');
    const last = lines.indexOf('}', end);
    if (first >= 0 && end > first && last > end) {
      prompt('bat', ' -r ' + (first + 1) + ':' + (last + 1) + ' assets/sequence.js');
      const history = span('cli-listing');
      for (let i = first; i <= last; i++) history.append(sourceLine(lines[i], i + 1));
      log.append(span('cli-file', 'File: assets/sequence.js'), history);
    }

    // Plan key bursts once. An elapsed-time clock keeps pauses independent of FPS.
    const cues = [];
    let elapsed = 0;
    function after(ms, run, keystroke = false) {
      elapsed += ms;
      cues.push({at: elapsed, run, keystroke});
    }
    const caret = span('cli-caret', '█');
    let input;
    function begin() {
      input = prompt();
      input.row.append(caret);
    }
    function type(text, gaps) {
      Array.from(text).forEach((key, i) => {
        after(gaps[i] * (.9 + Math.random() * .2), () => {
          const field = key === ' ' || input.rest.textContent ? input.rest : input.action;
          field.textContent += key;
        }, true);
      });
    }
    const enter = () => caret.remove();

    // Accept a dim zsh history suggestion after the range prefix.
    const range = ranges.map(([a, b]) => '-r ' + (a + 1) + ':' + (b + 1)).join(' ');
    const args = ' ' + range + ' assets/sequence.js';
    const hint = span('cli-hint', args.slice(' -r '.length));
    begin();
    type('bat -r', [146, 69, 48, 53, 119, 58]);
    after(66, () => input.row.append(hint));
    after(195, () => {
      hint.remove();
      input.rest.textContent = args;
    });
    after(152, enter);

    const listing = span('cli-listing');
    after(60, () => log.append(span('cli-file', 'File: assets/sequence.js'), listing));
    for (const row of rows) after(1020 / rows.length, () => listing.append(row));

    // A quick correction while typing, before the command is submitted.
    after(65, begin);
    type('npm ', [125, 77, 61, 48]);
    type('run ', [81, 54, 47, 46]);
    type('bi', [116, 56]);
    after(139, () => { input.rest.textContent = input.rest.textContent.slice(0, -1); });
    type('uild', [78, 49, 47, 68]);
    after(141, enter);
    after(86, () => log.append(span('cli-output', '> build\n> node scripts/build.mjs')));

    // Paste the address in one beat, without accessing the user's clipboard.
    after(102, begin);
    type('open ', [134, 58, 52, 62, 46]);
    after(163, () => { input.rest.textContent += 'https://hogeon-kim.vercel.app'; });
    after(193, () => {
      enter();
      input.rest.classList.add('cli-launch');
    });
    after(107, () => launch(input.rest));

    let started = performance.now();
    let next = 0;
    function tick(now) {
      while (next < cues.length && cues[next].at <= now - started) {
        const cue = cues[next++];
        cue.run();
        // Let output catch up, but never paint several typed keys in one frame.
        if (cue.keystroke && next < cues.length) {
          started = Math.max(started, now + 38 - cues[next].at);
          break;
        }
      }
      if (next < cues.length) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  intro.addEventListener('transitionend', e => {
    if (e.target === intro && e.propertyName === 'opacity') finish();
  });
  intro.addEventListener('click', finish);
  for (const event of ['wheel', 'touchmove', 'pagehide', 'hashchange']) {
    window.addEventListener(event, finish, {signal: inputs.signal, passive: true});
  }
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') event.preventDefault();
    finish();
  }, {signal: inputs.signal});
  motion.addEventListener('change', finish, {signal: inputs.signal});
  const url = new URL('sequence.js', document.currentScript.src);
  document.body.append(intro);
  if (!intro.offsetWidth) return finish();
  fallback = setTimeout(finish, 800);
  fetch(url, {signal: inputs.signal}).then(response => {
    if (!response.ok) throw Error('Source unavailable');
    return response.text();
  }).then(source => {
    clearTimeout(fallback);
    if (inputs.signal.aborted) return;
    fallback = setTimeout(finish, 5900);
    play(source.trimEnd());
  }).catch(finish);
})();
