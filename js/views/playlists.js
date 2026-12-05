/**
 * playlists.js (view) — kelola banyak playlist M3U.
 */
const PlaylistsView = (() => {
  function maskedUrl(url) {
    try {
      const u = new URL(url);
      return `${u.hostname}${u.port ? ':' + u.port : ''}`;
    } catch (e) { return '—'; }
  }

  function render(root) {
    const list = Playlists.list();
    const enabled = list.filter(p => p.enabled).length;

    V.mount(root, `
      ${V.stickyHeader(`
        <div><h1>Playlist</h1><p>${list.length} playlist · ${enabled} aktif</p></div>
        <div class="head-actions">
          <button class="tool-btn tool-primary" data-focusable="true" data-act="pl-add">+ Tambah</button>
          <button class="tool-btn" data-focusable="true" data-act="pl-refresh-all"><span class="ico">⟳</span>Refresh semua</button>
        </div>`)}

      ${!list.length ? V.empty({
        icon: '📋',
        title: 'Belum ada playlist',
        text: 'Tempel URL M3U/M3U8 dari providermu. Aplikasi ini tidak menyertakan channel bawaan.',
        action: 'pl-add', actionLabel: 'Tambah playlist',
      }) : `
      <div class="pl-list">
        ${list.map(p => `
          <div class="pl-card ${p.enabled ? '' : 'is-off'}">
            <div class="pl-head">
              <span class="pl-dot ${p.status === 'ok' ? 'ok' : p.status === 'error' ? 'err' : 'idle'}"></span>
              <div class="pl-title-wrap">
                <div class="pl-title">${V.esc(p.name)}</div>
                <div class="pl-url">${V.esc(maskedUrl(p.url))}${p.enabled ? '' : ' · nonaktif'}</div>
              </div>
              <span class="pl-status">${statusLabel(p)}</span>
            </div>
            <div class="pl-stats">
              <span><b>${p.channelCount || 0}</b> channel</span>
              <span><b>${p.groupCount || 0}</b> kategori</span>
              <span><b>${p.vodCount || 0}</b> VOD</span>
              ${p.epgUrl ? '<span class="badge badge-info">EPG otomatis</span>' : ''}
              <span class="dim">${p.lastRefresh ? 'Diperbarui ' + U.fmtDate(new Date(p.lastRefresh)) : 'Belum dimuat'}</span>
            </div>
            ${p.error ? `<div class="pl-error">${V.esc(p.error)}</div>` : ''}
            <div class="pl-actions">
              <button class="btn btn-sm" data-focusable="true" data-act="pl-toggle" data-id="${V.esc(p.id)}">${p.enabled ? 'Nonaktifkan' : 'Aktifkan'}</button>
              <button class="btn btn-sm" data-focusable="true" data-act="pl-refresh" data-id="${V.esc(p.id)}">Refresh</button>
              <button class="btn btn-sm" data-focusable="true" data-act="pl-rename" data-id="${V.esc(p.id)}">Ubah nama</button>
              <button class="btn btn-sm btn-danger" data-focusable="true" data-act="pl-delete" data-id="${V.esc(p.id)}">Hapus</button>
            </div>
          </div>`).join('')}
      </div>
      <p class="hint">URL playlist bisa berisi token langganan. Data disimpan hanya di TV ini dan tidak dikirim ke mana pun.</p>`}
    `);

    root.onclick = onClick;
  }

  function statusLabel(p) {
    if (p.status === 'loading') return '<span class="badge badge-info">Memuat…</span>';
    if (p.status === 'error') return '<span class="badge badge-danger">Gagal</span>';
    if (p.status === 'ok') return '<span class="badge">Siap</span>';
    return '<span class="badge badge-dim">Belum dimuat</span>';
  }

  function onClick(ev) {
    const root = document.getElementById('view-playlists');
    const act = ev.target.closest('[data-act]');
    if (!act) return;
    const id = act.dataset.id;
    const name = act.dataset.act;

    if (name === 'pl-add') { addFlow(root); return; }
    if (name === 'pl-refresh-all') { refreshAll(root); return; }
    if (!id) return;

    if (name === 'pl-toggle') {
      const item = Playlists.get(id);
      Playlists.setEnabled(id, !item.enabled);
      render(root);
      App.refreshLibrary().then(() => UI.toast(item.enabled ? 'Playlist diaktifkan' : 'Playlist dinonaktifkan'));
      Focus.focusFirst(root);
      return;
    }
    if (name === 'pl-refresh') { refresh(root, id); return; }
    if (name === 'pl-rename') {
      const item = Playlists.get(id);
      UI.prompt({ title: 'Ubah nama', label: 'Nama playlist', value: item.name }).then(value => {
        if (value == null || !value.trim()) return;
        Playlists.update(id, { name: value.trim() });
        render(root);
        Focus.focusFirst(root);
      });
      return;
    }
    if (name === 'pl-delete') {
      const item = Playlists.get(id);
      UI.confirm({
        title: 'Hapus playlist?',
        message: `"${item.name}" beserta cache channel-nya akan dihapus. Favorit dari playlist ini juga ikut dibersihkan.`,
        okText: 'Hapus', danger: true,
      }).then(ok => {
        if (!ok) return;
        Playlists.remove(id).then(() => {
          App.refreshLibrary();
          render(root);
          Focus.focusFirst(root);
          UI.toast('Playlist dihapus');
        });
      });
    }
  }

  function addFlow(root) {
    UI.prompt({
      title: 'Tambah playlist',
      subtitle: 'Langkah 1 dari 2',
      label: 'Nama playlist',
      placeholder: 'contoh: Provider Utama',
      hint: 'Tekan BAWAH untuk masuk ke kolom · Simpan untuk konfirmasi',
    }).then(name => {
      if (name == null) return;
      UI.prompt({
        title: 'Tambah playlist',
        subtitle: 'Langkah 2 dari 2',
        label: 'URL M3U / M3U8',
        placeholder: 'http://server:8080/get.php?username=…&type=m3u',
        hint: 'Tempel URL lengkap · BAWAH masuk ke kolom · OK di Simpan',
      }).then(async url => {
        if (url == null || !url.trim()) return;
        const close = UI.busy('Mengunduh dan memproses playlist…');
        try {
          const res = await Playlists.addAndFetch({ name: name || 'Playlist', url: url.trim() });
          close();
          render(root);
          Focus.focusFirst(root);
          if (res.ok) {
            UI.toast(`${res.item.name}: ${res.item.channelCount} channel dimuat`);
            App.refreshLibrary();
          } else {
            UI.toast(`Gagal: ${res.error}`, { type: 'error', ms: 5000 });
          }
        } catch (e) {
          close();
          render(root);
          UI.toast(`Gagal: ${e.message}`, { type: 'error', ms: 5000 });
        }
      });
    });
  }

  async function refresh(root, id) {
    const close = UI.busy('Memperbarui playlist…');
    try {
      await Playlists.refresh(id);
      close();
      render(root);
      Focus.focusFirst(root);
      UI.toast('Playlist diperbarui');
      App.refreshLibrary();
    } catch (e) {
      close();
      render(root);
      UI.toast(`Gagal: ${e.message}`, { type: 'error', ms: 5000 });
    }
  }

  async function refreshAll(root) {
    const close = UI.busy('Memperbarui semua playlist…');
    try {
      const res = await Playlists.refreshAll();
      close();
      render(root);
      Focus.focusFirst(root);
      const failed = (res.results || []).filter(r => !r.ok).length;
      UI.toast(failed ? `${failed} playlist gagal diperbarui` : 'Semua playlist diperbarui');
      App.refreshLibrary();
    } catch (e) {
      close();
      UI.toast(e.message, { type: 'error' });
    }
  }

  return { render };
})();
window.PlaylistsView = PlaylistsView;
