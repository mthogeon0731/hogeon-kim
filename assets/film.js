// The SYNC film plays in a modal. The 9 MB file loads only on the first open;
// without JS (or <dialog>) the links simply open the MP4.
const viewer = document.querySelector('.film-viewer');
const video = viewer?.querySelector('video');

if (viewer?.showModal && video) {
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-film]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!video.getAttribute('src')) video.src = link.getAttribute('href');
    viewer.showModal();
    video.currentTime = 0;
    video.play().catch(() => {}); // If the browser blocks playback with sound, the controls stay.
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target.closest('.film-close')) viewer.close();
  });
  viewer.addEventListener('close', () => video.pause());
}
