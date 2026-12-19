/* ============================================
   BLOG.JS

   - Share buttons with native share / copy fallback

   (Theme switching lives in assets/js/theme.js)
============================================ */


/* ===============================
   SHARE BUTTONS
=============================== */

const shareButtons = document.querySelectorAll('[data-share]');

shareButtons.forEach((btn) => {
  let resetTimer;

  btn.addEventListener('click', () => {
    const url =
      btn.getAttribute('data-share-url') ||
      window.location.href;

    const title =
      btn.getAttribute('data-share-title') ||
      document.title;

    const isCopyOnly = btn.classList.contains('share-btn--copy');

    /* Native share (copy-only buttons skip it) */
    if (!isCopyOnly && navigator.share) {
      navigator
        .share({
          title: title,
          url: url
        })
        .catch(() => {});

      return;
    }

    /* Copy */
    const label = btn.querySelector('[data-share-label]');

    function showCopied() {
      if (!label) return;

      clearTimeout(resetTimer);

      if (!label.dataset.originalLabel) {
        label.dataset.originalLabel = label.textContent;
      }

      label.textContent = 'Copied!';
      btn.classList.add('is-copied');

      resetTimer = setTimeout(() => {
        label.textContent = label.dataset.originalLabel;
        btn.classList.remove('is-copied');
      }, 1600);
    }

    function fallbackCopy() {
      const tmp = document.createElement('textarea');

      tmp.value = url;
      tmp.setAttribute('readonly', '');
      tmp.style.position = 'fixed';
      tmp.style.top = '-1000px';
      tmp.style.opacity = '0';

      document.body.appendChild(tmp);
      tmp.select();

      let copied = false;
      try {
        copied = document.execCommand('copy');
      } catch (e) {}

      document.body.removeChild(tmp);

      if (copied) showCopied();
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(showCopied)
        .catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  });
});
