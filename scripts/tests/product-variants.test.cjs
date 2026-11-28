// Compile the actual TypeScript modules in memory; no external services or orders.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: filename,
  });
  module._compile(outputText, filename);
};

const { productVariantsSchema, resolveOrderVariant } = require('../../src/lib/variants.ts');
const { createOrderSchema } = require('../../src/lib/schemas.ts');
const { onRequestPost } = require('../../functions/api/orders.ts');
const black = { id: '11111111-1111-4111-8111-111111111111', name: 'Negro / M', available: true };
const blue = { id: '22222222-2222-4222-8222-222222222222', name: 'Azul / L', available: false };
const form = {
  firstName: 'Cliente', lastName: 'Prueba', phone: '3001234567', city: 'Bogotá',
  department: 'Bogotá D.C.', address: 'Calle 123 #45-67', landingSlug: 'prueba', quantity: 1,
};

test('catalog trims labels and rejects blank, duplicate, invalid and excessive options', () => {
  assert.equal(productVariantsSchema.parse([{ ...black, name: ' Negro / M ' }])[0].name, 'Negro / M');
  for (const options of [
    [{ ...black, name: '  ' }],
    [black, { ...blue, name: ' NEGRO / m ' }],
    [black, { ...blue, id: black.id }],
    [{ ...black, id: 'bad-id' }],
    [{ ...black, available: 'true' }],
    Array.from({ length: 51 }, (_, i) => ({ ...black, name: String(i) })),
  ]) assert.equal(productVariantsSchema.safeParse(options).success, false);
  assert.equal(productVariantsSchema.safeParse([]).success, true);
});

test('selection requires an available option and rejects stale IDs', () => {
  assert.deepEqual(resolveOrderVariant(undefined), { ok: true, variant: null });
  assert.equal(resolveOrderVariant([], black.id).ok, false);
  assert.equal(resolveOrderVariant([black, blue]).ok, false);
  assert.equal(resolveOrderVariant([black, blue], blue.id).ok, false);
  assert.equal(resolveOrderVariant([blue], blue.id).ok, false);
  assert.equal(resolveOrderVariant([black], blue.id).ok, false);
  assert.deepEqual(resolveOrderVariant([black, blue], black.id), { ok: true, variant: black });
});

test('request schema keeps old clients working and rejects malformed variant IDs', () => {
  assert.equal(createOrderSchema.safeParse(form).success, true);
  assert.equal(createOrderSchema.safeParse({ ...form, variantId: '' }).success, true);
  assert.equal(createOrderSchema.safeParse({ ...form, variantId: 'invalid' }).success, false);
});

async function requestOrder(variants, input = {}, insertError) {
  const originalFetch = global.fetch;
  const inserts = [];
  global.fetch = async (url, init) => {
    const route = String(url);
    if (route.includes('/rest/v1/landings?')) {
      return Response.json([{ id: 'landing', product: { id: 'product', name: 'Camiseta', price_cop: 50000, status: 'active', variants } }]);
    }
    if (route.includes('/rest/v1/orders?')) {
      const order = JSON.parse(init.body);
      inserts.push(order);
      if (insertError) return Response.json(insertError, { status: 400 });
      return Response.json([{ id: 'order', order_number: 'ED-TEST', product_variant_name_snapshot: order.product_variant_name_snapshot }], { status: 201 });
    }
    if (route.endsWith('/rest/v1/landing_events')) return new Response(null, { status: 201 });
    throw new Error(`Unexpected request: ${route}`);
  };
  try {
    const response = await onRequestPost({
      request: new Request('https://test.invalid/api/orders', { method: 'POST', body: JSON.stringify({ ...form, ...input }) }),
      env: { SUPABASE_URL: 'https://db.invalid', SUPABASE_SERVICE_ROLE_KEY: 'test-only' },
    });
    return { status: response.status, body: await response.json(), inserts };
  } finally { global.fetch = originalFetch; }
}

test('API snapshots catalog variant name, ignores forged prices/names, preserves quantity', async () => {
  const result = await requestOrder([black, blue], {
    variantId: black.id, quantity: 2, product_variant_name_snapshot: 'Forged', price_cop: 1,
  });
  assert.equal(result.status, 201);
  assert.equal(result.body.variantName, 'Negro / M');
  assert.equal(result.inserts[0].product_variant_id, black.id);
  assert.equal(result.inserts[0].product_variant_name_snapshot, 'Negro / M');
  assert.equal(result.inserts[0].total_cop, 100000);
});

test('API does not create orders for missing, removed or unavailable variants', async () => {
  for (const [variants, input] of [
    [[black, blue], {}], [[black, blue], { variantId: blue.id }],
    [[blue], { variantId: black.id }], [[], { variantId: black.id }],
    [[{ ...black, available: false }], { variantId: black.id }],
  ]) {
    const result = await requestOrder(variants, input);
    assert.equal(result.status, 400);
    assert.equal(result.body.field, 'variantId');
    assert.equal(result.inserts.length, 0);
  }
});

test('API creates ordinary orders for products without variants', async () => {
  const result = await requestOrder([]);
  assert.equal(result.status, 201);
  assert.equal(result.inserts[0].product_variant_id, null);
  assert.equal(result.inserts[0].product_variant_name_snapshot, null);
});

test('API surfaces transactional catalog changes as a recoverable selection error', async () => {
  const result = await requestOrder([black], { variantId: black.id }, { code: '23514', message: 'VARIANT_UNAVAILABLE' });
  assert.equal(result.status, 409);
  assert.equal(result.body.field, 'variantId');
  assert.equal(result.body.orderNumber, undefined);
});

test('notifications preserve the historic variant, escape HTML and include it in WhatsApp', () => {
  const source = fs.readFileSync(path.join(__dirname, '../../supabase/functions/notify-order/index.ts'), 'utf8');
  const compiled = ts.transpileModule(source + '\nexport { buildHtml, buildText };', {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const context = { exports: {}, require: () => ({}), Deno: { serve() {} }, console };
  vm.runInNewContext(compiled, context);
  const order = {
    order_number: 'ED-TEST', product_name_snapshot: 'Camiseta',
    product_variant_name_snapshot: '<Negro & M>', product_price_snapshot: 50000,
    quantity: 1, total_cop: 50000, customer_first_name: 'Cliente', customer_last_name: 'Prueba',
    customer_phone: '3001234567', customer_address: 'Calle de prueba', customer_city: 'Bogotá',
    customer_department: 'Bogotá D.C.', created_at: '2026-11-28T12:00:00Z',
  };
  const html = context.exports.buildHtml(order, 'EDrop', null, '');
  assert.ok(html.includes('Variante: &lt;Negro &amp; M&gt;'));
  assert.ok(html.includes(encodeURIComponent('• Variante: <Negro & M>')));
  assert.ok(context.exports.buildText(order, 'EDrop', '').includes('Variante: <Negro & M>'));
  delete order.product_variant_name_snapshot;
  assert.ok(!context.exports.buildText(order, 'EDrop', '').includes('Variante:'));
  assert.ok(!context.exports.buildHtml(order, 'EDrop', null, '').includes('Variante:'));
});
