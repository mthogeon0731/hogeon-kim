"use client";

// Keep the original markup as the no-script and failed-image fallback.
export function ScrollSequence(panel, { framesPath, frameCount, ext, pad, alt }) {
  if (!panel || panel.hasAttribute('data-no-frames') || !('IntersectionObserver' in window)) return;
  const url = i => framesPath + '/' + String(i + 1).padStart(pad, '0') + '.' + ext;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  function mount() {
    const lifecycle = new AbortController();
    const { signal } = lifecycle;
    const images = [];
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return () => {};
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', alt);
    const still = motion.matches;
    const track = document.createElement('div');
    const stage = document.createElement('div');
    track.className = 'sequence-track';
    stage.className = 'sequence-stage';
    let wanted = 0, drawn = -1, raf = 0, start = 0, distance = 1;
    let resize;

    function reserve() {
      if (track.isConnected) return;
      panel.before(track);
      track.append(stage);
      stage.append(panel);
    }

    function restore() {
      lifecycle.abort();
      near.disconnect();
      resize?.disconnect();
      cancelAnimationFrame(raf);
      if (track.isConnected) track.replaceWith(panel);
      canvas.remove();
      panel.classList.remove('sequence-live', 'sequence-still');
    }

    function draw() {
      raf = 0;
      let index = wanted;
      // A slow connection or a missing intermediate frame must never blank the canvas.
      for (let d = 1; !images[index] && d < frameCount; d++) {
        index = images[wanted - d] ? wanted - d : wanted + d;
      }
      const image = images[index];
      if (!image || drawn === index) return;
      const { width, height } = canvas;
      const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
      const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
      context.clearRect(0, 0, width, height);
      context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
      drawn = index;
      if (!panel.classList.contains('sequence-live')) panel.classList.add('sequence-live');
    }

    function schedule() {
      if (!raf) raf = requestAnimationFrame(draw);
    }

    function onScroll() {
      const progress = Math.max(0, Math.min(1, (scrollY - start) / distance));
      const next = Math.min(frameCount - 1, Math.floor(progress * frameCount));
      if (next === wanted) return;
      wanted = next;
      schedule();
    }

    function measure() {
      const rect = canvas.getBoundingClientRect();
      // A square source never needs more pixels than its native resolution.
      const side = Math.min(rect.width, rect.height);
      const size = Math.min(images[still ? wanted : 0].naturalWidth, Math.round(side * devicePixelRatio));
      const width = size, height = size;
      if (width !== canvas.width || height !== canvas.height) {
        canvas.width = width;
        canvas.height = height;
        drawn = -1;
      }
      if (!still) {
        start = track.getBoundingClientRect().top + scrollY;
        distance = Math.max(1, track.offsetHeight - stage.offsetHeight);
        onScroll();
      }
      schedule();
    }

    const pending = new Set(Array.from({ length: frameCount - 1 }, (_, i) => i + 1));
    function loadNext() {
      if (signal.aborted || !pending.size) return;
      // When the visitor jumps ahead, the next free slot loads that angle first.
      const i = pending.has(wanted) ? wanted : pending.values().next().value;
      pending.delete(i);
      load(i);
    }

    function load(i) {
      const image = new Image();
      image.decoding = 'async';
      image.src = url(i);
      image.decode().then(() => {
        if (signal.aborted) return;
        images[i] = image;
        if (still || i === 0) {
          if (still) {
            panel.classList.add('sequence-still');
            wanted = i;
          } else {
            reserve();
            window.addEventListener('scroll', onScroll, { passive: true, signal });
          }
          panel.append(canvas);
          measure();
          window.addEventListener('resize', measure, { signal });
          resize = new ResizeObserver(measure);
          resize.observe(canvas);
          if (!still) resize.observe(document.body);
          if (!still) for (let slot = 0; slot < 3; slot++) loadNext();
        } else {
          if (Math.abs(wanted - i) < Math.abs(wanted - drawn)) schedule();
          loadNext();
        }
      }, () => {
        if (signal.aborted) return;
        if (still || i === 0) restore();
        else loadNext();
      });
    }

    // Only reserve height for the exact first file verified by the static build.
    // An override (e.g. a new path) keeps the static layout until its image loads.
    if (!still && panel.dataset.frames === url(0)) reserve();
    const near = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      near.disconnect();
      load(still ? Math.floor(frameCount / 2) : 0);
    }, { rootMargin: '100% 0px' });
    near.observe(track.isConnected ? track : panel);
    return restore;
  }

  let dispose = mount();
  motion.addEventListener('change', () => {
    dispose();
    dispose = mount();
  });
}

const sync = document.querySelector('[data-sequence="sync"]');
ScrollSequence(sync, {
  framesPath: '/sequences/sync',
  frameCount: 90,
  ext: 'webp',
  pad: 4,
  alt: sync?.querySelector('img')?.alt || 'SYNC'
});
