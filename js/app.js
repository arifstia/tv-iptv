/**
 * App.js — Titik entusi aplikasi TV IPTV.
 * Menyambungkan semua modul dan mengatur tampilan (views), pemain, dan navigasi remote.
 */
const App = (() => {
  // ---- State ----
  let channels = [];            // channel gabungan dari semua playlist aktif
  let channelMap = new Map();   // id -> channel
  let categoryMap = new Map();  // group -> channel[]
  let favorites = new Set();    // channel id favorit
  let hiddenIds = new Set();    // channel id tersembunyi
  let recentlyWatched = [];     // daftar channel id terakhir ditonton
  let currentChannel = null;    // channel yang sedang diputar (atau terakhir dipilih)
  let lastFocus = null;

  // ---- UI refs ----
  const els = {};
  function $ (id) { return document.getElementById(id); }

  function initEls() {
    els.pageTitle = $('page-title');
    els.connStatus = $('conn-status');
    els.connDot = els.connStatus ? els.connStatus.querySelector('.dot') : null;
    els.connText = els.connStatus ? els.connStatus.querySelector('span:last-child') : null;
    els.home = $('view-home');
    els.liveTv = $('view-live-tv');
    els.epg = $('view-epg');
    els.categories = $('view-categories');
    els.favorites = $('view-favorites');
    els.search = $('view-search');
    els.settings = $('view-settings');
    els.playlistMgr = $('view-playlist-mgr');
    els.playerWrapper = $('player-wrapper');
    els.playerControls = $('player-controls');
  }

  // ---- Inisialisasi semua modul ----
  async function init() {
    initEls();

    await Storage.init();
    await Settings.init();
    await PlaylistManager.init();
    await EPG.init();

    Navigation.init();
    Remote.init();
    Player.init();

    // Data awal
    channels = PlaylistManager.getMergedChannels().channels;
    rebuildMaps();
    Search.setChannelList(channels);

    // Koneksi
    setConnectionStatus(Network.isOnline());
    const unlisten = Network.setOnlineListener(online => setConnectionStatus(online));

    // Sidebar: render ulang saat playlist berubah
    PlaylistManager.onChange(() => {
      channels = PlaylistManager.getMergedChannels().channels;
      rebuildMaps();
      Search.setChannelList(channels);
      renderSidebar();
      if (AppRouter.current() === 'live-tv') renderLiveTv();
    });
    EPG.onChange(() => {
      if (AppRouter.current() === 'epg') renderEpg();
    });

    // Remote: semua aksi navigasi + media keys
    Remote.on(ev => {
      switch (ev.action) {
        case 'PLAY':
        case 'PLAY_PAUSE': Player.togglePlay(); break;
        case 'PAUSE': Player.pause(); break;
        case 'CH_UP': Player.channelUp(); break;
        case 'CH_DOWN': Player.channelDown(); break;
        case 'VOL_UP': Player.setVolume(Math.min(1, (Player.getVideo ? Player.getVideo().volume || 0 : 0) + 0.1)); break;
        case 'VOL_DOWN': Player.setVolume(Math.max(0, (Player.getVideo ? Player.getVideo().volume || 0 : 0) - 0.1)); break;
        case 'MUTE': Player.toggleMute(); break;
      }
    });

    // Router handler per view
    AppRouter.onViewChange = onViewChange;

    // Sidebar klik delegate
    document.getElementById('sidebar-menu').addEventListener('click', e => {
      const item = e.target.closest('.menu-item');
      if (!item) return;
      const view = item.dataset.view;
      if (view) AppRouter.go(view);
    });

    // Tombol cepat header
    $('btn-search')?.addEventListener('click', () => AppRouter.go('search'));
    $('btn-settings')?.addEventListener('click', () => AppRouter.go('settings'));

    // Pencarian (dari search view diinisialisasi di renderSearch)
    // Koneksi ulang saat app mulai
    refreshPlaylists();

    // Buka halaman startup
    const startup = Settings.get().startupPage || 'home';
    AppRouter.go(startup);
  }

  // ---- Utilities ----
  function rebuildMaps() {
    channelMap.clear();
    categoryMap.clear();
    channels.forEach(ch => {
      channelMap.set(ch.id, ch);
      const grp = ch.groupTitle || 'Lainnya';
      if (!categoryMap.has(grp)) categoryMap.set(grp, []);
      categoryMap.get(grp).push(ch);
    });
  }

  function setConnectionStatus(online) {
    if (!els.connStatus) return;
    els.connStatus.className = 'conn-status ' + (online ? 'online' : 'offline');
    if (els.connDot) els.connDot.className = 'dot ' + (online ? 'online' : 'offline');
    if (els.connText) els.connText.textContent = online ? 'Terhubung' : 'Tidak terhubung';
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2000);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  // ---- Render Sidebar ----
  function renderSidebar() {
    const menu = document.getElementById('sidebar-menu');
    if (!menu) return;
    menu.innerHTML = '';

    const items = [
      { key: 'home', label: 'Home', icon: '🏠' },
      { key: 'live-tv', label: 'Live TV', icon: '📺' },
      { key: 'categories', label: 'Kategori', icon: '📂' },
      { key: 'favorites', label: 'Favorit', icon: '⭐', count: favorites.size },
      { key: 'epg', label: 'EPG Guide', icon: '📅' },
      { key: 'search', label: 'Cari', icon: '🔍' },
      { key: 'settings', label: 'Pengaturan', icon: '⚙️' }
    ];

    // Movies / Series hanya jika ada channel dalam kategori tersebut
    const hasMovies = categoryMap.has('Movies') || categoryMap.has('Film');
    const hasSeries = categoryMap.has('Series') || categoryMap.has('Serial');
    if (hasMovies) items.splice(2, 0, { key: 'movies', label: 'Movies', icon: '🎬' });
    if (hasSeries) items.splice(hasMovies ? 3 : 2, 0, { key: 'series', label: 'Series', icon: '📺' });

    items.forEach(it => {
      const li = document.createElement('li');
      li.className = 'menu-item' + (AppRouter.current() === it.key ? ' active' : '');
      li.dataset.view = it.key;
      li.innerHTML = `<span class="menu-icon">${it.icon}</span>
        <span class="menu-title">${escapeHtml(it.label)}</span>
        ${it.count !== undefined ? `<span class="menu-count">${it.count}</span>` : ''}`;
      menu.appendChild(li);
    });

    // Update status koneksi & count di footer (tanpa rebuild HTML)
    const activeCount = PlaylistManager.getEnabled().length;
    const totalCh = channels.length;
    const connText = document.getElementById('conn-status')?.querySelector('span:last-child');
    if (connText) connText.textContent = `${activeCount} playlist · ${totalCh} channel`;
    setConnectionStatus(Network.isOnline());

    // Focus ulang jika sidebar aktif
    if (AppRouter.current() === 'home') {
      const first = menu.querySelector('.menu-item');
      if (first) Navigation.focus(first);
    }
  }

  // ---- Router view change ----
  async function onViewChange(viewName, params) {
    // Tutup pemain saat pindah halaman (jika pembuka)
    closePlayer();

    // Highlight sidebar
    document.querySelectorAll('.menu-item').forEach(el => {
      el.classList.toggle('active', el.dataset.view === viewName);
    });

    if (els.pageTitle) els.pageTitle.textContent = viewTitle(viewName);

    switch (viewName) {
      case 'home': renderHome(); break;
      case 'live-tv': renderLiveTv(); break;
      case 'movies': renderCategoryByView('movies'); break;
      case 'series': renderCategoryByView('series'); break;
      case 'categories': renderCategories(); break;
      case 'favorites': renderFavorites(); break;
      case 'epg': renderEpg(); break;
      case 'search': renderSearch(); break;
      case 'settings': renderSettings(); break;
      case 'playlist-mgr': renderPlaylistManager(); break;
    }
  }

  function viewTitle(name) {
    const map = {
      home: 'Home', 'live-tv': 'Live TV', categories: 'Kategori',
      favorites: 'Favorit', epg: 'EPG Guide', search: 'Cari', settings: 'Pengaturan',
      'playlist-mgr': 'Kelola Playlist'
    };
    return map[name] || 'TV IPTV';
  }

  // ---- Home Dashboard ----
  function renderHome() {
    const home = els.home;
    if (!home) return;

    const favCh = channels.filter(c => favorites.has(c.id));
    const recCh = recentlyWatched.map(id => channelMap.get(id)).filter(Boolean);
    const nowCh = currentChannel;

    home.innerHTML = `
      <div class="section-header"><h2 class="section-title">Segera Tonton</h2></div>
      <div class="scroll-x" id="home-nowplaying"></div>

      <div class="section-header"><h2 class="section-title">Saluran Favorit</h2>
        <div class="section-actions"><button class="btn-icon" id="home-fav-all" title="Lihat semua favorit">⭐</button></div>
      </div>
      <div class="grid" id="home-favorites"></div>

      <div class="section-header"><h2 class="section-title">Kategori Live TV</h2></div>
      <div class="grid" id="home-categories"></div>

      <div class="section-header"><h2 class="section-title">Playlist Overview</h2>
        <div class="grid" id="home-playlists"></div>
      </div>

      <div class="section-header"><h2 class="section-title">Saluran Ditambahkan Baru</h2>
        <div class="scroll-x" id="home-recent"></div>
      </div>
    `;

    // Now playing card
    const np = document.getElementById('home-nowplaying');
    if (nowCh) {
      const { now, next } = EPG.getCurrentAndNext(nowCh.tvgId || nowCh.id);
      np.innerHTML = `
        <div class="card" style="min-width:340px">
          <div class="card-thumb">
            ${nowCh.logo ? `<img src="${escapeHtml(nowCh.logo)}" class="logo-img">` : `<div class="placeholder">📺</div>`}
            <span class="badge badge-accent" style="position:absolute;bottom:8px;right:8px;">LIVE</span>
          </div>
          <div class="card-body">
            <div class="card-title">${escapeHtml(nowCh.title || nowCh.name)}</div>
            <div class="card-sub">${now ? `Sedang: ${escapeHtml(now.title)}` : 'Tidak ada informasi program'}</div>
            ${next ? `<div class="card-sub text-muted">Berikutnya: ${escapeHtml(next.title)}</div>` : ''}
          </div>
        </div>`;
    } else {
      np.innerHTML = `<div class="card" style="min-width:340px">
        <div class="card-body"><div class="card-title">Pilih saluran</div><div class="card-sub">Buka Live TV untuk memulai menonton.</div></div>
      </div>`;
    }

    // Favorit grid
    renderCardGrid('home-favorites', favCh.slice(0, 8));

    // Kategori grid
    const catItems = Array.from(categoryMap.entries()).map(([grp, chs]) => ({
      title: grp, count: chs.length
    }));
    renderCatGrid('home-categories', catItems);

    // Playlist overview
    const plItems = PlaylistManager.getAll().map(p => ({
      title: p.name, count: p.channels ? p.channels.length : 0, enabled: p.enabled
    }));
    renderPlaylistCards('home-playlists', plItems);

    // Recently added (terakhir di playlist)
    renderCardGrid('home-recent', channels.slice(-6));

    // Event listener klik card
    home.querySelectorAll('.card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.channelId;
        if (id) openChannelById(id);
      });
    });

    document.getElementById('home-fav-all')?.addEventListener('click', () => AppRouter.go('favorites'));
  }

  // ---- Live TV: daftar saluran (grid) ----
  function renderLiveTv() {
    const cont = els.liveTv;
    if (!cont) return;
    cont.innerHTML = `
      <div class="section-header"><h2 class="section-title">Semua Saluran</h2>
        <div class="section-actions">
          <button class="btn-icon" id="live-sort" title="Urutkan">↕️</button>
          <button class="btn-icon" id="live-search" title="Cari saluran">🔍</button>
        </div>
      </div>
      <div class="grid" id="live-grid"></div>
    `;
    renderChannelGrid('live-grid', channels, { showNumbers: true });
    document.getElementById('live-sort')?.addEventListener('click', () => {
      channels.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
      renderChannelGrid('live-grid', channels, { showNumbers: true });
      showToast('Diurutkan A-Z');
    });
    document.getElementById('live-search')?.addEventListener('click', () => AppRouter.go('search'));
  }

  // Render grid channel (menggunakan virtual-ish: render semua yang cocok layar, gunakan document fragment)
  function renderChannelGrid(containerId, list, opts = {}) {
    const cont = document.getElementById(containerId);
    if (!cont) return;
    cont.innerHTML = '';
    const frag = document.createDocumentFragment();

    list.forEach((ch, i) => {
      if (hiddenIds.has(ch.id)) return;
      const card = document.createElement('div');
      card.className = 'card';
      card.dataset.channelId = ch.id;
      const num = opts.showNumbers ? `<span class="badge badge-accent" style="position:absolute;top:8px;left:8px;">${i + 1}</span>` : '';
      const favStar = favorites.has(ch.id) ? '★' : '☆';
      card.innerHTML = `
        ${num}
        <div class="card-thumb">
          ${ch.logo ? `<img src="${escapeHtml(ch.logo)}" class="logo-img">` : `<div class="placeholder">📺</div>`}
        </div>
        <div class="card-body">
          <div class="card-title">${escapeHtml(ch.title || ch.name)}</div>
          <div class="card-sub">${ch.groupTitle || 'Lainnya'}</div>
        </div>
        <button class="focusable btn-icon" style="position:absolute;top:8px;right:8px;">${favStar}</button>
      `;
      // Klik card = buka pemain; tombol star = toggle favorit
      card.querySelector('button')?.addEventListener('click', e => {
        e.stopPropagation();
        toggleFavorite(ch);
        renderChannelGrid(containerId, list, opts);
      });
      card.addEventListener('click', () => openChannelById(ch.id));
      frag.appendChild(card);
    });
    cont.appendChild(frag);
  }

  function renderCardGrid(containerId, list) {
    const cont = document.getElementById(containerId);
    if (!cont) return;
    cont.innerHTML = '';
    const frag = document.createDocumentFragment();
    list.forEach(ch => {
      const card = document.createElement('div');
      card.className = 'card';
      card.dataset.channelId = ch.id;
      card.innerHTML = `
        <div class="card-thumb">
          ${ch.logo ? `<img src="${escapeHtml(ch.logo)}" class="logo-img">` : `<div class="placeholder">📺</div>`}
        </div>
        <div class="card-body">
          <div class="card-title">${escapeHtml(ch.title || ch.name)}</div>
          <div class="card-sub">${ch.groupTitle || 'Lainnya'}</div>
        </div>`;
      card.addEventListener('click', () => openChannelById(ch.id));
      frag.appendChild(card);
    });
    cont.appendChild(frag);
  }

  function renderCatGrid(containerId, items) {
    const cont = document.getElementById(containerId);
    if (!cont) return;
    cont.innerHTML = '';
    const frag = document.createDocumentFragment();
    items.forEach(it => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-body">
          <div class="card-title">${escapeHtml(it.title)}</div>
          <div class="card-sub">${it.count} saluran</div>
        </div>`;
      card.addEventListener('click', () => {
        renderCategoryDetail(it.title);
        AppRouter.go('categories');
      });
      frag.appendChild(card);
    });
    cont.appendChild(frag);
  }

  function renderPlaylistCards(containerId, items) {
    const cont = document.getElementById(containerId);
    if (!cont) return;
    cont.innerHTML = '';
    const frag = document.createDocumentFragment();
    items.forEach(it => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-body">
          <div class="card-title">${escapeHtml(it.title)}</div>
          <div class="card-sub">${it.count} saluran · ${it.enabled ? 'Aktif' : 'Nonaktif'}</div>
        </div>`;
      card.addEventListener('click', () => AppRouter.go('playlist-mgr'));
      frag.appendChild(card);
    });
    cont.appendChild(frag);
  }

  // ---- Kategori detail ----
  function renderCategoryDetail(group) {
    const cont = els.categories;
    if (!cont) return;
    const chs = (categoryMap.get(group) || []).filter(c => !hiddenIds.has(c.id));
    cont.innerHTML = `
      <div class="section-header"><h2 class="section-title">${escapeHtml(group)}</h2></div>
      <div class="grid" id="cat-grid"></div>
    `;
    renderChannelGrid('cat-grid', chs, { showNumbers: false });
  }

  function renderCategoryByView(view) {
    const cont = document.getElementById(`view-${view}`);
    if (!cont) return;
    let grp = null;
    for (const [g] of categoryMap) {
      if (view === 'movies' && /movies|film/i.test(g)) { grp = g; break; }
      if (view === 'series' && (/series|serial/i.test(g))) { grp = g; break; }
    }
    cont.innerHTML = `<div class="section-header"><h2 class="section-title">${escapeHtml(grp || view)}</h2></div><div class="grid" id="${view}-grid"></div>`;
    const chs = grp ? (categoryMap.get(grp) || []).filter(c => !hiddenIds.has(c.id)) : [];
    renderChannelGrid(`${view}-grid`, chs, { showNumbers: false });
  }

  function renderCategories() {
    const cont = els.categories;
    if (!cont) return;
    const items = Array.from(categoryMap.entries()).map(([grp, chs]) => ({ title: grp, count: chs.filter(c => !hiddenIds.has(c.id)).length }));
    cont.innerHTML = `<div class="section-header"><h2 class="section-title">Kategori</h2></div><div class="grid" id="cat-list-grid"></div>`;
    renderCatGrid('cat-list-grid', items);
  }

  // ---- Favorit ----
  function renderFavorites() {
    const cont = els.favorites;
    if (!cont) return;
    const favList = channels.filter(c => favorites.has(c.id) && !hiddenIds.has(c.id));
    cont.innerHTML = `
      <div class="section-header"><h2 class="section-title">Saluran Favorit</h2></div>
      <div class="grid" id="fav-grid"></div>
      ${favList.length === 0 ? `<div class="empty-state"><div class="empty-icon">⭐</div><div class="empty-title">Belum ada favorit</div><div class="empty-desc">Buka Live TV, lalu beri bintang pada saluran favorit Anda.</div></div>` : ''}
    `;
    if (favList.length) renderChannelGrid('fav-grid', favList, { showNumbers: true });
  }

  function toggleFavorite(ch) {
    if (favorites.has(ch.id)) favorites.delete(ch.id);
    else favorites.add(ch.id);
    Storage.set(Storage.KEYS.FAVORITES, Array.from(favorites));
    renderSidebar();
    if (AppRouter.current() === 'favorites') renderFavorites();
    if (AppRouter.current() === 'live-tv') renderLiveTv();
    showToast(favorites.has(ch.id) ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit');
  }

  // ---- Pencarian ----
  function renderSearch() {
    const cont = els.search;
    if (!cont) return;
    cont.innerHTML = `
      <div class="section-header"><h2 class="section-title">Pencarian</h2></div>
      <div class="card" style="max-width:600px">
        <div class="card-body" style="display:flex;gap:12px;align-items:center">
          <input type="text" id="search-input" class="input-box" placeholder="Nama saluran, kategori, atau program…" value="" style="flex:1">
          <button class="btn-primary" id="search-btn">Cari</button>
        </div>
      </div>
      <div class="section-header" style="margin-top:24px"><h2 class="section-title">Hasil</h2></div>
      <div id="search-results"></div>
    `;
    const input = document.getElementById('search-input');
    const btn = document.getElementById('search-btn');
    const results = document.getElementById('search-results');

    Search.setResultHandler(list => {
      results.innerHTML = '';
      if (list.length === 0) { results.textContent = 'Tidak ditemukan'; return; }
      const frag = document.createDocumentFragment();
      list.forEach(r => {
        const div = document.createElement('div');
        div.className = 'list-item focusable';
        div.innerHTML = `<div class="list-item-main"><div class="list-item-title">${escapeHtml(r.item.channel ? r.item.channel.title || r.item.channel.name : r.item.title || '')}</div><div class="list-item-sub">${r.type === 'channel' ? (r.item.groupTitle || '') : 'Program · ' + EPG.formatTime(new Date(r.item.start))}</div></div>`;
        div.addEventListener('click', () => {
          if (r.type === 'channel') openChannelById(r.item.id);
          else AppRouter.go('epg');
        });
        frag.appendChild(div);
      });
      results.appendChild(frag);
    });

    btn.addEventListener('click', () => Search.search(input.value));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { Search.search(input.value); AppRouter.go('search'); } });
  }

  // ---- EPG Guide ----
  async function renderEpg() {
    const cont = els.epg;
    if (!cont) return;

    // Pastikan EPG dimuat
    if (EPG.isEmpty()) {
      cont.innerHTML = `<div class="section-header"><h2 class="section-title">EPG Guide</h2></div>
        <div class="empty-state"><div class="empty-icon">📅</div><div class="empty-title">Belum ada sumber EPG</div><div class="empty-desc">Tambahkan sumber XMLTV di Pengaturan &gt; EPG.</div></div>`;
      return;
    }

    // Bangun tanggal navigasi (hari ini + 6 hari) berbasis Asia/Jakarta
    const TZ = 7 * 60 * 60 * 1000;
    const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const WDAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

    function jakartaDateYMD(offsetDays) {
      const nowMs = Date.now() + TZ;
      const now = new Date(nowMs);
      const baseMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + offsetDays * 86400000;
      const d = new Date(baseMs);
      return { y: d.getUTCFullYear(), m: d.getUTCMonth(), dd: d.getUTCDate(), wday: d.getUTCDay() };
    }

    const dates = [];
    for (let i = 0; i < 7; i++) dates.push(jakartaDateYMD(i));

    cont.innerHTML = `
      <div class="section-header"><h2 class="section-title">EPG Guide</h2></div>
      <div class="epg-toolbar">
        <div class="epg-date-nav">
          ${dates.map((d, i) => `<button class="epg-date-btn ${i === 0 ? 'active' : ''}" data-off="${i}">${WDAYS_ID[d.wday]} ${d.dd}/${MONTHS_ID[d.m]}</button>`).join('')}
        </div>
        <span class="epg-date-label" id="epg-date-label">${WDAYS_ID[dates[0].wday]}, ${dates[0].dd} ${MONTHS_ID[dates[0].m]} ${dates[0].y}</span>
      </div>
      <div class="epg-wrapper">
        <div class="epg-channel-col"><ul class="epg-channel-list" id="epg-channels"></ul></div>
        <div class="epg-timeline-col">
          <div class="epg-times" id="epg-times"></div>
          <div class="epg-grid" id="epg-grid"></div>
        </div>
      </div>
    `;

    const epgChannels = channels.filter(ch => EPG.getMapping(ch.tvgId || ch.id));
    const chListEl = document.getElementById('epg-channels');
    const timesEl = document.getElementById('epg-times');
    const gridEl = document.getElementById('epg-grid');

    // Header waktu (06:00 - 24:00)
    const hours = [6, 8, 10, 12, 14, 16, 18, 20, 22, 24];
    timesEl.innerHTML = hours.map(h => `<div class="epg-time-cell">${String(h).padStart(2, '0')}:00</div>`).join('');

    let offset = 0;

    function renderDay() {
      const date = dates[offset];
      const label = document.getElementById('epg-date-label');
      if (label) label.textContent = `${WDAYS_ID[date.wday]}, ${date.dd} ${MONTHS_ID[date.m]} ${date.y}`;

      // startOfDayMs dalam "ms sejak tengah malam Asia/Jakarta di hari itu"
      // (program wall-clock juga dihitung dengan cara yang sama)
      const startOfDayMs = Date.UTC(date.y, date.m, date.dd);
      const pxPerHour = 100;

      chListEl.innerHTML = '';
      gridEl.innerHTML = '';

      const fragCh = document.createDocumentFragment();
      const fragGrid = document.createDocumentFragment();

      epgChannels.forEach((ch, ci) => {
        const epgId = EPG.getMapping(ch.tvgId || ch.id);
        const progs = epgId ? EPG.getProgramsByDate(ch.tvgId || ch.id, offset) : [];
        const now = EPG.getCurrentAndNext(ch.tvgId || ch.id).now;

        const row = document.createElement('li');
        row.className = 'epg-channel-item' + (ci === 0 ? ' active' : '');
        row.innerHTML = `
          <div class="epg-channel-thumb">
            ${ch.logo ? `<img src="${escapeHtml(ch.logo)}" class="logo-img">` : `<div class="placeholder">📺</div>`}
          </div>
          <span>${escapeHtml(ch.title || ch.name)}</span>`;
        fragCh.appendChild(row);

        const col = document.createElement('div');
        col.className = 'epg-day-col';
        col.style.minWidth = '1000px';

        const programsWrap = document.createElement('div');
        programsWrap.className = 'epg-programs';
        programsWrap.style.position = 'relative';
        programsWrap.style.height = '700px';
        programsWrap.style.width = '1000px';

        progs.forEach(p => {
          const startMs = p.start.getTime() + TZ;   // wall-clock ms sejak tengah malam UTC pada tanggal program
          const stopMs = p.stop.getTime() + TZ;
          // Hanya tampilkan program yang berada di hari ini
          const sp = new Date(startMs);
          if (sp.getUTCFullYear() !== date.y || sp.getUTCMonth() !== date.m || sp.getUTCDate() !== date.dd) return;

          const left = Math.max(0, (startMs - startOfDayMs) / 3600000 * pxPerHour - 6 * pxPerHour);
          const width = Math.max(40, (stopMs - startMs) / 3600000 * pxPerHour);
          const isNow = now && now.title === p.title && now.start.getTime() === p.start.getTime();

          const el = document.createElement('div');
          el.className = 'epg-program ' + (isNow ? 'now' : 'epg-program-upcoming');
          el.style.left = left + 'px';
          el.style.width = width + 'px';
          el.innerHTML = `
            <div class="epg-program-body">
              <div class="epg-program-title">${escapeHtml(p.title)}</div>
              <div class="epg-program-desc">${escapeHtml(p.desc || p.category || '')}</div>
            </div>
            <div class="epg-program-time">${EPG.formatTime(new Date(p.start.getTime()))} - ${EPG.formatTime(new Date(p.stop.getTime()))}</div>
            ${isNow ? `<div class="epg-progress"><div class="epg-progress-bar" style="width:${Math.round(EPG.progress(ch.tvgId || ch.id) * 100)}%"></div></div>` : ''}`;
          programsWrap.appendChild(el);
        });
        col.appendChild(programsWrap);
        fragGrid.appendChild(col);
      });

      chListEl.appendChild(fragCh);
      gridEl.appendChild(fragGrid);
    }

    renderDay();

    document.querySelectorAll('.epg-date-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        offset = parseInt(btn.dataset.off, 10);
        document.querySelectorAll('.epg-date-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderDay();
      });
    });
  }

  // ---- Settings ----
  function renderSettings() {
    const cont = els.settings;
    if (!cont) return;
    const s = Settings.get();
    cont.innerHTML = `
      <div class="settings-grid">
        <div class="settings-card">
          <h3>Pemain</h3>
          <div class="setting-row">
            <div><div class="setting-label">Autoplay</div><div class="setting-desc">Putar saluran otomatis saat dibuka</div></div>
            <label class="toggle ${s.autoplay ? 'checked' : ''}" id="set-autoplay"></label>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Auto-reconnect</div><div class="setting-desc">Mencoba ulang siaran saat terputus</div></div>
            <label class="toggle ${s.autoReconnect ? 'checked' : ''}" id="set-reconnect"></label>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Aspek layar</div><div class="setting-desc">16:9 / 4:3 / otomatis</div></div>
            <select class="select-box" id="set-aspect">
              <option value="16:9">16:9</option>
              <option value="4:3">4:3</option>
              <option value="auto">Otomatis</option>
            </select>
          </div>
        </div>

        <div class="settings-card">
          <h3>EPG</h3>
          <div class="setting-row">
            <div><div class="setting-label">Zona waktu</div><div class="setting-desc">Default: Asia/Jakarta</div></div>
            <input class="input-box" id="set-tz" value="${s.epgTimezone || 'Asia/Jakarta'}">
          </div>
          <div class="btn-group">
            <button class="btn btn-primary" id="set-epg-manage">Kelola Sumber EPG</button>
            <button class="btn btn-small" id="set-epg-refresh">Segarkan Semua</button>
          </div>
        </div>

        <div class="settings-card">
          <h3>Playlist</h3>
          <div class="btn-group">
            <button class="btn btn-primary" id="set-pl-manage">Kelola Playlist</button>
            <button class="btn btn-small" id="set-pl-refresh">Segarkan Semua</button>
          </div>
          <div class="warning-box" style="margin-top:12px">Menghapus playlist akan menghapus semua saluran dari sumber tersebut.</div>
        </div>

        <div class="settings-card">
          <h3>Aplikasi</h3>
          <div class="setting-row">
            <div><div class="setting-label">Halaman startup</div><div class="setting-desc">Halaman pertama saat aplikasi dibuka</div></div>
            <select class="select-box" id="set-startup">
              <option value="home">Home</option>
              <option value="live-tv">Live TV</option>
              <option value="favorites">Favorit</option>
            </select>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Bahasa</div><div class="setting-desc">id / en</div></div>
            <select class="select-box" id="set-lang">
              <option value="id">Indonesia</option>
              <option value="en">English</option>
            </select>
          </div>
          <div class="setting-row">
            <div><div class="setting-label">Tema</div><div class="setting-desc">Dark (default)</div></div>
            <select class="select-box" id="set-theme">
              <option value="dark">Dark</option>
            </select>
          </div>
          <div class="btn-group">
            <button class="btn btn-danger" id="set-reset">Reset Aplikasi</button>
          </div>
        </div>

        <div class="settings-card">
          <h3>Parental Control</h3>
          <div class="setting-row">
            <div><div class="setting-label">Aktifkan PIN</div><div class="setting-desc">Lindungi saluran dan pengaturan</div></div>
            <label class="toggle ${Settings.hasPin() ? 'checked' : ''}" id="set-pin-toggle"></label>
          </div>
          <div class="btn-group" id="set-pin-group" style="${Settings.hasPin() ? '' : 'display:none'}">
            <button class="btn btn-small" id="set-pin-set">Ubah PIN</button>
            <button class="btn btn-small" id="set-pin-clear">Hapus PIN</button>
          </div>
          <div class="btn-group" style="margin-top:8px">
            <button class="btn btn-small" id="set-backup">Ekspor Konfigurasi</button>
            <button class="btn btn-small" id="set-restore">Impor Konfigurasi</button>
          </div>
        </div>
      </div>
    `;

    // Event listeners settings
    document.getElementById('set-autoplay')?.addEventListener('click', () => {
      const val = !s.autoplay;
      Settings.set('autoplay', val);
      document.getElementById('set-autoplay').classList.toggle('checked', val);
    });
    document.getElementById('set-reconnect')?.addEventListener('click', () => {
      const val = !s.autoReconnect;
      Settings.set('autoReconnect', val);
      document.getElementById('set-reconnect').classList.toggle('checked', val);
    });
    document.getElementById('set-aspect')?.addEventListener('change', e => Settings.set('aspectRatio', e.target.value));
    document.getElementById('set-tz')?.addEventListener('change', e => Settings.set('epgTimezone', e.target.value));
    document.getElementById('set-startup')?.addEventListener('change', e => Settings.set('startupPage', e.target.value));
    document.getElementById('set-lang')?.addEventListener('change', e => Settings.set('language', e.target.value));
    document.getElementById('set-epg-manage')?.addEventListener('click', () => AppRouter.go('settings')); // placeholder
    document.getElementById('set-epg-refresh')?.addEventListener('click', async () => {
      await EPG.refreshAll();
      showToast('EPG diperbarui');
      if (AppRouter.current() === 'epg') renderEpg();
    });
    document.getElementById('set-pl-manage')?.addEventListener('click', () => AppRouter.go('playlist-mgr'));
    document.getElementById('set-pl-refresh')?.addEventListener('click', async () => {
      await refreshPlaylists();
      showToast('Playlist diperbarui');
    });
    document.getElementById('set-reset')?.addEventListener('click', () => {
      Settings.reset();
      showToast('Aplikasi di-reset');
      location.reload();
    });

    // Parental PIN
    const pinToggle = document.getElementById('set-pin-toggle');
    const pinGroup = document.getElementById('set-pin-group');
    pinToggle?.addEventListener('click', async () => {
      if (Settings.hasPin()) {
        const ok = await askPin('Masukkan PIN saat ini untuk menonaktifkan');
        if (!ok) { pinToggle.classList.remove('checked'); return; }
        Settings.clearPin();
        pinToggle.classList.remove('checked');
        pinGroup.style.display = 'none';
        showToast('PIN dinonaktifkan');
      } else {
        const pin = await askPin('Buat PIN baru (4 digit)', true);
        if (!pin) { pinToggle.classList.add('checked'); return; }
        await Settings.setPin(pin);
        pinToggle.classList.add('checked');
        pinGroup.style.display = 'block';
        showToast('PIN diaktifkan');
      }
    });
    document.getElementById('set-pin-set')?.addEventListener('click', async () => {
      const pin = await askPin('Masukkan PIN baru (4 digit)', true);
      if (pin) { await Settings.setPin(pin); showToast('PIN diperbarui'); }
    });
    document.getElementById('set-pin-clear')?.addEventListener('click', async () => {
      const ok = await askPin('Masukkan PIN saat ini');
      if (ok) { Settings.clearPin(); pinGroup.style.display = 'none'; pinToggle.classList.remove('checked'); showToast('PIN dihapus'); }
    });

    document.getElementById('set-backup')?.addEventListener('click', () => {
      const data = Settings.exportConfig();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'tviptv-backup.json'; a.click();
      URL.revokeObjectURL(url);
      showToast('Konfigurasi diekspor');
    });
    document.getElementById('set-restore')?.addEventListener('click', async () => {
      const file = await pickFile();
      if (!file) return;
      const text = await file.text();
      try {
        const data = JSON.parse(text);
        Settings.importConfig(data);
        showToast('Konfigurasi diimpor');
        location.reload();
      } catch (e) {
        showToast('Gagal mengimpor: ' + e.message);
      }
    });
  }

  // ---- Playlist Manager ----
  function renderPlaylistManager() {
    const cont = els.playlistMgr;
    if (!cont) return;
    const list = PlaylistManager.getAll();
    cont.innerHTML = `
      <div class="section-header"><h2 class="section-title">Kelola Playlist</h2>
        <button class="btn btn-primary" id="pl-add">Tambah Playlist</button>
      </div>
      <div class="grid" id="pl-list"></div>
    `;
    const plList = document.getElementById('pl-list');
    plList.innerHTML = '';
    list.forEach(p => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-body">
          <div class="card-title">${escapeHtml(p.name)}</div>
          <div class="card-sub">${p.channels ? p.channels.length : 0} saluran · ${p.enabled ? 'Aktif' : 'Nonaktif'} · ${p.autoUpdate ? 'Auto-update' : ''}</div>
          <div class="card-sub text-dim">${escapeHtml(p.url)}</div>
        </div>
        <div class="list-item-actions">
          <button class="btn-icon pl-refresh" title="Segarkan">🔄</button>
          <button class="btn-icon pl-toggle" title="${p.enabled ? 'Nonaktifkan' : 'Aktifkan'}">${p.enabled ? '⏸' : '▶'}</button>
          <button class="btn-icon pl-delete" title="Hapus">🗑️</button>
        </div>
      `;
      card.querySelector('.pl-refresh')?.addEventListener('click', async () => {
        await PlaylistManager.refresh(p.id);
        renderPlaylistManager();
        rebuildMaps();
        Search.setChannelList(PlaylistManager.getMergedChannels().channels);
        showToast('Playlist ' + p.name + ' disegarkan');
      });
      card.querySelector('.pl-toggle')?.addEventListener('click', () => {
        PlaylistManager.setEnabled(p.id, !p.enabled);
        renderPlaylistManager();
        rebuildMaps();
        Search.setChannelList(PlaylistManager.getMergedChannels().channels);
      });
      card.querySelector('.pl-delete')?.addEventListener('click', () => {
        PlaylistManager.remove(p.id);
        renderPlaylistManager();
        rebuildMaps();
        Search.setChannelList(PlaylistManager.getMergedChannels().channels);
      });
      plList.appendChild(card);
    });

    document.getElementById('pl-add')?.addEventListener('click', async () => {
      const name = prompt('Nama playlist:', 'Playlist Baru');
      if (!name) return;
      const url = prompt('URL playlist M3U/M3U8:', 'https://');
      if (!url || !Network.validatePlaylistUrl(url)) { showToast('URL tidak valid'); return; }
      const p = PlaylistManager.add({ name, url });
      PlaylistManager.refresh(p.id);
      renderPlaylistManager();
      rebuildMaps();
      Search.setChannelList(PlaylistManager.getMergedChannels().channels);
      renderSidebar();
      showToast('Playlist ditambahkan');
    });
  }

  // ---- Channel open ----
  function openChannelById(id) {
    const ch = channelMap.get(id);
    if (!ch) return;
    openChannel(ch);
  }

  function openChannel(ch) {
    currentChannel = ch;
    Settings.setLastChannel(ch);
    addRecentlyWatched(ch.id);

    // Info channel dengan program EPG
    const { now, next } = EPG.getCurrentAndNext(ch.tvgId || ch.id);
    ch.currentProgram = now;
    ch.nextProgram = next;

    Player.openChannel(ch, { autoplay: Settings.get().autoplay });
    AppRouter.showOverlay(true);
    document.getElementById('player-wrapper').classList.remove('hidden');
    Navigation.focus(document.getElementById('btn-play-pause'));
  }

  function closePlayer() {
    document.getElementById('player-wrapper')?.classList.add('hidden');
    AppRouter.showOverlay(false);
    Player.pause();
  }

  // Tutup pemain saat menekan BACK di dalam pemain
  document.addEventListener('keydown', e => {
    if (e.key === 'Back' || e.key === 'Escape') {
      if (!document.getElementById('player-wrapper').classList.contains('hidden')) {
        e.preventDefault();
        closePlayer();
      }
    }
  }, { capture: true });

  function addRecentlyWatched(id) {
    if (!id) return;
    recentlyWatched = recentlyWatched.filter(x => x !== id);
    recentlyWatched.unshift(id);
    if (recentlyWatched.length > 20) recentlyWatched.pop();
    Storage.set(Storage.KEYS.RECENTLY_WATCHED, recentlyWatched);
  }

  // ---- Refresh playlist saat start ----
  async function refreshPlaylists() {
    const list = PlaylistManager.getEnabled();
    for (const p of list) {
      if (p.channels.length === 0 || !p.lastRefresh) {
        await PlaylistManager.refresh(p.id);
      }
    }
    channels = PlaylistManager.getMergedChannels().channels;
    rebuildMaps();
    Search.setChannelList(channels);
    renderSidebar();
  }

  // ---- Helper PIN dialog ----
  function askPin(msg, isNew = false) {
    return new Promise(resolve => {
      const pin = prompt(msg + (isNew ? '' : ''));
      resolve(pin ? pin : null);
    });
  }

  function pickFile() {
    return new Promise(resolve => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = () => resolve(input.files?.[0] || null);
      input.click();
    });
  }

  // Expose
  return { init, openChannel, closePlayer, channelList: () => channels, getChannelList: () => channels };
})();
window.App = App;

// Mulai saat DOM siap
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => App.init());
} else {
  App.init();
}
