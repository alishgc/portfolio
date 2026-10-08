/* ============================================
   BLOG.JS

   - Theme toggle with localStorage persistence
   - Share buttons with native share / copy fallback
============================================ */


/* ===============================
   THEME TOGGLE
=============================== */

const root = document.documentElement;
const KEY = 'theme';

function currentTheme() {
  return root.getAttribute('data-theme') === 'light'
    ? 'light'
    : 'dark';
}

function setTheme(theme) {
  root.setAttribute('data-theme', theme);

  try {
    localStorage.setItem(KEY, theme);
  } catch (e) {}
}

document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  });
});


/* ===============================
   SHARE BUTTONS
=============================== */

const shareButtons = document.querySelectorAll('[data-share]');

shareButtons.forEach((btn) => {
  btn.addEventListener('click', function () {
    const url =
      btn.getAttribute('data-share-url') ||
      window.location.href;

    const title =
      btn.getAttribute('data-share-title') ||
      document.title;

    /* Native share */
    if (navigator.share) {
      navigator
        .share({
          title: title,
          url: url
        })
        .catch(() => {});

      return;
    }

    /* Copy fallback */
    const label = btn.querySelector('.share-btn__label');
    const restore = label
      ? label.textContent
      : btn.textContent;

    function showCopied() {
      if (label) {
        label.textContent = 'Copied!';
      } else {
        btn.textContent = 'Copied!';
      }

      btn.classList.add('is-copied');

      setTimeout(() => {
        if (label) {
          label.textContent = restore;
        } else {
          btn.textContent = restore;
        }

        btn.classList.remove('is-copied');
      }, 1600);
    }

    if (
      navigator.clipboard &&
      navigator.clipboard.writeText
    ) {
      navigator.clipboard
        .writeText(url)
        .then(showCopied)
        .catch(() => {});
    } else {
      const tmp = document.createElement('textarea');

      tmp.value = url;
      document.body.appendChild(tmp);

      tmp.select();

      try {
        document.execCommand('copy');
        showCopied();
      } catch (e) {}

      document.body.removeChild(tmp);
    }
  });
});
