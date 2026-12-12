const header = document.querySelector('header');
const navigation = header.querySelector('.section-nav');
const tabs = [...navigation.querySelectorAll('a')];
const sections = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
const language = header.querySelector('.lang');
const translatedPage = language.getAttribute('href');
let frame = 0;
let activeIndex;

function updateHeader() {
  frame = 0;
  const y = Math.max(0, window.scrollY);
  // A short dead zone keeps trackpad bounce from toggling the tabs.
  const atTop = y < (header.hasAttribute('data-at-top') ? 44 : 10);
  const bottom = Math.ceil(y + innerHeight) >= document.documentElement.scrollHeight - 2;
  const marker = Math.max(navigation.getBoundingClientRect().bottom + 20, innerHeight * .27);
  let active = sections.length - 1;
  if (!bottom) {
    while (active >= 0 && sections[active].getBoundingClientRect().top > marker) active--;
  }
  header.toggleAttribute('data-at-top', atTop);
  if (active !== activeIndex) {
    if (active >= 0) navigation.style.setProperty('--active-tab', active);
    tabs.forEach((tab, index) => {
      if (index === active) tab.setAttribute('aria-current', 'location');
      else tab.removeAttribute('aria-current');
    });
    language.setAttribute('href', translatedPage + (active >= 0 ? tabs[active].hash : ''));
    activeIndex = active;
  }
}

function scheduleUpdate() {
  if (!frame) frame = requestAnimationFrame(updateHeader);
}

window.addEventListener('scroll', scheduleUpdate, {passive:true});
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('pageshow', scheduleUpdate);
window.addEventListener('load', scheduleUpdate);
updateHeader();
requestAnimationFrame(() => header.setAttribute('data-ready', ''));
