const printButton = document.querySelector('[data-print]');
printButton.hidden = false;
printButton.addEventListener('click', () => window.print());

const viewer = document.querySelector('.media-dialog');
const image = viewer.querySelector('img');
const title = viewer.querySelector('#media-title');
let lastLink;

document.querySelectorAll('[data-image]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !viewer.showModal) return;

    event.preventDefault();
    lastLink = link;
    title.textContent = link.dataset.image;
    image.alt = link.dataset.image;
    image.src = link.href;
    viewer.showModal();
  });
});

viewer.addEventListener('close', () => {
  lastLink?.focus({preventScroll: true});
});

viewer.addEventListener('click', (event) => {
  if (event.target === viewer) viewer.close();
});

const header = document.querySelector('.header');
const progress = header.querySelector('.reading-progress');
const sections = [...header.querySelectorAll('.navigation a')].map((link) => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));
let activeLink;
let scrollFrame;

function updateNavigation() {
  scrollFrame = undefined;
  const scrollRange = document.documentElement.scrollHeight - window.innerHeight;
  const scrollFraction = scrollRange > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollRange)) : 0;
  const readingLine = header.offsetHeight + Math.min(115, window.innerHeight * 0.17);
  const current = scrollFraction >= 0.998
    ? sections.at(-1)
    : sections.findLast(({section}) => section.getBoundingClientRect().top <= readingLine);

  progress.style.transform = `scaleX(${scrollFraction})`;
  header.classList.toggle('is-scrolled', window.scrollY > 8);
  if (activeLink !== current?.link) {
    activeLink?.removeAttribute('aria-current');
    activeLink = current?.link;
    activeLink?.setAttribute('aria-current', 'location');
  }
}

function queueNavigation() {
  scrollFrame ??= requestAnimationFrame(updateNavigation);
}

window.addEventListener('scroll', queueNavigation, {passive: true});
window.addEventListener('resize', queueNavigation);
document.querySelector('details').addEventListener('toggle', queueNavigation);
updateNavigation();

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(({target, isIntersecting}) => {
      if (!isIntersecting) return;

      revealObserver.unobserve(target);
      target.classList.add('in-view');
    });
  }, {threshold: 0.16});

  document.querySelectorAll('[data-reveal]').forEach((element) => revealObserver.observe(element));
}

if (!reducedMotion.matches && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const portrait = document.querySelector('.portrait-frame');
  let portraitFrame;

  portrait.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
    if (portraitFrame !== undefined) cancelAnimationFrame(portraitFrame);

    portraitFrame = requestAnimationFrame(() => {
      portraitFrame = undefined;
      const bounds = portrait.getBoundingClientRect();
      const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
      const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
      portrait.style.setProperty('--portrait-x', `${horizontal * 10}px`);
      portrait.style.setProperty('--portrait-y', `${vertical * 10}px`);
    });
  }, {passive: true});

  function resetPortrait() {
    if (portraitFrame !== undefined) cancelAnimationFrame(portraitFrame);
    portraitFrame = undefined;
    portrait.style.removeProperty('--portrait-x');
    portrait.style.removeProperty('--portrait-y');
  }

  portrait.addEventListener('pointerleave', resetPortrait);
  portrait.addEventListener('pointercancel', resetPortrait);
  reducedMotion.addEventListener('change', resetPortrait);
}
