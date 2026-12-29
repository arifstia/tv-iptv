/**
 * xmltv.js — parser XMLTV teroptimasi untuk file besar (5–50 MB) di Samsung Tizen TV.
 * - Semua regex dikompilasi sekali di luar loop (menghemat GC & CPU di TV).
 * - Mendukung atribut kutip ganda ("...") maupun tunggal ('...').
 * - Waktu tanpa offset dianggap Asia/Jakarta (+0700).
 * - Secara default memangkas jadwal yang sudah lewat > 6 jam atau > 72 jam ke depan
 *   (kirim { keepAll: true } bila ingin menyimpan seluruh riwayat).
 * - Indeks per channel + pencarian biner "sekarang".
 */
const XMLTV = (() => {
  const DEFAULT_OFFSET_MIN = 7 * 60;
  const HOUR_MS = 3600000;

  const RE_TIME = /^(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?\s*(?:([+-])(\d{2}):?(\d{2}))?/;
  const RE_ID = /\bid\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const RE_START = /\bstart\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const RE_STOP = /\bstop\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const RE_CHANNEL = /\bchannel\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const RE_DISPLAY_NAME = /<display-name(?:\s[^>]*)?>([\s\S]*?)<\/display-name>/gi;
  const RE_ICON = /<icon[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const RE_TITLE = /<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/i;
  const RE_DESC = /<desc(?:\s[^>]*)?>([\s\S]*?)<\/desc>/i;
  const RE_CATEGORY = /<category(?:\s[^>]*)?>([\s\S]*?)<\/category>/gi;
  const RE_EPISODE = /<episode-num[^>]*system\s*=\s*(?:"(?:xmltv_ns|onscreen)"|'(?:xmltv_ns|onscreen)')[^>]*>([\s\S]*?)<\/episode-num>/i;

  function parseTimeMs(value) {
    if (!value) return NaN;
    const m = RE_TIME.exec(String(value).trim());
    if (!m) return NaN;
    const y = +m[1], mo = +m[2] - 1, d = +m[3];
    const h = +(m[4] || 0), mi = +(m[5] || 0), s = +(m[6] || 0);
    let offset = DEFAULT_OFFSET_MIN;
    if (m[7]) {
      offset = (+m[8] * 60 + +m[9]) * (m[7] === '-' ? -1 : 1);
    }
    return Date.UTC(y, mo, d, h, mi, s) - offset * 60000;
  }

  function parseTime(value) {
    const ms = parseTimeMs(value);
    if (Number.isNaN(ms)) return null;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function pickAttr(tag, re) {
    const m = re.exec(tag);
    if (!m) return '';
    return U.decodeEntities(m[1] != null ? m[1] : m[2] || '');
  }

  function parse(text, opts = {}) {
    const maxPrograms = opts.maxPrograms > 0 ? opts.maxPrograms : 120000;
    const keepAll = opts.keepAll === true;
    const pastHours = opts.pastHours != null ? opts.pastHours : 6;
    const futureHours = opts.futureHours != null ? opts.futureHours : 72;
    const nowMs = opts.nowMs != null ? opts.nowMs : Date.now();
    const minEndMs = nowMs - pastHours * HOUR_MS;
    const maxStartMs = nowMs + futureHours * HOUR_MS;

    const source = String(text || '');
    const channels = [];
    const programmes = [];
    const seenChannel = new Set();
    let droppedExpired = 0;

    // ---- Channels ----
    let pos = 0;
    while (channels.length < 50000) {
      const start = source.indexOf('<channel', pos);
      if (start < 0) break;
      const tagEnd = source.indexOf('>', start);
      const close = source.indexOf('</channel>', tagEnd);
      if (tagEnd < 0 || close < 0) break;
      const openTag = source.slice(start, tagEnd + 1);
      const inner = source.slice(tagEnd + 1, close);
      const id = pickAttr(openTag, RE_ID);
      if (id && !seenChannel.has(id)) {
        seenChannel.add(id);
        const names = [];
        RE_DISPLAY_NAME.lastIndex = 0;
        let m;
        while ((m = RE_DISPLAY_NAME.exec(inner)) !== null) {
          const name = U.stripTags(m[1]);
          if (name) names.push(name);
        }
        channels.push({ id, names, icon: pickAttr(inner, RE_ICON) });
      }
      pos = close + 10;
    }

    // ---- Programmes ----
    pos = 0;
    while (programmes.length < maxPrograms) {
      const start = source.indexOf('<programme', pos);
      if (start < 0) break;
      const tagEnd = source.indexOf('>', start);
      const close = source.indexOf('</programme>', tagEnd);
      if (tagEnd < 0 || close < 0) break;
      const openTag = source.slice(start, tagEnd + 1);
      const startMs = parseTimeMs(pickAttr(openTag, RE_START));
      if (!Number.isNaN(startMs)) {
        const stopMsRaw = parseTimeMs(pickAttr(openTag, RE_STOP));
        const stopMs = Number.isNaN(stopMsRaw) ? startMs + HOUR_MS : stopMsRaw;
        if (!keepAll && (stopMs < minEndMs || startMs > maxStartMs)) {
          droppedExpired++;
          pos = close + 12;
          continue;
        }
        const channelId = pickAttr(openTag, RE_CHANNEL);
        if (channelId) {
          const inner = source.slice(tagEnd + 1, close);
          const titleMatch = RE_TITLE.exec(inner);
          const title = titleMatch ? U.stripTags(titleMatch[1]) : '';
          if (title) {
            const descMatch = RE_DESC.exec(inner);
            const desc = descMatch ? U.stripTags(descMatch[1]).slice(0, 600) : '';
            const categories = [];
            RE_CATEGORY.lastIndex = 0;
            let cm;
            while ((cm = RE_CATEGORY.exec(inner)) !== null) {
              const cat = U.stripTags(cm[1]);
              if (cat && categories.length < 3) categories.push(cat);
            }
            const epMatch = RE_EPISODE.exec(inner);
            programmes.push({
              c: channelId,
              s: startMs,
              e: stopMs,
              t: title,
              d: desc,
              g: categories,
              ep: epMatch ? U.stripTags(epMatch[1]) : '',
              i: pickAttr(inner, RE_ICON),
            });
          }
        }
      }
      pos = close + 12;
    }

    programmes.sort((a, b) => a.s - b.s);
    return {
      channels,
      programmes,
      stats: {
        channels: channels.length,
        programmes: programmes.length,
        droppedExpired,
        truncated: programmes.length >= maxPrograms,
      },
    };
  }

  // Parser async untuk TV berhardware rendah. Memproses maksimal 300 programme
  // per giliran event-loop agar remote/UI tetap merespons selama XMLTV besar dibaca.
  async function parseAsync(text, opts = {}) {
    const source = String(text || '');
    const batchSize = Math.max(50, Math.min(500, Number(opts.batchSize) || 300));
    const maxPrograms = opts.maxPrograms > 0 ? opts.maxPrograms : 120000;
    const firstProgramme = source.indexOf('<programme');
    const channelPart = firstProgramme < 0 ? source : source.slice(0, firstProgramme);
    const channelResult = parse(channelPart, Object.assign({}, opts, { maxPrograms: 1 }));
    const programmes = [];
    let droppedExpired = 0;
    let cursor = firstProgramme < 0 ? source.length : firstProgramme;
    let truncated = false;

    while (cursor < source.length && programmes.length < maxPrograms) {
      const chunkStart = source.indexOf('<programme', cursor);
      if (chunkStart < 0) break;
      let chunkEnd = chunkStart;
      let count = 0;
      while (count < batchSize) {
        const start = source.indexOf('<programme', chunkEnd);
        if (start < 0) { chunkEnd = source.length; break; }
        const close = source.indexOf('</programme>', start);
        if (close < 0) { chunkEnd = source.length; break; }
        chunkEnd = close + 12;
        count++;
      }
      if (chunkEnd <= chunkStart) break;
      const part = parse(source.slice(chunkStart, chunkEnd), Object.assign({}, opts, {
        maxPrograms: maxPrograms - programmes.length,
      }));
      for (let i = 0; i < part.programmes.length; i++) programmes.push(part.programmes[i]);
      droppedExpired += part.stats.droppedExpired;
      cursor = chunkEnd;
      if (programmes.length >= maxPrograms) truncated = true;
      if (cursor < source.length) await new Promise(resolve => setTimeout(resolve, 0));
      if (count === 0) break;
    }

    programmes.sort((a, b) => a.s - b.s);
    return {
      channels: channelResult.channels,
      programmes,
      stats: { channels: channelResult.channels.length, programmes: programmes.length, droppedExpired,
        truncated: truncated || programmes.length >= maxPrograms },
    };
  }

  function buildIndex(programmes) {
    const index = new Map();
    for (let i = 0; i < programmes.length; i++) {
      const p = programmes[i];
      let arr = index.get(p.c);
      if (!arr) { arr = []; index.set(p.c, arr); }
      arr.push(p);
    }
    return index;
  }

  /** Program yang sedang tayang pada waktu tertentu (binary search). */
  function programAt(sorted, time) {
    if (!sorted || !sorted.length) return null;
    let lo = 0, hi = sorted.length - 1, found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid].s <= time) { found = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    if (found < 0) return null;
    for (let i = found; i >= Math.max(0, found - 2); i--) {
      if (sorted[i].s <= time && time < sorted[i].e) return sorted[i];
    }
    return null;
  }

  function nextAfter(sorted, time) {
    if (!sorted || !sorted.length) return null;
    let lo = 0, hi = sorted.length - 1, found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid].s > time) { found = mid; hi = mid - 1; }
      else lo = mid + 1;
    }
    return found >= 0 ? sorted[found] : null;
  }

  return { parse, parseAsync, parseTime, buildIndex, programAt, nextAfter };
})();
window.XMLTV = XMLTV;
