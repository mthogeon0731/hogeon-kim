const shelf = document.querySelector('.shelf');
const archive = document.querySelector('.archive');
const cards = [...shelf.querySelectorAll('.cover')];
const filters = [...document.querySelectorAll('.filters button')];
const pager = document.querySelector('.pager');
const [prev, next] = pager.querySelectorAll('button');
const thumb = pager.querySelector('.track div');
const status = document.querySelector('.status');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let end = 0, stride = 1, width = 0;
let position = 0, target = 0, velocity = 0, frame = 0, lastTime = 0;

function progress() {
  const pos = Math.max(0, Math.min(end, shelf.scrollLeft));
  if (prev.disabled !== (pos < 1)) prev.disabled = pos < 1;
  if (next.disabled !== (end - pos < 1)) next.disabled = end - pos < 1;
  thumb.style.transform = 'translateX(' + (100 * pos / width) + '%)';
}

function measure() {
  const first = shelf.querySelector('.cover:not([hidden])');
  if (!first) return;
  stride = first.getBoundingClientRect().width + parseFloat(getComputedStyle(shelf).columnGap);
  width = shelf.clientWidth || 1;
  end = Math.max(0, shelf.scrollWidth - width);
  pager.hidden = end < 1;
  thumb.style.width = 100 * width / (width + end) + '%';
  progress();
}

function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  velocity = 0;
}

// A critically damped spring keeps successive wheel ticks flowing together.
// Integrate in fractional pixels so scrollLeft rounding can't stall the tail.
function glide(time) {
  const dt = Math.min(50, Math.max(0, time - lastTime)) / 1000;
  lastTime = time;
  const rate = 24;
  const offset = position - target;
  const decay = Math.exp(-rate * dt);
  const impulse = (velocity + rate * offset) * dt;
  position = target + (offset + impulse) * decay;
  velocity = (velocity - rate * impulse) * decay;
  if (Math.abs(target - position) < .35 || reduce.matches) {
    shelf.scrollLeft = target;
    stop();
    return;
  }
  shelf.scrollLeft = position;
  frame = requestAnimationFrame(glide);
}

function move(x) {
  target = Math.min(end, Math.max(0, x));
  if (reduce.matches) {
    stop();
    shelf.scrollLeft = target;
    return;
  }
  if (frame) return;
  position = shelf.scrollLeft;
  if (target === position) return;
  lastTime = performance.now();
  frame = requestAnimationFrame(glide);
}

function step(dir) {
  // Only the buttons and arrow keys navigate by column.
  if (frame && (target - position) * dir < 0) stop();
  const pos = frame ? target : shelf.scrollLeft;
  const column = dir > 0 ? Math.floor((pos + 1) / stride) : Math.ceil((pos - 1) / stride);
  move((column + dir) * stride);
}

archive.addEventListener('wheel', e => {
  if (e.ctrlKey || e.metaKey || !end) return;
  // Leave horizontal trackpad gestures and Shift + wheel to the browser.
  const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? width : 1;
  if (e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) {
    if (frame) stop();
    return;
  }
  if (!shelf.contains(e.target) && document.documentElement.scrollHeight > innerHeight + 2) return;
  e.preventDefault();
  const distance = e.deltaY * unit;
  // A reversal should respond at the current position, even mid-glide.
  if (frame && (target - position) * distance < 0) stop();
  move((frame ? target : shelf.scrollLeft) + distance);
}, {passive:false});

shelf.addEventListener('scroll', progress, {passive:true});
shelf.addEventListener('pointerdown', stop, {passive:true});
prev.addEventListener('click', () => step(-1));
next.addEventListener('click', () => step(1));
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey || !end) return;
  const direction = {ArrowLeft:-1, ArrowRight:1}[e.key];
  if (!direction && e.key !== 'Home' && e.key !== 'End') return;
  e.preventDefault();
  if (shelf.contains(document.activeElement)) shelf.focus({preventScroll:true});
  if (direction) step(direction);
  else move(e.key === 'Home' ? 0 : end);
});
for (const button of filters) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    stop();
    for (const item of filters) item.setAttribute('aria-pressed', String(item === button));
    let count = 0;
    for (const card of cards) {
      card.hidden = button !== filters[0] && button.textContent !== card.dataset.category;
      if (!card.hidden) count++;
    }
    shelf.classList.toggle('few', count <= 3);
    shelf.scrollLeft = 0;
    status.textContent = document.documentElement.lang === 'ko' ? '작품 ' + count + '개' : count + ' projects';
    measure();
    if (!reduce.matches) shelf.animate([{opacity:.5,transform:'translateX(6px)'}, {opacity:1,transform:'none'}], {duration:225,easing:'ease-out'});
  });
}

measure();
new ResizeObserver(() => { stop(); measure(); }).observe(shelf);
window.addEventListener('pageshow', measure);
