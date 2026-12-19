(() => {
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const deviceTheme = matchMedia('(prefers-color-scheme: dark)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'lopappas-portfolio-theme';
  let preference;
  let toggle;

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'light' || saved === 'dark') preference = saved;
  } catch {
    // The device preference still works when storage is disabled.
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const dark = theme === 'dark';
    themeColor?.setAttribute('content', dark ? '#212121' : '#F3EDDF');
    toggle?.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to night mode');
  }

  function showThemeIcon() {
    if (toggle) toggle.dataset.icon = root.dataset.theme === 'dark' ? 'sun' : 'moon';
  }

  applyTheme(preference || (deviceTheme.matches ? 'dark' : 'light'));
  deviceTheme.addEventListener('change', event => {
    if (preference) return;
    applyTheme(event.matches ? 'dark' : 'light');
    showThemeIcon();
  });

  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.querySelector('.theme-toggle');
    if (!toggle) return;

    const moon = toggle.querySelector('.theme-icon--moon');
    const sun = toggle.querySelector('.theme-icon--sun');
    let animating = false;
    applyTheme(root.dataset.theme);
    showThemeIcon();
    toggle.hidden = false;

    toggle.addEventListener('click', async () => {
      if (animating) return;

      const dark = root.dataset.theme === 'dark';
      preference = dark ? 'light' : 'dark';
      try {
        localStorage.setItem(storageKey, preference);
      } catch {
        // Keep the manual choice for this page even without storage.
      }

      applyTheme(preference);

      if (reducedMotion.matches || typeof sun.animate !== 'function') {
        showThemeIcon();
        return;
      }

      animating = true;
      const outgoing = dark ? sun : moon;
      const incoming = dark ? moon : sun;
      let rise;
      const fall = outgoing.animate([
        { transform: 'translateY(0)', opacity: 1 },
        { transform: 'translateY(115%)', opacity: 0 },
      ], { duration: 340, easing: 'ease-in-out', fill: 'forwards' });

      try {
        await fall.finished;
        showThemeIcon();
        rise = incoming.animate([
          { transform: 'translateY(115%)', opacity: 0 },
          { transform: 'translateY(0)', opacity: 1 },
        ], { duration: 420, easing: 'ease-out' });
        await rise.finished;
      } finally {
        fall.cancel();
        rise?.cancel();
        animating = false;
      }
    });
  });
})();
