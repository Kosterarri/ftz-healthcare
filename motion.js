/* Motion is progressive enhancement: without JS all content remains readable. */
(() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const clamp = value => Math.max(0, Math.min(1, value));
  let frame = 0;
  let scrollTargets = new Set();
  const progress = document.createElement('div');
  progress.className = 'reading-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.prepend(progress);

  // Replay entrances after a block has fully left the viewport.
  document.querySelectorAll('.reveal').forEach(section => {
    section.classList.remove('reveal');
    section.classList.add('motion-section');
  });
  const groups = [
    ['.hero-copy', ':scope > *', 70],
    ['.service-grid', '.service-card', 80],
    ['.approach > div:last-child', ':scope > *', 60],
    ['.steps', ':scope > article', 100],
    ['.faq-list', ':scope > details', 60],
    ['.contact', ':scope > *', 100],
  ];
  groups.forEach(([parent, children, interval]) => {
    document.querySelectorAll(parent).forEach(group => {
      group.querySelectorAll(children).forEach((el, index) => {
        el.classList.add('motion-item');
        el.style.setProperty('--entrance-delay', `${Math.min(index * interval, 400)}ms`);
      });
    });
  });
  document.querySelectorAll('.section-top, .faq > div:first-child, .tagline .eyebrow, .hero-visual')
    .forEach(el => el.classList.add('motion-item'));

  const motif = document.querySelector('.motif');
  motif.querySelectorAll('i').forEach((leaf, index) => {
    const offsets = [[-24, -24, -12], [24, -24, 12], [-24, 24, 12], [24, 24, -12]];
    const [x, y, angle] = offsets[index];
    leaf.style.setProperty('--leaf-x', `${x}px`);
    leaf.style.setProperty('--leaf-y', `${y}px`);
    leaf.style.setProperty('--leaf-angle', `${angle}deg`);
    leaf.style.setProperty('--entrance-delay', `${index * 100}ms`);
  });
  motif.classList.add('motion-motif');

  const tagline = document.querySelector('.word-reveal');
  const text = tagline.innerHTML.replace(/<br\s*\/?>/gi, ' ').replace(/\s+/g, ' ').trim();
  tagline.setAttribute('aria-label', text);
  tagline.innerHTML = tagline.innerHTML.split(/(<br\s*\/?>)/gi).map(part =>
    /^<br/i.test(part) ? part : part.split(/\s+/).filter(Boolean)
      .map(word => `<span class="word" aria-hidden="true">${word}</span>`).join(' ')
  ).join(' ');
  const words = [...tagline.querySelectorAll('.word')];
  const hero = document.querySelector('.hero');
  const scanner = document.querySelector('.scanner');
  const visualCard = document.querySelector('.visual-card');
  const tagSection = document.querySelector('.tagline');
  const arrow = document.querySelector('.tagline-symbol');
  const process = document.querySelector('.process');
  const steps = [...document.querySelectorAll('.steps > article')];
  const allEntrances = [...document.querySelectorAll('.motion-item, .motion-motif')];

  function showAll() {
    allEntrances.forEach(el => el.classList.add('is-visible'));
    words.forEach(word => word.style.opacity = '1');
    [scanner, visualCard, arrow, progress].forEach(el => el.style.removeProperty('transform'));
    steps.forEach(step => step.classList.remove('step-current'));
  }

  function update() {
    frame = 0;
    if (preference.matches) return;
    // Read geometry first, then write styles to avoid alternating forced layouts.
    const height = innerHeight;
    const maxScroll = root.scrollHeight - height;
    const position = Math.max(0, scrollY);
    const heroRect = scrollTargets.has(hero) ? hero.getBoundingClientRect() : null;
    const tagRect = scrollTargets.has(tagSection) ? tagline.getBoundingClientRect() : null;
    const stepRects = scrollTargets.has(process) ? steps.map(el => el.getBoundingClientRect()) : null;
    progress.style.transform = `scaleX(${maxScroll > 0 ? clamp(position / maxScroll) : 0})`;
    if (heroRect) {
      const distance = clamp(-heroRect.top / Math.max(1, heroRect.height));
      const strength = innerWidth <= 760 ? .4 : 1;
      scanner.style.transform = `translate3d(0,${distance * 32 * strength}px,0) scale(${1.025 + distance * .025})`;
      visualCard.style.transform = `translate3d(0,${-distance * 24 * strength}px,0)`;
    }
    if (tagRect) {
      const amount = clamp((height * .85 - tagRect.top) / (height * .65));
      words.forEach((word, index) => {
        const activation = clamp(amount * (words.length + 2) - index);
        word.style.opacity = String(.3 + .7 * activation);
      });
      arrow.style.transform = `translate3d(${24 * (1 - amount)}px,${24 * (1 - amount)}px,0) rotate(${-12 * (1 - amount)}deg)`;
    }
    if (stepRects) {
      const closest = stepRects.reduce((best, rect, index) =>
        Math.abs(rect.top - height * .45) < Math.abs(stepRects[best].top - height * .45) ? index : best, 0);
      // Desktop steps share a row; progress traverses them as the section crosses the viewport.
      const current = innerWidth > 760
        ? Math.min(2, Math.floor(clamp((height * .8 - stepRects[0].top) / (height * .65)) * 3))
        : closest;
      steps.forEach((step, index) => step.classList.toggle('step-current', index === current));
    }
  }
  function schedule() {
    if (!preference.matches && !frame) frame = requestAnimationFrame(update);
  }
  const entrance = new IntersectionObserver(entries => {
    if (preference.matches) return;
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      }
    });
  }, { threshold: .08, rootMargin: '0px 0px -24px 0px' });
  // A separate exit observer avoids resetting partially visible content at the
  // entrance trigger line. It also rearms entrances for either scroll direction.
  const exit = new IntersectionObserver(entries => {
    if (preference.matches) return;
    entries.forEach(entry => {
      if (!entry.isIntersecting) entry.target.classList.remove('is-visible');
    });
  }, { threshold: 0 });
  const activity = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.isIntersecting ? scrollTargets.add(entry.target) : scrollTargets.delete(entry.target));
    schedule();
  }, { rootMargin: '96px' });

  // Enable hidden entrance states only after observers are ready.
  root.classList.add('js', 'motion-ready');
  if (preference.matches) showAll();
  allEntrances.forEach(el => {
    entrance.observe(el);
    exit.observe(el);
  });
  [hero, tagSection, process].forEach(el => activity.observe(el));
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  addEventListener('pageshow', schedule);
  preference.addEventListener('change', () => {
    if (preference.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      showAll();
    } else {
      allEntrances.forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom <= 0 || rect.top >= innerHeight) el.classList.remove('is-visible');
      });
      schedule();
    }
  });
  schedule();
})();
