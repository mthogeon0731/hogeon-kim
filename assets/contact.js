// Keep the mailto link usable until the copy button is ready.
const link = document.querySelector('.contact-action .copy-email');
const status = document.querySelector('.contact-action .copy-status');
const email = link.getAttribute('href').slice('mailto:'.length);
const button = document.createElement('button');
button.type = 'button';
button.className = link.className;
button.textContent = link.textContent;
button.title = link.dataset.label;
button.setAttribute('aria-label', button.textContent + ' ' + link.dataset.label);
button.insertAdjacentHTML('beforeend', `
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none"
       stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <g>
      <rect x="8" y="8" width="12" height="13" rx="3"/>
      <path d="M5 16a3 3 0 0 1-2-3V6a3 3 0 0 1 3-3h7a3 3 0 0 1 3 2"/>
    </g>
    <path d="m5 12 4.5 4.5L19 7"/>
  </svg>`);

let dismiss;
button.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email);
    clearTimeout(dismiss);
    button.setAttribute('data-copied', '');
    status.textContent = status.dataset.copied;
    dismiss = setTimeout(() => {
      button.removeAttribute('data-copied');
      status.textContent = '';
    }, 2600);
  } catch {
    // Leave the address selectable when the browser blocks clipboard access.
    clearTimeout(dismiss);
    button.removeAttribute('data-copied');
    status.textContent = email;
  }
});
link.replaceWith(button);
