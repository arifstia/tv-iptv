'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

class FakeClassList {
  add() {}
  remove() {}
  contains() { return false; }
}

class FakeButton {
  constructor() { this.handlers = {}; this.classList = new FakeClassList(); }
  addEventListener(type, fn) { (this.handlers[type] ||= []).push(fn); }
  click() { for (const fn of this.handlers.click || []) fn({}); }
}

class FakeModal {
  constructor() { this.button = new FakeButton(); this.handlers = {}; }
  querySelectorAll(selector) { return selector === '[data-action-index]' ? [this.button] : []; }
  querySelector() { return null; }
  addEventListener(type, fn) { (this.handlers[type] ||= []).push(fn); }
}

class FakeHost {
  constructor() { this.modalCount = 0; this.modals = []; this._html = ''; }
  set innerHTML(value) {
    this._html = value;
    if (value) {
      const modal = new FakeModal();
      this.modals.push(modal);
      this.modalCount++;
      this.firstElementChild = modal;
    } else {
      this.firstElementChild = null;
    }
  }
  get innerHTML() { return this._html; }
}

const host = new FakeHost();
const backdrop = { onclick: null };
const layer = {
  classList: new FakeClassList(),
  querySelector: () => backdrop,
};
const body = { appendChild() {} };
let created = 0;
const document = {
  body,
  createElement: () => {
    created++;
    return created === 1 ? layer : { className: '', id: '', innerHTML: '', appendChild() {} };
  },
  getElementById: id => id === 'modal-host' ? host : null,
  contains: () => true,
  dispatchEvent() {},
};
const context = {
  window: {}, document, console,
  setTimeout, clearTimeout,
  CustomEvent: function CustomEvent(name) { this.type = name; },
  U: { escapeHtml: value => String(value == null ? '' : value) },
  Keys: { on() {} },
  Focus: { getScope: () => null, push() {}, pop() {}, setScope() {}, focus() {} },
};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/core/ui.js'), 'utf8'), context);
context.window.UI.init();

(async () => {
  const first = context.window.UI.open({ title: 'first', actions: [{ label: 'ok', value: true }] });
  const second = context.window.UI.open({ title: 'second', actions: [{ label: 'ok', value: true }] });
  assert.strictEqual(host.modalCount, 1, 'second modal must wait in queue');
  host.modals[0].button.click();
  const firstResult = await first;
  assert.strictEqual(firstResult.action, true);
  assert.strictEqual(firstResult.value, null);
  await new Promise(resolve => setTimeout(resolve, 60));
  assert.strictEqual(host.modalCount, 2, 'closing by action button must advance queue');
  host.modals[1].button.click();
  const secondResult = await second;
  assert.strictEqual(secondResult.action, true);
  assert.strictEqual(secondResult.value, null);
  console.log('UI_QUEUE_TEST_OK');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
