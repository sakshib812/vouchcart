(() => {
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function scrollToHash(hash) {
    if (!hash || !hash.startsWith('#')) return false;
    const target = document.querySelector(hash);
    if (!target) return false;

    target.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    const heading = target.querySelector('h2, h1') || target;
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
      heading.classList.add('vc-section-arrived');
      setTimeout(() => heading.classList.remove('vc-section-arrived'), 1200);
    }
    return true;
  }

  document.querySelectorAll('.vc-tile__overlay-link, .vc-tile__chip, .vc-quick-item').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        if (scrollToHash(href)) {
          e.preventDefault();
          history.pushState(null, '', href);
        }
      }
    });
  });

  window.addEventListener('hashchange', () => {
    scrollToHash(window.location.hash);
  });
})();
