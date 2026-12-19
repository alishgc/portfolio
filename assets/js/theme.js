/* ============================================
   THEME SWITCHER
   Shared by the homepage and blog pages.

   - Persists the choice in localStorage
   - Reveals the new theme with a circular
     wipe growing from the toggle button
============================================ */

(() => {
  'use strict';

  const STORAGE_KEY = 'theme';
  const root = document.documentElement;

  let switching = false;
  let buttons = [];

  function currentTheme() {
    const explicit = root.getAttribute('data-theme');
    if (explicit === 'dark' || explicit === 'light') return explicit;
    return window.matchMedia('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark';
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {}
  }

  function syncButtons(theme) {
    const label =
      theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

    buttons.forEach((button) => {
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    });
  }

  function setRevealOrigin(button) {
    const rect = button.getBoundingClientRect();
    const hasRect = rect.width > 0 || rect.height > 0;
    const x = hasRect ? rect.left + rect.width / 2 : window.innerWidth;
    const y = hasRect ? rect.top + rect.height / 2 : 0;
    const width = window.innerWidth;
    const height = window.innerHeight;

    const radius = Math.max(
      Math.hypot(x, y),
      Math.hypot(width - x, y),
      Math.hypot(x, height - y),
      Math.hypot(width - x, height - y)
    );

    root.style.setProperty('--theme-reveal-x', `${x}px`);
    root.style.setProperty('--theme-reveal-y', `${y}px`);
    root.style.setProperty(
      '--theme-reveal-radius',
      `${Math.ceil(radius) + 2}px`
    );
  }

  function revealTheme(nextTheme) {
    root.classList.add('is-theme-transitioning');
    switching = true;

    let transition;
    try {
      transition = document.startViewTransition(() => {
        applyTheme(nextTheme);
        syncButtons(nextTheme);
      });
    } catch (error) {
      switching = false;
      root.classList.remove('is-theme-transitioning');
      applyTheme(nextTheme);
      syncButtons(nextTheme);
      return;
    }

    let settled = false;
    let fallbackTimer;

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(fallbackTimer);
      switching = false;
      root.classList.remove('is-theme-transitioning');
    };

    // Safety net in case the transition is paused (e.g. hidden tab).
    fallbackTimer = setTimeout(finish, 1500);

    // finished rejects if the transition is skipped; handle both paths.
    transition.finished.then(finish, finish);
  }

  function toggleTheme(button) {
    if (switching) return;

    const nextTheme = currentTheme() === 'dark' ? 'light' : 'dark';
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (
      typeof document.startViewTransition !== 'function' ||
      reduceMotion
    ) {
      applyTheme(nextTheme);
      syncButtons(nextTheme);
      return;
    }

    setRevealOrigin(button);
    revealTheme(nextTheme);
  }

  function initThemeToggle() {
    buttons = Array.from(
      document.querySelectorAll('[data-theme-toggle], #themeToggle')
    );
    if (!buttons.length) return;

    syncButtons(currentTheme());

    buttons.forEach((button) => {
      button.addEventListener('click', () => toggleTheme(button));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThemeToggle, {
      once: true,
    });
  } else {
    initThemeToggle();
  }
})();
