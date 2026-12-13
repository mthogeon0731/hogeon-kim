// Keep observing after the first reveal. A card can leave and return at either edge.
export function startMotion() {
  if (!('IntersectionObserver' in window)) return;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const cards = document.querySelectorAll([
    '.bento > .card', '.work:not(#sync) .work-info > *', '.work:not(#sync) > .panel',
    '.mini', '.story', '#about .tl-row', '.gallery-grid', '.dark .intro', '.scard',
    '.contact .cta', '.three > .card'
  ].join(','));
  let observer;
  let lastY, lastTime, margin;
  let first = true;

  function reveal(entries, source) {
    if (source !== observer || !motion.matches) return;
    const y = window.scrollY;
    const now = entries[0].time;
    const distance = y - lastY;
    const fast = !first && Math.abs(distance) > 160 &&
      (Math.abs(distance) > innerHeight || Math.abs(distance) > 3.5 * (now - lastTime));
    const incoming = [];
    for (const entry of entries) {
      if (entry.isIntersecting) {
        incoming.push(entry);
      } else {
        const {target, boundingClientRect, rootBounds} = entry;
        target.dataset.enter = boundingClientRect.top < (rootBounds?.top ?? innerHeight / 2) ? 'above' : 'below';
      }
    }

    // Use layout order, including the asymmetric first grid. Reverse row order on the way up.
    incoming.sort((a,b) => {
      const row = a.boundingClientRect.top - b.boundingClientRect.top;
      return Math.abs(row) < 2 ? a.boundingClientRect.left - b.boundingClientRect.left :
        (distance < 0 ? -row : row);
    });
    const budget = fast ? 100 : first ? 600 : 360;
    const step = Math.min(fast ? 34 : 105, budget / Math.max(1, incoming.length - 1));
    incoming.forEach(({target}, index) => {
      target.style.setProperty('--lag', Math.round(index * step) + 'ms');
      target.dataset.enter = fast ? 'quick' : 'show';
    });
    first = false;
    lastTime = now;
    lastY = y;
  }

  function observe() {
    const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const inset = innerHeight < 500 ? 32 : innerHeight < 720 ? 60 : 78;
    const next = '-' + (header + Math.min(inset, 48)) + 'px 0px -' + inset + 'px';
    if (observer && next === margin) return;
    margin = next;
    observer?.disconnect();
    lastY = window.scrollY;
    lastTime = performance.now();
    observer = new IntersectionObserver(reveal, {rootMargin: margin});
    for (const card of cards) {
      // Start without an exit transition. Otherwise the initial reveal just
      // reverses a one-frame fade and all the cards look visible at once.
      if (first) card.dataset.enter = 'start';
      observer.observe(card);
    }
  }

  function syncMotion() {
    document.documentElement.classList.toggle('motion-ready', motion.matches);
    if (motion.matches) {
      first = true;
      observe();
      window.addEventListener('resize', observe);
    } else {
      window.removeEventListener('resize', observe);
      observer?.disconnect();
      observer = null;
      for (const card of cards) {
        delete card.dataset.enter;
        card.style.removeProperty('--lag');
      }
    }
  }
  motion.addEventListener('change', syncMotion);
  syncMotion();
}
