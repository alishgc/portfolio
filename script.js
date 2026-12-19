document.addEventListener('DOMContentLoaded', () => {

  /* ===============================
     PRELOADER — multilingual greeting cycle
     Ends on Nepali.
  =============================== */
  const greetings = ['Hello', 'Hallo', 'Bonjour', 'こんにちは', '你好', 'Hola', 'مرحبا', 'नमस्ते'];
  const preloader = document.getElementById('preloader');
  const word = document.getElementById('preloaderWord');
  const progress = document.getElementById('preloaderProgress');

  let i = 0;
  const stepTime = 190; // ms per word

  if (progress) {
    progress.style.transition = `width ${greetings.length * stepTime}ms linear`;
    requestAnimationFrame(() => { progress.style.width = '100%'; });
  }

  const cycle = setInterval(() => {
    i++;
    if (i < greetings.length) {
      if (word) word.textContent = greetings[i];
    } else {
      clearInterval(cycle);
      setTimeout(finishLoad, 300);
    }
  }, stepTime);

  function finishLoad(){
    if (preloader) preloader.classList.add('is-done');
    document.body.classList.remove('is-loading');
  }

  // Fallback in case something blocks the interval
  window.addEventListener('load', () => {
    setTimeout(() => {
      if (preloader && !preloader.classList.contains('is-done')) finishLoad();
    }, 3500);
  });


  /* ===============================
     DYNAMIC FOOTER YEAR
  =============================== */
  const yearSpan = document.getElementById('year');
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }

});