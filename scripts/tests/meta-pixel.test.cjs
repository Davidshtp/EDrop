const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(pixelId, window = {}) {
  const scripts = [];
  const context = {
    exports: {}, window,
    process: { env: { NEXT_PUBLIC_META_PIXEL_ID: pixelId } },
    document: { createElement: () => ({}), head: { appendChild: s => scripts.push(s) } },
  };
  const { outputText } = ts.transpileModule(fs.readFileSync('src/lib/meta-pixel.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  vm.runInNewContext(outputText, context);
  return { api: context.exports, window, scripts };
}

test('missing or malformed ID disables the pixel', () => {
  for (const id of [undefined, '', 'invalid']) {
    const { api, scripts, window } = load(id);
    api.trackMetaPageView('/product');
    assert.equal(scripts.length, 0);
    assert.equal(window.fbq, undefined);
  }
});

test('queues visits and a single purchase while the network script is loading', () => {
  const { api, scripts, window } = load('123456');
  api.trackMetaPageView('/product');
  api.trackMetaPageView('/product');
  const order = { orderNumber: 'ED-1', totalCop: 129900, quantity: 1, productId: 'p1', phone: 'private' };
  api.trackMetaPurchase(order);
  api.trackMetaPurchase(order);
  api.trackMetaPageView('/other-product');
  assert.equal(scripts.length, 1);
  const queue = JSON.parse(JSON.stringify(window.fbq.queue));
  assert.equal(queue.filter(c => c[0] === 'init').length, 1);
  assert.equal(queue.filter(c => c[2] === 'PageView').length, 2);
  const purchases = queue.filter(c => c[2] === 'Purchase');
  assert.equal(purchases.length, 1);
  assert.equal(purchases[0][3].value, 129900);
  assert.equal(purchases[0][3].currency, 'COP');
  assert.equal(purchases[0][4].eventID, 'order_ED-1');
  assert.equal(JSON.stringify(queue).includes('private'), false);
});

test('pixel failures cannot turn a saved order into a form error', () => {
  const { api } = load('123456', { fbq: () => { throw new Error('blocked'); } });
  assert.doesNotThrow(() => api.trackMetaPurchase({ orderNumber: 'ED-2', totalCop: 100, quantity: 1, productId: 'p' }));
});
