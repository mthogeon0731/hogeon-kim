const header = document.querySelector('header');
const navigation = header.querySelector('.section-nav');
const tabs = [...navigation.querySelectorAll('a')];
const sections = tabs.map(tab => document.getElementById(tab.dataset.section || tab.hash.slice(1)));
const language = header.querySelector('.lang');
const translatedPage = language.getAttribute('href');
let sectionStarts;
let pageEnd;
let atTop = false;
let activeIndex;

// Browsers without CSS scroll timelines still get the progress line and phone spread.
const nativeTimelines = CSS.supports('animation-timeline: view()') &&
  CSS.supports('animation-range: cover 5% cover 45%');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const scrollVisuals = nativeTimelines ? [] : Array.from(document.querySelectorAll('.phones, .a-lab'));
let ranges = [];

// Measure only when the layout changes. The sliding tabs aren't a stable reference.
function measureSections() {
  const root = document.documentElement;
  const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const marker = Math.max(padding + 1, innerHeight * .27);
  const y = window.scrollY;
  sectionStarts = sections.map(section => y + section.getBoundingClientRect().top - marker);
  pageEnd = root.scrollHeight - innerHeight - 2;
  ranges = scrollVisuals.map(group => {
    const box = group.getBoundingClientRect();
    const graph = group.classList.contains('a-lab');
    const length = box.height + innerHeight;
    const start = box.top + y - innerHeight + (graph ? 0 : length * .07);
    return { group, graph, start, distance: length * (graph ? .58 : .43) };
  });
  updateHeader();
}

function updateHeader() {
  const y = Math.max(0, window.scrollY);
  if (!nativeTimelines && motion.matches) {
    header.style.setProperty('--read', Math.min(1, y / Math.max(1, pageEnd + 2)));
    for (const range of ranges) {
      const progress = Math.max(0, Math.min(1, (y - range.start) / range.distance));
      if (progress === range.last) continue;
      range.last = progress;
      if (range.graph) {
        range.group.style.setProperty('--zoom', 1.1 - .1 * progress);
      } else {
        range.group.style.setProperty('--fold', 1 - progress * progress * (3 - 2 * progress));
      }
    }
  }
  // A short dead zone keeps trackpad bounce from toggling the tabs.
  const hideTabs = y < (atTop ? 44 : 10);
  if (hideTabs !== atTop) {
    atTop = hideTabs;
    header.toggleAttribute('data-at-top', atTop);
  }

  let active = sections.length - 1;
  if (y < pageEnd) {
    while (active >= 0 && y < sectionStarts[active]) active--;
  }
  if (active !== activeIndex) {
    if (active >= 0) navigation.style.setProperty('--active-tab', active);
    tabs.forEach((tab, index) => {
      if (index === active) tab.setAttribute('aria-current', 'location');
      else tab.removeAttribute('aria-current');
    });
    language.setAttribute('href', translatedPage + (active >= 0 ? '#' + sections[active].id : ''));
    activeIndex = active;
  }
}

measureSections();
if (!nativeTimelines) {
  motion.addEventListener('change', measureSections);
  // Recheck the graph if a font or image loaded while the grid was scaled.
  window.addEventListener('introsettled', measureSections, {once:true});
}
window.addEventListener('scroll', updateHeader, {passive:true});
window.addEventListener('resize', measureSections);
window.addEventListener('pageshow', measureSections);
if ('ResizeObserver' in window) {
  const observer = new ResizeObserver(measureSections);
  observer.observe(document.body);
  sections.forEach(section => observer.observe(section));
}
document.fonts.ready.then(measureSections);
requestAnimationFrame(() => header.setAttribute('data-ready', ''));
