const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function load(storage = new Map(), unavailable = false) {
  let now = 1000000, seq = 0;
  const timers = new Map(), nodes = {}, channels = [], messages = [];
  for (const [, id] of html.matchAll(/id="([^"]+)"/g)) {
    nodes[id] = { textContent: '', style: {}, hidden: id === 'historyPanel', value: '', disabled: false,
      classList: { add() {}, remove() {}, toggle() {} }, listeners: {},
      addEventListener(type, fn) { this.listeners[type] = fn; } };
  }
  const document = { getElementById: id => { assert.ok(nodes[id], id); return nodes[id]; }, addEventListener() {} };
  class FakeDate extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
  class Channel {
    constructor() { if (unavailable) throw Error('Unavailable'); channels.push(this); }
    postMessage(m) { messages.push(m); } close() {}
  }
  const context = vm.createContext({ document, Date: FakeDate, navigator: {}, BroadcastChannel: Channel,
    setInterval(fn, delay) { const id = ++seq; timers.set(id, { fn, delay, at: now + delay, interval: true }); return id; },
    clearInterval(id) { timers.delete(id); },
    setTimeout(fn, delay) { const id = ++seq; timers.set(id, { fn, delay, at: now + delay }); return id; },
    clearTimeout(id) { timers.delete(id); }
  });
  context.window = context; context.self = context;
  Object.defineProperty(context, 'localStorage', { get() {
    if (unavailable) throw Error('Blocked');
    return { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) };
  } });
  vm.runInContext(fs.readFileSync(path.join(root, 'app.js'), 'utf8'), context);
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(script, context);
  return { nodes, timers, storage, messages,
    click(id) { if (!nodes[id].disabled) nodes[id].listeners.click(); },
    send(message) { channels.find(c => c.onmessage).onmessage({ data: message }); },
    tick(ms) {
      const end = now + ms;
      let runs = 0;
      while (true) {
        const next = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        assert.ok(++runs < 10000, 'timer count must stay bounded');
        const [id, timer] = next; now = timer.at;
        if (timer.interval) timer.at += timer.delay; else timers.delete(id);
        timer.fn();
      }
      now = end;
    }
  };
}

test('manual demo loads without sensors, counts, skips, resets and opens history', () => {
  const page = load();
  page.click('tap'); page.click('tap'); page.click('minus');
  assert.equal(page.nodes.count.textContent, '1');
  page.click('nextset'); assert.equal(page.nodes.count.textContent, '01:00');
  page.click('tap'); assert.equal(page.nodes.count.textContent, '01:00');
  page.click('historyBtn'); assert.equal(page.nodes.historyPanel.hidden, false);
  page.click('historyBtn'); assert.equal(page.nodes.historyPanel.hidden, true);
  page.click('nextset'); assert.equal(page.nodes.count.textContent, '0');
  assert.equal(page.nodes.setline.textContent, 'Set 2 · 1 total');
  page.click('reset'); assert.equal(page.nodes.setline.textContent, 'Set 1 · 0 total');
});

test('rest has one scheduled tick, auto-advances once and stops', () => {
  const page = load(); page.click('tap'); page.click('nextset');
  page.tick(10000); assert.equal(page.timers.size, 2);
  assert.equal(page.nodes.count.textContent, '50');
  page.tick(50000); assert.equal(page.nodes.setline.textContent, 'Set 2 · 1 total');
  assert.equal(page.timers.size, 1); // clock only
  page.tick(60000); assert.equal(page.nodes.setline.textContent, 'Set 2 · 1 total');
});

test('reload resumes elapsed rest, including time with the page closed', () => {
  const page = load(); page.click('tap'); page.click('nextset');
  const snap = JSON.parse(page.storage.get('rep-counter-v2'));
  snap.restStartedAt -= 20;
  page.storage.set('rep-counter-v2', JSON.stringify(snap));
  const resumed = load(page.storage);
  assert.equal(resumed.nodes.count.textContent, '40');
  resumed.tick(40000); assert.equal(resumed.nodes.setline.textContent, 'Set 2 · 1 total');
});

test('storage and BroadcastChannel failures do not break manual controls', () => {
  const page = load(new Map(), true); page.click('tap');
  assert.equal(page.nodes.count.textContent, '1');
});

test('protocol accepts supported commands without echo loops', () => {
  const page = load();
  page.send({ v: 1, app: 'glass-rep-counter', cmd: 'setExercise', payload: { exercise: 'Squats' } });
  assert.equal(page.nodes.exercise.value, 'Squats');
  assert.equal(page.messages.length, 0);
  page.click('tap');
  page.send({ v: 1, app: '*', cmd: 'resetReps' });
  assert.equal(page.nodes.count.textContent, '0');
  assert.equal(page.nodes.exercise.value, 'Push-ups');
  assert.equal(page.messages.filter(m => m.cmd === 'resetReps').length, 0);
  page.send({ v: 1, app: '*', cmd: 'ping' });
  assert.equal(page.messages.at(-1).cmd, 'pong');
});
