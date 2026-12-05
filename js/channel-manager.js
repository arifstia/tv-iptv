/**
 * Channel Manager — pengelola daftar channel (gabungan playlist),
 * kategori, pencarian, urutan, dan filter (favorit/hidden).
 * Data channel disediakan oleh PlaylistManager; manager menyediakan
 * operasi komponen (filter, sort, cari) untuk view.
 */
const ChannelManager = (() => {
  let channels = [];
  let order = 'default'; // 'default' | 'name' | 'newest'
  let favorites = new Set();
  let hidden = new Set();

  function setChannels(list) { channels = list || []; }

  function getChannels() { return channels.slice(); }

  function setOrder(order) { this.order = order; return true; }

  function toggleFavorite(id) { if (favorites.has(id)) favorites.delete(id); else favorites.add(id); return favorites.has(id); }
  function isFavorite(id) { return favorites.has(id); }
  function setHidden(id, hiddenFlag) { if (hiddenFlag) hidden.add(id); else hidden.delete(id); return !hidden.has(id); }

  function search(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return this.getChannels();
    return this.getChannels().filter(ch => {
      const haystack = [ch.title, ch.tvgName, ch.tvgId, ch.groupTitle].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }

  function filterBy(category) {
    if (!category) return this.getChannels();
    return this.getChannels().filter(ch => (ch.groupTitle || '') === category);
  }

  function sorted() {
    const arr = this.getChannels().filter(ch => !hidden.has(ch.id));
    if (order === 'name') arr.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    else if (order === 'newest') arr.sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0));
    return arr;
  }

  // Daftar kategori unik
  function categories() {
    const set = new Set();
    this.getChannels().forEach(ch => { if (ch.groupTitle) set.add(ch.groupTitle); });
    return Array.from(set);
  }

  function get(id) { return this.getChannels().find(c => c.id === id) || null; }

  return {
    setChannels, getChannels, setOrder, toggleFavorite, isFavorite,
    setHidden, search, filterBy, sorted, categories, get
  };
})();
window.ChannelManager = ChannelManager;
