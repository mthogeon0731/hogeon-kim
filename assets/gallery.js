const gallery = document.getElementById('gallery');
const grid = gallery.querySelector('.gallery-grid');
const filters = gallery.querySelector('.gallery-filters');
const pager = gallery.querySelector('.gallery-pager');
const range = pager.querySelector('.gallery-count');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const viewer = gallery.querySelector('dialog');
const frame = viewer.querySelector('img');
const photos = Array.from(grid.children);
const perPage = 4;
const number = n => String(n).padStart(2, '0');
let selection = photos;
let page = 0;
let current = 0;

// Without JS every photo is an ordinary link, in the same four-photo spreads.
function showPage(index, animate = true) {
  const count = Math.ceil(selection.length / perPage);
  page = (index + count) % count;
  const start = page * perPage;
  const items = selection.slice(start, start + perPage);
  grid.replaceChildren(...items);
  range.textContent =
    number(start + 1) + ' – ' + number(start + items.length) + ' / ' + number(selection.length);
  range.style.setProperty('--portion', 100 / count + '%');
  range.style.setProperty('--position', (count > 1 ? page * 100 / (count - 1) : 0) + '%');
  for (const button of pager.querySelectorAll('button')) button.hidden = count < 2;
  grid.classList.toggle('is-changing', animate && !reducedMotion.matches);
}
filters.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.getAttribute('aria-pressed') === 'true') return;
  const group = button.dataset.filter;
  for (const item of filters.children) item.setAttribute('aria-pressed', String(item === button));
  selection = group === 'all' ? photos : photos
    .filter(photo => photo.dataset.group === group)
    .sort((a, b) => a.dataset.order - b.dataset.order);
  showPage(0);
});
pager.addEventListener('click', event => {
  const button = event.target.closest('[data-step]');
  if (button) showPage(page + Number(button.dataset.step));
});

function showPhoto(index) {
  const direction = Math.sign(index - current);
  current = (index + selection.length) % selection.length;
  const photo = selection[current];
  // Reuse the thumbnail while loading the requested full-size photo.
  frame.alt = photo.querySelector('img').alt;
  frame.src = photo.querySelector('img').src;
  if (viewer.open && !reducedMotion.matches && frame.animate) {
    frame.getAnimations().forEach(animation => animation.cancel());
    frame.animate([
      { opacity: .6, transform: 'translateX(' + (direction * 10) + 'px)' },
      { opacity: 1, transform: 'translateX(0)' }
    ], { duration: 200, easing: 'ease-out' });
  }
  const full = new Image();
  full.src = photo.href;
  full.decode().then(() => {
    if (viewer.open && photo === selection[current]) frame.src = full.src;
  }, () => {}); // If a large file is unavailable keep the preview.
  for (const tag of ['small', 'strong']) {
    viewer.querySelector(tag).textContent = photo.querySelector(tag).textContent;
  }
  viewer.querySelector('.gallery-count').textContent = number(current + 1) + ' / ' + number(selection.length);
}

grid.addEventListener('click', event => {
  const photo = event.target.closest('a');
  if (!photo || !viewer.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  showPhoto(selection.indexOf(photo));
  viewer.showModal();
});
viewer.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button?.dataset.step) showPhoto(current + Number(button.dataset.step));
  else if (button || event.target === viewer) viewer.close();
});
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showPhoto(current + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
viewer.addEventListener('close', () => {
  frame.removeAttribute('src');
  const currentPage = Math.floor(current / perPage);
  if (page !== currentPage) showPage(currentPage, false);
  selection[current].focus({ preventScroll: true });
});

// A horizontal gesture changes the spread or photo, never the page's vertical scroll.
function swipe(element, change) {
  let start;
  element.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  element.addEventListener('touchend', event => {
    if (!start || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.6 * Math.abs(dy) && !(window.visualViewport?.scale > 1)) {
      change(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
}
swipe(grid, step => { if (selection.length > perPage) showPage(page + step); });
swipe(frame, step => showPhoto(current + step));

showPage(0, false);
filters.hidden = pager.hidden = false;
