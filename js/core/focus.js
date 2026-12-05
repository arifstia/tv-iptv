/**
 * focus.js — navigasi spasial untuk remote TV.
 * Fokus ditandai class .is-focused (bukan hanya :focus) supaya tampil konsisten.
 */
const Focus = (() => {
  let scope = null;
  let current = null;
  let stack = [];
  const memory = new WeakMap();   // scope element -> last focused element
  let onChange = null;

  function visible(el) {
    if (!el || el.disabled) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    if (el.closest('[data-focus-skip="true"]')) return false;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    return el.getClientRects().length > 0;
  }

  function items(root = scope) {
    if (!root) return [];
    return Array.from(root.querySelectorAll('[data-focusable="true"]')).filter(visible);
  }

  function setScope(root, { autoFocus = true, prefer = null } = {}) {
    if (!root) return false;
    if (scope && current && scope.contains(current)) memory.set(scope, current);
    scope = root;
    const keep = prefer || memory.get(root);
    const list = items(root);
    if (!list.length) { current = null; return false; }
    // Hanya satu elemen yang boleh terlihat fokus. View lama bisa menyimpan
    // kelas is-focused saat disembunyikan; bersihkan dulu supaya tidak
    // muncul dua sorotan ketika view itu dibuka lagi.
    document.querySelectorAll('.is-focused').forEach(el => el.classList.remove('is-focused'));
    current = null;
    return focus(keep && list.includes(keep) ? keep : list[0], { scroll: autoFocus });
  }

  function push(root, opts = {}) {
    stack.push({ scope, current });
    return setScope(root, opts);
  }

  function pop() {
    const saved = stack.pop();
    if (!saved) return false;
    if (scope && current) memory.set(scope, current);
    scope = saved.scope;
    if (saved.current && visible(saved.current)) {
      if (current) current.classList.remove('is-focused');
      current = saved.current;
      current.classList.add('is-focused');
      ensureVisible(current);
      return true;
    }
    return setScope(scope);
  }

  function focus(el, { force = false, scroll = true } = {}) {
    if (!el) return false;
    if (!visible(el)) return false;
    if (current === el && !force) {
      if (scroll) ensureVisible(el);
      return true;
    }
    if (current) current.classList.remove('is-focused');
    current = el;
    el.classList.add('is-focused');
    if (scroll) ensureVisible(el);
    if (scope && scope.contains(el)) memory.set(scope, el);
    if (onChange) onChange(el);
    document.dispatchEvent(new CustomEvent('focus:change', { detail: { el } }));
    return true;
  }

  function centerOf(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, r };
  }

  function move(direction) {
    const list = items();
    if (!list.length) return false;
    if (!current || !visible(current) || !list.includes(current)) {
      return focus(list[0]);
    }
    const c = centerOf(current);
    let best = null;
    let bestScore = Infinity;

    for (const el of list) {
      if (el === current) continue;
      const n = centerOf(el);
      const dx = n.x - c.x;
      const dy = n.y - c.y;

      const primary = direction === 'LEFT' ? -dx
        : direction === 'RIGHT' ? dx
        : direction === 'UP' ? -dy
        : dy;
      if (primary < 2) continue;

      const cross = (direction === 'LEFT' || direction === 'RIGHT') ? Math.abs(dy) : Math.abs(dx);
      // Utamakan yang sejajar; hukuman besar kalau sudutnya terlalu melebar.
      const skew = cross / (primary + 1);
      let score = primary + cross * 2.4;
      if (skew > 1.6) score += 900;
      if (skew > 4) score += 5000;
      if (score < bestScore) { bestScore = score; best = el; }
    }

    if (!best) return false;
    return focus(best);
  }

  function ensureVisible(el) {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const st = getComputedStyle(p);
      const canY = /(auto|scroll)/.test(st.overflowY) && p.scrollHeight > p.clientHeight + 2;
      const canX = /(auto|scroll)/.test(st.overflowX) && p.scrollWidth > p.clientWidth + 2;
      if (canY || canX) {
        const er = el.getBoundingClientRect();
        const pr = p.getBoundingClientRect();
        const padTop = parseFloat(st.scrollPaddingTop) || 12;
        if (canY) {
          if (er.top < pr.top + padTop) p.scrollTop -= (pr.top + padTop - er.top);
          else if (er.bottom > pr.bottom - padTop) p.scrollTop += (er.bottom - pr.bottom + padTop);
        }
        if (canX) {
          if (er.left < pr.left + 12) p.scrollLeft -= (pr.left + 12 - er.left);
          else if (er.right > pr.right - 12) p.scrollLeft += (er.right - pr.right + 12);
        }
      }
      p = p.parentElement;
    }
  }

  function activate() {
    if (!current) return false;
    const el = current;
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    return true;
  }

  function focusFirst(root) {
    const list = items(root);
    return list.length ? focus(list[0]) : false;
  }

  function getCurrent() { return current; }
  function getScope() { return scope; }
  function clear() {
    if (current) current.classList.remove('is-focused');
    current = null;
    scope = null;
    stack = [];
  }
  function detach() {
    if (current) current.classList.remove('is-focused');
    current = null;
  }
  function setOnChange(fn) { onChange = fn; }
  function refresh() {
    const list = items();
    if (!list.length) { detach(); return; }
    if (!current || !list.includes(current)) focus(list[0]);
  }

  return {
    setScope, push, pop, focus, move, activate, refresh, clear, detach,
    focusFirst, getCurrent, getScope, ensureVisible, setOnChange,
  };
})();
window.Focus = Focus;
