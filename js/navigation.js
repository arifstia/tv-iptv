/**
 * Navigation & Focus Manager — navigasi logis untuk remote TV.
 * Kelola fokus antar sidebar menu, daftar channel, grid, search, settings.
 * Fokus dipulihkan saat kembali ke halaman sebelumnya.
 */
const Navigation = (() => {
  let currentFocus = null;
  let history = [];
  let focusRegistry = new Map(); // id -> { selector, onEnter, onLeave, container }

  function init() {
    Remote.on(handleRemote);
  }

  function register(id, { selector, onEnter, onLeave } = {}) {
    focusRegistry.set(id, { selector, onEnter, onLeave });
  }

  function unregister(id) { focusRegistry.delete(id); }

  // Set fokus elemen (gunakan :focus-visible di CSS)
  function focus(idOrEl, options = {}) {
    let el;
    if (typeof idOrEl === 'string') {
      const reg = focusRegistry.get(idOrEl);
      el = reg ? document.querySelector(reg.selector) : document.getElementById(idOrEl);
    } else {
      el = idOrEl;
    }
    if (!el) return false;

    if (currentFocus && currentFocus.blur) currentFocus.blur();
    currentFocus = el;
    el.focus({ preventScroll: !!options.preventScroll });
    if (reg) reg.onEnter?.(el);
    return true;
  }

  function getCurrent() { return currentFocus; }

  // Pindah fokus ke elemen berikutnya di dalam container (grid/list)
  function navigateIn(containerSelector, direction) {
    const container = document.querySelector(containerSelector);
    if (!container) return false;

    const focusables = Array.from(container.querySelectorAll('.focusable, a, button, [tabindex]:not([tabindex="-1"])'));
    if (focusables.length === 0) return false;

    let idx = focusables.indexOf(currentFocus);
    if (idx === -1) idx = -1;

    if (direction === 'DOWN' || direction === 'RIGHT') idx = (idx + 1) % focusables.length;
    else if (direction === 'UP' || direction === 'LEFT') idx = (idx - 1 + focusables.length) % focusables.length;

    return focus(focusables[idx]);
  }

  function handleRemote(ev) {
    const { action } = ev;

    // Navigation kunci umum
    if (action === 'BACK' || action === 'RETURN') {
      AppRouter.back?.(); // dipanggil oleh router
      return;
    }

    if (action === 'UP' || action === 'DOWN' || action === 'LEFT' || action === 'RIGHT') {
      // Cari container terdekat yang memiliki elemen fokus
      if (!currentFocus) {
        // Fokus default: sidebar menu item pertama
        const first = document.querySelector('.menu-item');
        return focus(first);
      }
      return navigateInNearest(currentFocus, action);
    }

    if (action === 'ENTER') {
      if (currentFocus) {
        const ev2 = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
        currentFocus.dispatchEvent(ev2);
        // Klik tombol grid/card: cari elemen card terdekat
        const card = currentFocus.closest('.card, .list-item');
        if (card) {
          const clickable = card.querySelector('button, a, .card-thumb, .list-item-thumb') || card;
          clickable.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        }
      }
    }

    // Media keys (PLAY, CH_UP, CH_DOWN, VOL, MUTE) di-handle oleh App via Remote.on
  }

  function navigateInNearest(el, direction) {
    const card = el.closest('.card, .list-item, .menu-item');
    if (card && card.parentElement) {
      return navigateIn(card.parentElement, direction);
    }
    return false;
  }

  function restoreFocus() {
    if (history.length > 0) {
      const last = history.pop();
      focus(last);
    }
  }

  function pushFocus(el) { if (el) history.push(el); }

  return { init, register, unregister, focus, getCurrent, pushFocus, restoreFocus };
})();
window.Navigation = Navigation;
