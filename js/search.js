/**
 * Global Search — cari di channel name, tvg-name, tvg-id, group-title/category,
 * program title (jika EPG ada), movie/series jika tersedia.
 * Keyboard virtual untuk remote diimplementasi sebagai input tekstual;
 * pada Tizen TV, remote dapat mengirimkan teks melalui input focus.
 */
const Search = (() => {
  let channelList = [];
  let epg = null;
  let onResult = () => {};

  function init({ epgRef }) {
    epg = epgRef;
    bindUI();
  }

  function bindUI() {
    const input = document.getElementById('search-input');
    if (!input) return;
    let timer = null;
    input.addEventListener('input', (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => search(e.target.value), 250);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { search(input.value); }
    });
  }

  function setChannelList(list) { channelList = list || []; }

  function search(query) {
    const q = (query || '').trim().toLowerCase();
    const results = [];

    if (!q) { onResult([]); return; }

    // Cari channel
    channelList.forEach(ch => {
      const haystack = [
        ch.title || ch.name || '',
        ch.tvgName || '',
        ch.tvgId || '',
        ch.groupTitle || ''
      ].join(' ').toLowerCase();

      if (haystack.includes(q)) {
        results.push({ type: 'channel', item: ch, score: scoreMatch(haystack, q) });
      }
    });

    // Cari program dari EPG (via channel yang cocok)
    if (epg) {
      channelList.forEach(ch => {
        const { now, next } = epg.getCurrentAndNext(ch.tvgId || ch.id);
        [now, next].forEach(p => {
          if (!p) return;
          const haystack = (p.title || '').toLowerCase() + ' ' + (p.category || '').toLowerCase();
          if (haystack.includes(q)) {
            results.push({ type: 'program', item: { ...p, channel: ch }, score: scoreMatch(haystack, q) });
          }
        });
      });
    }

    results.sort((a, b) => b.score - a.score);
    onResult(results.slice(0, 50));
  }

  function scoreMatch(haystack, q) {
    if (haystack === q) return 100;
    if (haystack.startsWith(q)) return 80;
    if (haystack.includes(q)) return 50;
    return 0;
  }

  function setResultHandler(cb) { onResult = cb; }

  return { init, setChannelList, search, setResultHandler };
})();
window.Search = Search;
