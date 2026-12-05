/**
 * M3U Parser — mendukung:
 *   #EXTM3U
 *   #EXTINF:-1 xui-id="..." tvg-id="..." tvg-name="..." tvg-logo="..." group-title="...",Title
 *   #EXTGRP:Group Name
 *   Stream URL
 *
 * Optimasi: line-by-line, tanpa split array besar, regex per-line.
 * Channel duplikat TIDAK dihapus otomatis; diberi flag duplicate.
 */
const M3UParser = (() => {

  // Parse atribut dari baris #EXTINF
  function parseAttributes(line) {
    const attrs = {};
    // Format: #EXTINF:-1 xui-id="123" tvg-id="id" tvg-name="Name" tvg-logo="url" group-title="Group",Title
    const attrRegex = /([\w-]+)="([^"]*)"/g;
    let m;
    while ((m = attrRegex.exec(line)) !== null) {
      const key = m[1].toLowerCase();
      attrs[key] = m[2];
    }
    return attrs;
  }

  function parseLine(line) {
    const trimmed = line.trim();
    if (!trimmed) return null;

    // EXTINF
    if (trimmed.startsWith('#EXTINF:')) {
      // Durasi setelah : sampai spasi pertama
      const durMatch = trimmed.match(/^#EXTINF:([^,\s]+)/);
      const duration = durMatch ? parseFloat(durMatch[1]) : -1;

      const attrs = parseAttributes(trimmed);
      const commaIdx = trimmed.lastIndexOf(',');
      const title = commaIdx > 0 ? trimmed.substring(commaIdx + 1).trim() : '';

      return {
        type: 'extinf',
        duration,
        title,
        'tvg-id': attrs['tvg-id'] || '',
        'tvg-name': attrs['tvg-name'] || '',
        'tvg-logo': attrs['tvg-logo'] || '',
        'group-title': attrs['group-title'] || '',
        'xui-id': attrs['xui-id'] || '',
        attrs
      };
    }

    // EXTGRP
    if (trimmed.startsWith('#EXTGRP:')) {
      return {
        type: 'extgrp',
        group: trimmed.substring('#EXTGRP:'.length).trim()
      };
    }

    // Stream URL (http/https/mms/rtsp)
    if (/^(https?|mms|rtsp|rtp):\/\//i.test(trimmed)) {
      return { type: 'url', url: trimmed };
    }

    // Directive lain (boleh diabaikan)
    if (trimmed.startsWith('#')) {
      return { type: 'directive', line: trimmed };
    }

    return { type: 'text', text: trimmed };
  }

  /**
   * Parse teks M3U menjadi array channel.
   * @param {string} text
   * @returns {{channels: Array, groups: Set, stats: Object}}
   */
  function parse(text) {
    const channels = [];
    const groups = new Set();
    const seenUrls = new Set();
    let duplicateCount = 0;

    // Gunakan split regex untuk menangani CRLF/LF/CR
    const lines = text.split(/\r?\n/);

    let currentExtinf = null;
    let currentExtgrp = null;
    let pendingDirective = null;

    for (let i = 0; i < lines.length; i++) {
      const parsed = parseLine(lines[i]);
      if (!parsed) continue;

      if (parsed.type === 'extinf') {
        currentExtinf = parsed;
        pendingDirective = null;
      } else if (parsed.type === 'extgrp') {
        currentExtgrp = parsed.group;
      } else if (parsed.type === 'url' && currentExtinf) {
        const ch = {
          id: `ch_${i}`,
          title: currentExtinf.title || currentExtinf['tvg-name'] || 'Unnamed Channel',
          tvgId: currentExtinf['tvg-id'],
          tvgName: currentExtinf['tvg-name'],
          tvgLogo: currentExtinf['tvg-logo'],
          groupTitle: currentExtinf['group-title'] || currentExtgrp || 'Other',
          xuiId: currentExtinf['xui-id'],
          url: parsed.url,
          duration: currentExtinf.duration,
          source: null, // diisi oleh playlist manager
          isDuplicate: false,
          isFav: false,
          isHidden: false
        };

        // Deteksi duplikat (URL sama)
        if (seenUrls.has(ch.url)) {
          ch.isDuplicate = true;
          duplicateCount++;
        }
        seenUrls.add(ch.url);

        channels.push(ch);
        groups.add(ch.groupTitle);

        currentExtinf = null;
        currentExtgrp = null;
      } else if (parsed.type === 'directive') {
        pendingDirective = parsed.line;
      }
    }

    return {
      channels,
      groups: Array.from(groups),
      stats: {
        total: channels.length,
        duplicates: duplicateCount,
        groups: groups.size
      }
    };
  }

  /**
   * Merge beberapa hasil parse (multi-playlist).
   * Identitas sumber tetap dijaga.
   */
  function merge(results) {
    const merged = [];
    const seen = new Map();

    results.forEach(result => {
      if (!result || !result.channels) return;
      result.channels.forEach(ch => {
        const key = ch.url;
        if (seen.has(key)) {
          ch.isDuplicate = true;
        }
        seen.set(key, true);
        merged.push(ch);
      });
    });

    return {
      channels: merged,
      groups: [...new Set(merged.map(c => c.groupTitle))],
      stats: {
        total: merged.length,
        duplicates: merged.filter(c => c.isDuplicate).length
      }
    };
  }

  return { parse, merge, parseLine };
})();
window.M3UParser = M3UParser;
