/**
 * common.js — komponen tampilan bersama untuk semua view.
 */
const V = (() => {
  const grids = new WeakMap();

  function esc(value) { return U.escapeHtml(value); }

  function view(name) { return document.getElementById(`view-${name}`); }

  function mount(root, html) {
    root.innerHTML = html;
    root.scrollTop = 0;
    return root;
  }

  function initials(name) {
    return `<span class="logo-fallback" style="background:${U.colorFor(name)}">${esc(U.initials(name))}</span>`;
  }

  function logo(item, { round = false, small = false } = {}) {
    const name = item.title || item.name || '';
    const url = item.logo || item.tvgLogo || '';
    const cls = `logo ${round ? 'round' : ''} ${small ? 'small' : ''}`;
    if (!url) return `<span class="${cls}">${initials(name)}</span>`;
    return `<span class="${cls}"><img src="${esc(url)}" alt="" loading="lazy"
      data-fallback-name="${esc(name)}" onerror="this.remove()"><span class="logo-fallback hide">${esc(U.initials(name))}</span></span>`;
  }

  function epgTag(status) {
    const map = {
      ok: ['', ''],
      none: ['badge-dim', 'EPG belum diatur'],
      unmapped: ['badge-warn', 'EPG tidak tersedia'],
      empty: ['badge-dim', 'Tanpa info program'],
      updating: ['badge-info', 'Memperbarui EPG'],
    };
    const item = map[status] || map.empty;
    return item[1] ? `<span class="badge ${item[0]}">${esc(item[1])}</span>` : '';
  }

  function nowLine(ch) {
    const { now, next } = EPG.nowNext(ch.key);
    if (now) {
      const pct = U.clamp(((Date.now() - now.s) / Math.max(1, now.e - now.s)) * 100, 0, 100);
      return `<span class="ch-now"><span class="now-dot"></span>${esc(now.t)}
        <span class="now-bar"><i style="width:${pct}%"></i></span></span>`;
    }
    const status = EPG.statusFor(ch.key);
    if (status === 'none') return '<span class="ch-now dim">EPG belum diatur</span>';
    if (status === 'updating') return '<span class="ch-now dim">EPG memperbarui…</span>';
    return `<span class="ch-now dim">${next ? 'Berikutnya: ' + esc(next.t) : 'Tanpa info program'}</span>`;
  }

  function cardCh(ch, { list = false, poster = false, showGroup = false } = {}) {
    const fav = Store.isFavorite(ch.key);
    const locked = Library.isLocked(ch);
    return `
      <button class="ch-card ${list ? 'is-list' : ''} ${poster ? 'is-poster' : ''}"
        data-focusable="true" data-ch-key="${esc(ch.key)}" data-focus-id="ch-${esc(ch.key)}">
        <span class="ch-logo">${logo(ch)}</span>
        <span class="ch-body">
          <span class="ch-top">
            ${ch.chno ? `<span class="ch-no">${ch.chno}</span>` : ''}
            <span class="ch-name">${esc(ch.title)}</span>
            ${locked ? '<span class="ch-lock">🔒</span>' : ''}
            ${fav ? '<span class="ch-fav">★</span>' : ''}
          </span>
          <span class="ch-sub">${showGroup ? esc(ch.group) : esc(ch.group)}${ch.dup ? ' · <span class="dup">duplikat</span>' : ''}</span>
          <span class="ch-epg">${nowLine(ch)}</span>
        </span>
      </button>`;
  }

  function cardGroup(group) {
    return `
      <button class="group-card" data-focusable="true" data-group="${esc(group.name)}" data-focus-id="grp-${esc(group.name)}">
        <span class="group-logo">${logo({ title: group.name, logo: group.logo })}</span>
        <span class="group-body">
          <span class="group-name">${esc(group.name)}</span>
          <span class="group-meta">${group.count} channel${group.vod ? ` · ${group.vod} VOD` : ''}</span>
        </span>
        <span class="group-arrow">›</span>
      </button>`;
  }

  function empty({ icon = '📺', title, text = '', action = null, actionLabel = '' }) {
    return `<div class="empty">
      <div class="empty-ico">${icon}</div>
      <h3>${esc(title)}</h3>
      ${text ? `<p>${esc(text)}</p>` : ''}
      ${action ? `<button class="btn btn-primary" data-focusable="true" data-act="${esc(action)}">${esc(actionLabel)}</button>` : ''}
    </div>`;
  }

  function chip(label, { active = false, act = '', value = '', icon = '' } = {}) {
    return `<button class="chip ${active ? 'is-active' : ''}" data-focusable="true"
      ${act ? `data-act="${esc(act)}"` : ''} ${value ? `data-value="${esc(value)}"` : ''}>${icon ? `<span>${icon}</span>` : ''}${esc(label)}</button>`;
  }

  function sectionHead(title, sub = '', action = '') {
    return `<div class="section-head">
      <div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
      ${action}
    </div>`;
  }

  function row(title, body, { sub = '', action = '' } = {}) {
    return `<section class="row-block">
      ${sectionHead(title, sub, action)}
      <div class="row-scroll">${body}</div>
    </section>`;
  }

  function grid(host, items, renderFn, { batch = 84 } = {}) {
    const state = { items, renderFn, shown: 0, batch };
    grids.set(host, state);
    host.setAttribute('data-grid-host', '1');
    host.innerHTML = '';
    appendBatch(host);
    return state;
  }

  function appendBatch(host) {
    const st = grids.get(host);
    if (!st) return;
    const end = Math.min(st.items.length, st.shown + st.batch);
    const frag = document.createElement('div');
    frag.className = 'grid-fragment';
    frag.innerHTML = st.items.slice(st.shown, end).map(st.renderFn).join('');
    while (frag.firstChild) host.appendChild(frag.firstChild);
    st.shown = end;
  }

  document.addEventListener('focus:change', ev => {
    const host = ev.detail && ev.detail.el && ev.detail.el.closest('[data-grid-host]');
    if (!host) return;
    const st = grids.get(host);
    if (!st || st.shown >= st.items.length) return;
    const focusables = host.querySelectorAll('[data-focusable="true"]');
    const idx = Array.prototype.indexOf.call(focusables, ev.detail.el);
    if (idx >= focusables.length - 18) appendBatch(host);
  });

  // Ganti <img> rusak dengan inisial, sekali untuk semua view.
  document.addEventListener('error', ev => {
    const img = ev.target;
    if (!img || img.tagName !== 'IMG') return;
    const wrap = img.closest('.logo');
    if (wrap) {
      wrap.classList.add('no-img');
      const fb = wrap.querySelector('.logo-fallback');
      if (fb) fb.classList.remove('hide');
      try { img.remove(); } catch (e) { /* ignore */ }
    }
  }, true);

  function stickyHeader(html) { return `<div class="view-head">${html}</div>`; }

  function stat(label, value, note = '') {
    return `<div class="stat"><span class="stat-value">${esc(value)}</span><span class="stat-label">${esc(label)}</span>${note ? `<span class="stat-note">${esc(note)}</span>` : ''}</div>`;
  }

  return {
    esc, view, mount, logo, initials, epgTag, nowLine, cardCh, cardGroup,
    empty, chip, sectionHead, row, grid, stickyHeader, stat,
  };
})();
window.V = V;
