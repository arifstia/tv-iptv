/**
 * lazy.js v2.3.3 — Tanpa MutationObserver global!
 * Logo hanya di-scan secara eksplisit pada container yang baru dirender
 * lewat LazyLogos.scan(host), sehingga perubahan DOM lain (jam, fokus, toast)
 * tidak lagi memicu querySelectorAll di seluruh dokumen.
 */
window.LazyLogos = (() => {
  const io = (typeof IntersectionObserver !== 'undefined')
    ? new IntersectionObserver(entries => {
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          if (e.intersectionRatio <= 0 && !e.isIntersecting) continue;
          io.unobserve(e.target);
          const img = e.target.tagName === 'IMG' ? e.target : e.target.querySelector('img[data-src]');
          if (img) load(img);
        }
      }, { rootMargin: '250px' })
    : null;

  function load(img) {
    const src = img.getAttribute('data-src');
    if (!src) return;
    img.src = src;
    img.removeAttribute('data-src');
  }

  function scan(root) {
    const target = root || document;
    if (!target || !target.querySelectorAll) return;
    const imgs = target.querySelectorAll('img[data-src]');
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      if (io) io.observe(img.parentNode || img);
      else load(img);
    }
  }

  return { scan, load };
})();
