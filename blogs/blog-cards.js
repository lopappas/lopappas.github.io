function useLightButton(hex) {
  const channels = hex.match(/../g).map(channel => {
    const value = Number.parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return 1.05 / (luminance + 0.05) > (luminance + 0.05) / 0.05;
}

for (const card of document.querySelectorAll('.blog-card')) {
  const track = card.querySelector('.blog-panels');
  const highlight = card.querySelector('.blog-highlight');
  const link = highlight.querySelector('.blog-continue');
  const coverLinks = card.querySelectorAll('.blog-cover a');
  const byline = card.querySelector('.blog-byline');
  const controls = card.querySelector('.blog-controls');
  const previous = controls.querySelector('.blog-prev');
  const next = controls.querySelector('.blog-next');
  const dots = [...controls.querySelectorAll('.blog-dot')];
  const status = controls.querySelector('.blog-status');

  const hex = highlight.dataset.highlightColor;
  const color = /^#[\da-f]{6}$/i.test(hex) ? hex : '#DED6E7';
  const lightButton = useLightButton(color.slice(1));
  highlight.style.setProperty('--highlight-color', color);
  highlight.style.setProperty('--highlight-text', lightButton ? '#fff' : '#000');
  highlight.style.setProperty('--continue-background', lightButton ? '#fff' : '#000');
  highlight.style.setProperty('--continue-text', lightButton ? '#000' : '#fff');

  if (highlight.dataset.backgroundImage) {
    const backdrop = 'url(' + JSON.stringify(highlight.dataset.backgroundImage) + ')';
    highlight.style.setProperty('--highlight-image', backdrop);
    link.style.boxShadow = '0 0 0 3px ' + color;
  }

  let activePanel = -1;
  function syncPanel() {
    const panel = Math.round(track.scrollLeft / track.clientWidth);
    if (panel === activePanel) return;
    activePanel = panel;
    previous.setAttribute('aria-disabled', String(panel === 0));
    next.setAttribute('aria-disabled', String(panel === 1));
    dots.forEach((dot, index) => dot.toggleAttribute('data-active', index === panel));
    status.textContent = 'Panel ' + (panel + 1) + ' of 2';
    link.tabIndex = panel === 1 ? 0 : -1;
    coverLinks.forEach(anchor => { anchor.tabIndex = panel === 0 ? 0 : -1; });
  }

  function goTo(panel, moveFocus = false) {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left: panel * track.clientWidth, behavior: reducedMotion ? 'instant' : 'smooth' });
    if (moveFocus) track.focus({ preventScroll: true });
  }

  previous.addEventListener('click', () => { if (activePanel === 1) goTo(0, true); });
  next.addEventListener('click', () => { if (activePanel === 0) goTo(1, true); });
  track.addEventListener('scroll', syncPanel, { passive: true });
  track.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    goTo(event.key === 'ArrowLeft' ? 0 : 1);
  });

  // Keep the full byline visible while reserving at least 70% of the panel for artwork.
  function fitByline(height) {
    track.style.minBlockSize = Math.ceil(height / 0.3) + 'px';
  }
  fitByline(byline.getBoundingClientRect().height);
  const bylineObserver = new ResizeObserver(([entry]) => {
    fitByline(entry.borderBoxSize[0].blockSize);
  });
  bylineObserver.observe(byline, { box: 'border-box' });

  card.dataset.enhanced = '';
  controls.hidden = false;
  syncPanel();
}
