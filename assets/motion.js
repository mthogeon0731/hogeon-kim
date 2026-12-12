// Content stays visible by default, including when a jump skips entire sections.
(() => {
  if (!('IntersectionObserver' in window)) return;

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (motion.matches) document.documentElement.classList.add('motion-ready');
  // Photo and phone panels already have their own scroll-linked transforms.
  const pending = new Set(document.querySelectorAll([
    '.bento > .card:not(.a-stats)', '.pill.label', '.work-info > .card', '.work-info > .links',
    '.term', '.mini', '.story', '.dark .intro', '.scard',
    '.contact .cta', '.three > .card'
  ].join(',')));
  const active = new Set();
  let lastY = window.scrollY;
  let lastTime = performance.now();
  let skipUntil = 0;
  let initial = true;

  // Ignore tiny deltas and bound the idle interval so a single page jump counts.
  function trackSpeed({timeStamp}) {
    const y = window.scrollY;
    const elapsed = Math.min(80, Math.max(8, timeStamp - lastTime));
    if (Math.abs(y - lastY) > 2.4 * elapsed) {
      skipUntil = timeStamp + 140;
      finishReveals();
    }
    lastTime = timeStamp;
    lastY = y;
  }

  function finishReveals() {
    if (!active.size) return;
    for (const item of active) item.dataset.enter = 'done';
    active.clear();
    stopWhenDone();
  }

  const observer = new IntersectionObserver(entries => {
    if (!motion.matches) return;
    for (const entry of entries) {
      const {target, isIntersecting, boundingClientRect, rootBounds} = entry;
      if (!isIntersecting && boundingClientRect.bottom > 0) continue;

      // Each block gets at most one entrance. Going back up never replays it.
      observer.unobserve(target);
      pending.delete(target);
      if (initial || !isIntersecting || !rootBounds || entry.time < skipUntil ||
          boundingClientRect.top < rootBounds.height * .7 || target.matches(':focus-within')) continue;

      target.dataset.enter = 'show';
      active.add(target);
    }
    initial = false;
    stopWhenDone();
  }, {rootMargin:'0px 0px 12px'});

  function stopWhenDone() {
    if (!pending.size && !active.size) window.removeEventListener('scroll', trackSpeed);
  }

  document.addEventListener('animationend', event => {
    if (event.animationName !== 'enter') return;
    active.delete(event.target);
    event.target.dataset.enter = 'done';
    stopWhenDone();
  });

  function syncMotion() {
    if (!motion.matches) document.documentElement.classList.remove('motion-ready');
    observer.disconnect();
    window.removeEventListener('scroll', trackSpeed);
    finishReveals();
    if (!motion.matches || !pending.size) return;
    initial = true;
    lastY = window.scrollY;
    window.addEventListener('scroll', trackSpeed, {passive:true});
    pending.forEach(item => observer.observe(item));
  }
  motion.addEventListener('change', syncMotion);
  syncMotion();
})();
