// Leave anchor positions and the sticky header independent of the reveal effects.
(() => {
  if (!('IntersectionObserver' in window)) return;

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const targets = document.querySelectorAll([
    '.bento > .card', '.pill.label', '.work-info > .card', '.work-info > .links',
    '.panel', '.term', '.mini', '.story', '.tl-row', '.dark .intro', '.scard',
    '.contact .cta', '.three > .card'
  ].join(','));

  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting, boundingClientRect, rootBounds} of entries) {
      if (!motion.matches || !rootBounds) continue;
      const top = boundingClientRect.top;
      if (!isIntersecting) {
        // Re-arm below the fold only. Reading back up never hides previous cards.
        if (top >= rootBounds.bottom) target.dataset.enter = 'waiting';
        else target.removeAttribute('data-enter');
      } else if (target.dataset.enter === 'waiting') {
        // A fast jump, anchor or keyboard focus should show the destination immediately.
        if (top < rootBounds.height * .6 || target.matches(':focus-within')) {
          target.removeAttribute('data-enter');
        } else {
          target.dataset.enter = 'show';
        }
      }
    }
  });

  function syncMotion() {
    observer.disconnect();
    for (const target of targets) {
      target.removeAttribute('data-enter');
      if (motion.matches) observer.observe(target);
    }
  }

  motion.addEventListener('change', syncMotion);
  syncMotion();
})();
