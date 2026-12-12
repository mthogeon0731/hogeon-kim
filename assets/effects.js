"use client";

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const observers = new Map();
const handlers = new WeakMap();

// A shared observer gives neighbours entering in the same frame a common order.
function useInView(ref, {threshold, once = true}, onEnter) {
  if (!observers.has(threshold)) {
    const observer = new IntersectionObserver(entries => {
      let index = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < threshold || reduced.matches) continue;
        const handler = handlers.get(entry.target);
        if (!handler) continue;
        if (handler.once) {
          observer.unobserve(entry.target);
          handlers.delete(entry.target);
        }
        handler.callback(index++);
      }
    }, {threshold});
    observers.set(threshold, observer);
  }
  handlers.set(ref, {callback: onEnter, once});
  observers.get(threshold).observe(ref);
}

function Highlight(mark) {
  mark.classList.add('is-waiting');
  useInView(mark, {threshold: .01, once: true}, () => {
    const draw = () => mark.classList.replace('is-waiting', 'is-drawing');
    if (document.readyState === 'complete') draw();
    else window.addEventListener('load', draw, {once: true});
  });
}

function CountUp(stats) {
  const counts = Array.from(stats.querySelectorAll('.count'), node => ({
    node, target: Number(node.textContent)
  }));
  function paint(progress) {
    const eased = 1 - (1 - progress) ** 3;
    for (const {node, target} of counts) {
      const value = String(Math.round(target * eased));
      if (node.textContent !== value) node.textContent = value;
    }
  }

  let frame;
  paint(0);
  useInView(stats, {threshold: .5, once: true}, () => {
    const start = performance.now();
    function tick(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / 1400));
      paint(progress);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  });
  reduced.addEventListener('change', () => {
    cancelAnimationFrame(frame);
    paint(1);
  }, {once: true});
}

function Reveal(item) {
  item.classList.add('reveal-pending');
  useInView(item, {threshold: 0, once: true}, index => {
    item.style.setProperty('--delay', Math.min(index * 90, 450) + 'ms');
    item.classList.replace('reveal-pending', 'reveal-visible');
  });
}

if (!reduced.matches && 'IntersectionObserver' in window) {
  document.querySelectorAll('.hero-txt .highlight').forEach(Highlight);
  document.querySelectorAll('.a-stats .stats').forEach(CountUp);
  document.querySelectorAll('#about .tl-row').forEach(Reveal);

  reduced.addEventListener('change', () => {
    for (const observer of observers.values()) observer.disconnect();
    for (const node of document.querySelectorAll('.is-waiting, .reveal-pending')) {
      node.classList.remove('is-waiting', 'reveal-pending');
    }
  }, {once: true});
}
