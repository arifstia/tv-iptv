'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const context = {
  window: {}, console, Intl, Date, URL, Math, Number, String, parseInt, parseFloat,
  Set, Map, JSON, isFinite, setTimeout, performance: { now: () => 1000 },
};
vm.createContext(context);

function load(file) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}

load('js/core/util.js');
load('js/data/m3u.js');
load('js/data/xmltv.js');

const U = context.window.U;
const M3U = context.window.M3U;
const XMLTV = context.window.XMLTV;

// Entity normal dan entity numerik rusak tidak boleh membuat parser crash.
assert.strictEqual(U.decodeEntities('A &amp; B'), 'A & B');
assert.strictEqual(U.decodeEntities('bad &#99999999; value'), 'bad &#99999999; value');
assert.strictEqual(U.decodeEntities('bad &#x110000; value'), 'bad &#x110000; value');
assert.strictEqual(U.decodeEntities('bad &#xD800; value'), 'bad &#xD800; value');

// M3U normal, header URL pipe, dan percent-encoding rusak.
const normal = '#EXTM3U\n#EXTINF:-1 tvg-id="news",News\nhttps://example.test/live.m3u8';
assert.strictEqual(M3U.isPlaylist(normal), true);
assert.strictEqual(M3U.parse(normal).channels.length, 1);
const piped = '#EXTM3U\n#EXTINF:-1,News\nhttps://example.test/live.m3u8|User-Agent=Test%20Agent';
assert.strictEqual(M3U.parse(piped).channels[0].headers['User-Agent'], 'Test Agent');
const malformedPipe = '#EXTM3U\n#EXTINF:-1,News\nhttps://example.test/live.m3u8|User-Agent=%E0%A4%A';
assert.strictEqual(M3U.parse(malformedPipe).channels.length, 1);

// XMLTV valid and malformed numeric entities.
const xml = '<tv><channel id="news"><display-name>News</display-name></channel>' +
  '<programme start="20261229210000 +0700" stop="20261229220000 +0700" channel="news">' +
  '<title>News &#99999999;</title></programme></tv>';
const parsed = XMLTV.parse(xml, { nowMs: Date.UTC(2026, 11, 29, 14) });
assert.strictEqual(parsed.channels.length, 1);
assert.strictEqual(parsed.programmes.length, 1);
assert.strictEqual(parsed.programmes[0].t, 'News &#99999999;');
assert.strictEqual(XMLTV.programAt(parsed.programmes, parsed.programmes[0].s + 1000).t, parsed.programmes[0].t);

(async () => {
  const asyncParsed = await XMLTV.parseAsync(xml, { nowMs: Date.UTC(2026, 11, 29, 14), batchSize: 50 });
  assert.strictEqual(asyncParsed.channels.length, parsed.channels.length);
  assert.strictEqual(asyncParsed.programmes.length, parsed.programmes.length);
  assert.strictEqual(asyncParsed.programmes[0].t, parsed.programmes[0].t);

  const many = ['<tv><channel id="c"><display-name>Channel</display-name></channel>'];
  for (let i = 0; i < 650; i++) {
    const hh = String(20 + Math.floor(i / 60)).padStart(2, '0');
    const mm = String(i % 60).padStart(2, '0');
    many.push(`<programme start="20261229${hh}${mm}00 +0700" stop="20261229${hh}${mm}59 +0700" channel="c"><title>Show ${i}</title></programme>`);
  }
  many.push('</tv>');
  const manyXml = many.join('');
  const syncMany = XMLTV.parse(manyXml, { nowMs: Date.UTC(2026, 11, 29, 13), keepAll: true });
  const asyncMany = await XMLTV.parseAsync(manyXml, { nowMs: Date.UTC(2026, 11, 29, 13), keepAll: true, batchSize: 50 });
  assert.strictEqual(asyncMany.channels.length, syncMany.channels.length);
  assert.strictEqual(asyncMany.programmes.length, syncMany.programmes.length);
  assert.deepStrictEqual(Array.from(asyncMany.programmes, x => x.t), Array.from(syncMany.programmes, x => x.t));
  console.log('SMOKE_TESTS_OK');
})().catch(err => { console.error(err); process.exitCode = 1; });
