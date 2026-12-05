/**
 * XMLTV Parser — mem-parsing EPG besar dengan penggunaan memori efisien.
 * Format waktu: "YYYYMMDDHHMMSS +0700" (Asia/Jakarta = +07:00)
 */
const XMLTVParser = (() => {

  // Parse waktu XMLTV -> Date (menghandle zona offset)
  function parseXMLTVTime(str) {
    if (!str) return null;
    const m = str.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s+([+-]\d{2})(\d{2})$/);
    if (!m) return null;

    const y = +m[1], mo = +m[2] - 1, d = +m[3],
          h = +m[4], mi = +m[5], s = +m[6];
    const offH = +m[7], offM = +m[8];

    // Buat date dalam zona lokal offset yang ada di string
    const localMs = Date.UTC(y, mo, d, h, mi, s);
    const offsetMs = (offH * 60 + offM) * 60 * 1000;
    // Ubah UTC ms -> ms sebenarnya (kurangi offset)
    return new Date(localMs - offsetMs);
  }

  /**
   * Parse teks XMLTV.
   * @returns {{
   *   channels: Array<{id, displayNames, icon}>,
   *   programmes: Array<{start, stop, channel, title, desc, category, icon}>,
   *   stats: {channels, programmes}
   * }}
   */
  function parse(text) {
    if (!text) return { channels: [], programmes: [], stats: { channels: 0, programmes: 0 } };

    const channels = [];
    const programmes = [];

    // Split menjadi blok untuk menghemat memori vs DOMParser (Tizen DOMParser berat)
    // Ambil semua <channel ...> ... </channel>
    const channelRe = /<channel[^>]*id="([^"]*)"[^>]*>([\s\S]*?)<\/channel>/gi;
    let m;
    while ((m = channelRe.exec(text)) !== null) {
      const id = m[1];
      const inner = m[2];

      const displayNames = [];
      let dnRe = /<display-name[^>]*>([\s\S]*?)<\/display-name>/gi;
      let dm;
      while ((dm = dnRe.exec(inner)) !== null) {
        displayNames.push(stripTags(dm[1]).trim());
      }

      const iconRe = /<icon[^>]*src="([^"]*)"[^>]*\/?>/i;
      const im = iconRe.exec(inner);
      const icon = im ? im[1] : '';

      channels.push({ id, displayNames, icon });
    }

    // Program: <programme start="..." stop="..." channel="..."> ... </programme>
    const progRe = /<programme[^>]*start="([^"]*)"[^>]*stop="([^"]*)"[^>]*channel="([^"]*)"[^>]*>([\s\S]*?)<\/programme>/gi;
    while ((m = progRe.exec(text)) !== null) {
      const start = parseXMLTVTime(m[1]);
      const stop = parseXMLTVTime(m[2]);
      const channel = m[3];
      const inner = m[4];

      let title = '';
      const tRe = /<title[^>]*>([\s\S]*?)<\/title>/i;
      const tm = tRe.exec(inner);
      if (tm) title = stripTags(tm[1]).trim();

      let desc = '';
      const dRe = /<desc[^>]*>([\s\S]*?)<\/desc>/i;
      const dm2 = dRe.exec(inner);
      if (dm2) desc = stripTags(dm2[1]).trim();

      let category = '';
      const cRe = /<category[^>]*>([\s\S]*?)<\/category>/i;
      const cm = cRe.exec(inner);
      if (cm) category = stripTags(cm[1]).trim();

      programmes.push({ start, stop, channel, title, desc, category });
    }

    return {
      channels,
      programmes,
      stats: { channels: channels.length, programmes: programmes.length }
    };
  }

  function stripTags(html) {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '');
  }

  // Indeks cepat: channel -> daftar programme terurut waktu
  function buildProgramIndex(programmes) {
    const index = new Map();
    programmes.forEach(p => {
      if (!index.has(p.channel)) index.set(p.channel, []);
      index.get(p.channel).push(p);
    });
    index.forEach(arr => arr.sort((a, b) => a.start - b.start));
    return index;
  }

  return { parse, parseXMLTVTime, buildProgramIndex };
})();
window.XMLTVParser = XMLTVParser;
