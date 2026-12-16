"use client";

// Nine angles per sheet, interleaved so the first two cover the entire rotation.
const sheetOrder = [0, 9, 5, 2, 7, 4, 1, 8, 3, 6];
const columns = 3;
// Each decoded 1440px sheet holds ~8 MB. Phones and low-memory devices keep the
// first five (every other angle); draw() falls back to the nearest one.
const sheetLimit = matchMedia('(max-width: 700px)').matches || (navigator.deviceMemory || 8) <= 4
  ? 5 : sheetOrder.length;

function loadImage(src) {
  const image = new Image();
  image.decoding = 'async';
  image.src = src;
  return image.decode().then(() => image);
}

// The scroll track adds ~1.5 screens above every later section, so a deep link
// such as /#gallery would land too high. Re-land until the reader takes over.
function keepFragment(track) {
  const id = decodeURIComponent(location.hash.slice(1));
  const target = id && document.getElementById(id);
  if (!target || !(track.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
  let taken = false;
  const take = () => { taken = true; };
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    addEventListener(type, take, { once: true, passive: true });
  }
  const land = () => { if (!taken && location.hash === '#' + id) target.scrollIntoView({ behavior: 'instant' }); };
  land();
  document.fonts?.ready.then(land);
  if (document.readyState === 'complete') requestAnimationFrame(land);
  else addEventListener('load', () => requestAnimationFrame(land), { once: true });
}

export function ScrollSequence(panel, { framesPath, frameCount, ext, pad, alt }) {
  if (!panel || panel.hasAttribute('data-no-frames') || !('IntersectionObserver' in window)) return;
  const url = i => framesPath + '/' + String(i + 1).padStart(pad, '0') + '.' + ext;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  function mount() {
    const still = motion.matches;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return () => {};
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', alt);
    const track = document.createElement('div');
    const stage = document.createElement('div');
    track.className = 'sequence-track';
    stage.className = 'sequence-stage';
    const info = panel.parentElement.querySelector(':scope > .work-info');
    const card = info?.querySelector('.card');
    const desc = card?.querySelector('.w-desc');
    const list = desc?.querySelector('ul');
    const meta = card?.querySelector('.w-meta');
    const links = info?.querySelector('.links');
    const more = document.createElement('div');
    more.className = 'sequence-more card';
    const bullets = document.createElement('div');
    bullets.className = 'w-desc sequence-bullets';
    const previews = [];
    const initial = still ? Math.floor(frameCount / 2) : 0;
    let active = false, disposed = false, loading = false;
    let start = 0, distance = 1, target = initial, drawn = -1, raf = 0;
    let original, detail, detailIndex = -1, detailTimer, releaseTimer;
    let nextSheet = 0, fetching = false, nativeSize = 0;
    let progress = 0, zoomedAt = -1;

    function reserve() {
      if (track.isConnected) return;
      (info || panel).before(track);
      track.append(stage);
      if (info) stage.append(info);
      stage.append(panel);
      fitPair();
      layout?.observe(stage);
      document.fonts?.ready.then(() => { if (!disposed) fitPair(); });
    }

    function restoreText() {
      if (!more.isConnected) return;
      if (links?.parentElement === more) info.append(links);
      if (list) desc.append(list);
      card.append(desc, meta);
      more.remove();
    }

    // A single sticky grid keeps the explanation and phones together. Fit the
    // text on layout changes only. Extra details flow below it on small screens,
    // so neither column needs its own scrollbar or a truncated paragraph.
    function fitPair() {
      if (!desc || !meta) return;
      restoreText();
      stage.classList.remove('compact');
      const height = stage.clientHeight;
      const stacked = getComputedStyle(stage).getPropertyValue('--stacked').trim() === '1';
      const gap = parseFloat(getComputedStyle(stage).rowGap);
      const space = stacked ? height - Math.min(stage.clientWidth, height * .46) - gap : height;
      if (info.offsetHeight <= space) return;
      stage.classList.add('compact');
      if (info.offsetHeight <= space) return;
      if (list) {
        bullets.append(list);
        more.append(bullets);
      }
      more.append(meta);
      track.after(more);
      if (info.offsetHeight > space) {
        if (list) desc.append(list);
        more.replaceChildren(desc, meta);
      }
      // In a very short window, keep the title and phones together and let
      // the actions flow before the remaining copy, outside the sticky area.
      if (links && info.offsetHeight > space) more.prepend(links);
    }

    function schedule() {
      if (active && original && !raf) raf = requestAnimationFrame(draw);
    }

    function draw() {
      raf = 0;
      if (!nativeSize || !canvas.isConnected) return;
      // Zoom the live pair independently of frame decoding. Never scale outside
      // the fitted square, even on small screens or while reversing direction.
      if (!still && zoomedAt !== progress) {
        const ease = progress * progress * (3 - 2 * progress);
        canvas.style.transform = 'scale(' + (1 - .1 * ease) + ')';
        zoomedAt = progress;
      }
      let i = target;
      // Use the closest decoded angle while the remaining sheets arrive.
      if (i !== initial && i !== detailIndex && !previews[i]) {
        i = initial;
        for (let d = 1; d < frameCount; d++) {
          if (previews[target - d]) { i = target - d; break; }
          if (previews[target + d]) { i = target + d; break; }
        }
      }
      const full = i === initial ? original : i === detailIndex ? detail : null;
      const key = full ? i + frameCount : i;
      if (drawn === key) return;
      // Let the compositor scale the small moving image. Use the high-DPI
      // buffer only for the static first frame or a settled, sharp angle.
      const size = full ? nativeSize : Math.min(nativeSize, previews[i].side);
      if (size !== canvas.width || size !== canvas.height) {
        canvas.width = canvas.height = size;
      } else {
        context.clearRect(0, 0, size, size);
      }
      if (full) {
        context.drawImage(full, 0, 0, size, size);
      } else {
        const { image, x, y, side } = previews[i];
        context.drawImage(image, x, y, side, side, 0, 0, size, size);
      }
      drawn = key;
      if (!panel.classList.contains('sequence-live')) panel.classList.add('sequence-live');
    }

    // Only decode a large still after motion has stopped. Stale requests cannot paint.
    function settle() {
      const i = target;
      if (!active || i === initial || i === detailIndex) return;
      loadImage(url(i)).then(image => {
        if (!active || target !== i) return;
        detail = image;
        detailIndex = i;
        schedule();
      }, () => {}); // The preview stays visible if the full-size image is unavailable.
    }

    function onScroll() {
      const p = Math.max(0, Math.min(1, (scrollY - start) / distance));
      if (p !== progress) {
        progress = p;
        schedule();
      }
      const next = Math.min(frameCount - 1, Math.floor(p * frameCount));
      if (next === target) return;
      target = next;
      clearTimeout(detailTimer);
      detailTimer = setTimeout(settle, 150);
    }

    function measure() {
      // Size the square itself, not a stretched canvas inside a cropped photo.
      const edge = Math.min(panel.clientWidth, panel.clientHeight);
      if (!edge) return;
      const size = Math.min(original.naturalWidth, Math.round(edge * devicePixelRatio));
      if (size !== nativeSize || canvas.style.width !== edge + 'px') {
        canvas.style.width = canvas.style.height = edge + 'px';
        nativeSize = size;
        drawn = -1;
      }
      if (!still) {
        start = track.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(stage).top);
        distance = Math.max(1, track.offsetHeight - stage.offsetHeight);
        onScroll();
      }
      schedule();
    }

    function preload() {
      if (!active || fetching || nextSheet === sheetLimit) return;
      const sheet = sheetOrder[nextSheet++];
      fetching = true;
      loadImage(framesPath + '/preview-' + sheet + '.webp').then(image => {
        if (disposed) return;
        const side = image.naturalWidth / columns;
        for (let cell = 0; cell < columns * columns; cell++) {
          const i = cell * sheetOrder.length + sheet;
          if (i < frameCount) previews[i] = {
            image, side, x: (cell % columns) * side, y: Math.floor(cell / columns) * side
          };
        }
        schedule();
      }, () => {}).finally(() => {
        fetching = false;
        preload();
      });
    }

    const layout = 'ResizeObserver' in window ? new ResizeObserver(fitPair) : null;
    const resize = 'ResizeObserver' in window ? new ResizeObserver(measure) : null;
    function activate() {
      if (still) panel.classList.add('sequence-still');
      else reserve();
      if (!canvas.isConnected) panel.append(canvas);
      measure();
      resize?.observe(panel);
      if (!still) {
        resize?.observe(document.body);
        window.addEventListener('scroll', onScroll, { passive: true });
        preload();
      }
      window.addEventListener('resize', measure);
    }

    function pause() {
      active = false;
      resize?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(raf);
      raf = 0;
      clearTimeout(detailTimer);
      // Keep quick reversals instant, then drop decoded frames away from SYNC.
      releaseTimer = setTimeout(() => {
        previews.length = 0;
        nextSheet = 0;
        detail = null;
        detailIndex = -1;
      }, 1800);
    }

    function restore() {
      disposed = true;
      near.disconnect();
      pause();
      clearTimeout(releaseTimer);
      layout?.disconnect();
      restoreText();
      if (track.isConnected) track.replaceWith(...stage.children);
      canvas.remove();
      panel.classList.remove('sequence-live', 'sequence-still');
    }

    if (!still && panel.dataset.frames === url(0)) {
      reserve();
      keepFragment(track);
    }
    const near = new IntersectionObserver(entries => {
      const visible = entries[entries.length - 1].isIntersecting;
      if (visible === active || disposed) return;
      if (!visible) return pause();
      clearTimeout(releaseTimer);
      active = true;
      if (original) return activate();
      if (loading) return;
      loading = true;
      loadImage(url(initial)).then(image => {
        original = image;
        if (active) activate();
      }, restore);
    }, { rootMargin: '130% 0px' });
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
