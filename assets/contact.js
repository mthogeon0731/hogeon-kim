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

let dismiss;
button.addEventListener('click', async () => {
  clearTimeout(dismiss);
  try {
    await navigator.clipboard.writeText(email);
    status.textContent = status.dataset.copied;
    dismiss = setTimeout(() => { status.textContent = ''; }, 2600);
  } catch {
    // Leave the address selectable when the browser blocks clipboard access.
    status.textContent = email;
  }
});
link.replaceWith(button);
