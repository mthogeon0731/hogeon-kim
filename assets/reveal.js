// Older browsers can reveal cards once instead of following the scroll position.
const scrollDriven = CSS.supports("animation-timeline: view()") &&
  CSS.supports("animation-range: entry 0% entry 96px");
if (!scrollDriven && "IntersectionObserver" in window) {
  let firstFrame = true;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!firstFrame) entry.target.classList.add("entered-view");
      observer.unobserve(entry.target);
    }
    firstFrame = false;
  });
  document.querySelectorAll(".bento > .card, .work-info > .card, .work > .panel, .mini, .scard, .three > .card")
    .forEach(card => observer.observe(card));
}
