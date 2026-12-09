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
const { DRONE_E88_PRO_MAX_OFFERS, DRONE_E88_PRO_MAX_SLUG, getOrderPricing } = require('../../src/lib/order-pricing.ts');
const { KOJIC_S10_SLUG } = require('../../src/lib/order-pricing.ts');

test('Kojic API calculates all bundle totals and ignores client prices', async () => {
  for (const [quantity, totalCop] of [[1, 69900], [2, 79900], [3, 99900]]) {
    const result = await requestOrder([], { landingSlug: KOJIC_S10_SLUG, quantity, totalCop: 1, price_cop: 1 });
    assert.equal(result.status, 201);
    assert.equal(result.body.summary.totalCop, totalCop);
    assert.equal(result.body.summary.quantity, quantity);
  }
  const invalid = await requestOrder([], { landingSlug: KOJIC_S10_SLUG, quantity: 4 });
  assert.equal(invalid.status, 400);
  for (const quantity of [0, -1, 1.5, 4, NaN]) {
    assert.equal(getOrderPricing(KOJIC_S10_SLUG, 69900, quantity), null);
  }
});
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

test('quantity offers use fixed totals and reject unsupported drone quantities', () => {
  assert.deepEqual(DRONE_E88_PRO_MAX_OFFERS, [
    { quantity: 1, totalCop: 149900 },
    { quantity: 2, totalCop: 239900 },
    { quantity: 3, totalCop: 329900 },
  ]);
  assert.deepEqual(getOrderPricing(DRONE_E88_PRO_MAX_SLUG, 149000, 2), {
    unitPriceCop: 149900, totalCop: 239900,
  });
  assert.equal(getOrderPricing(DRONE_E88_PRO_MAX_SLUG, 149000, 4), null);
  assert.deepEqual(getOrderPricing('another-product', 50000, 2), {
    unitPriceCop: 50000, totalCop: 100000,
  });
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
      return Response.json([{ ...order, id: 'order', order_number: 'ED-TEST' }], { status: 201 });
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
  assert.deepEqual(result.body.summary, { productName: 'Camiseta', variantName: 'Negro / M', quantity: 2, totalCop: 100000 });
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
  assert.equal(result.body.summary.variantName, null);
});

test('API applies server-calculated drone bundle totals and rejects unsupported quantities', async () => {
  for (const [quantity, totalCop] of [[2, 239900], [3, 329900]]) {
    const result = await requestOrder([], { landingSlug: DRONE_E88_PRO_MAX_SLUG, quantity });
    assert.equal(result.status, 201);
    assert.equal(result.inserts[0].product_price_snapshot, 149900);
    assert.equal(result.inserts[0].total_cop, totalCop);
    assert.deepEqual(result.body.summary, {
      productName: 'Camiseta', variantName: null, quantity, totalCop,
    });
  }

  const invalid = await requestOrder([], { landingSlug: DRONE_E88_PRO_MAX_SLUG, quantity: 4 });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.inserts.length, 0);
});

test('email webhook reloads saved order and includes its variant in subject, body and WhatsApp', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../../supabase/functions/notify-order/index.ts'), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const saved = {
    id: 'order', product_id: 'product', order_number: 'ED-TEST', product_name_snapshot: 'Parlante',
    product_variant_name_snapshot: 'Rojo', product_price_snapshot: 129900, quantity: 1, total_cop: 129900,
    customer_first_name: 'Cliente', customer_last_name: 'Prueba', customer_phone: '3001234567',
    customer_address: 'Calle de prueba', customer_city: 'Bogotá', customer_department: 'Bogotá D.C.',
    created_at: '2026-11-28T12:00:00Z',
  };
  let handler;
  let email;
  let failLookup = false;
  const supabase = {
    from(table) {
      const query = {
        select() { return query; }, eq() { return query; }, limit() { return query; },
        async maybeSingle() {
          if (table === 'orders') return failLookup ? { data: null, error: { message: 'offline' } } : { data: saved };
          if (table === 'settings') return { data: { notification_email: 'test@example.invalid', brand_name: 'EDrop' } };
          if (table === 'products') return { data: { images: [], variants: [{ name: 'Renamed later' }] } };
          if (table === 'email_log') return { data: null };
          throw Error(`Unexpected table ${table}`);
        },
        async insert() { return { error: null }; },
      };
      return query;
    },
  };
  const context = {
    exports: {}, require: () => ({ createClient: () => supabase }), Response, console,
    Deno: { serve(fn) { handler = fn; }, env: { get(name) { return name === 'WEBHOOK_SECRET' ? undefined : 'test-only'; } } },
    fetch: async (url, options) => {
      assert.equal(url, 'https://api.resend.com/emails');
      email = JSON.parse(options.body);
      return Response.json({ id: 'test-only' });
    },
  };
  vm.runInNewContext(compiled, context);
  const request = () => new Request('https://test.invalid/notify-order', {
    method: 'POST', body: JSON.stringify({ record: { id: 'order', product_variant_name_snapshot: 'Wrong webhook value' } }),
  });
  assert.equal((await handler(request())).status, 200);
  assert.ok(email.subject.includes('Rojo'));
  assert.ok(email.html.includes('Variante: Rojo'));
  assert.ok(email.text.includes('Variante: Rojo'));
  assert.ok(email.html.includes(encodeURIComponent('• Variante: Rojo')));
  assert.ok(email.html.includes(encodeURIComponent('la variante (Rojo)')));
  assert.ok(!JSON.stringify(email).includes('Wrong webhook value'));
  assert.ok(!JSON.stringify(email).includes('Renamed later'));
  failLookup = true;
  email = null;
  assert.equal((await handler(request())).status, 503);
  assert.equal(email, null);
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

test('discounted bundle notification shows the server-calculated total and savings', () => {
  const source = fs.readFileSync(path.join(__dirname, '../../supabase/functions/notify-order/index.ts'), 'utf8');
  const compiled = ts.transpileModule(source + '\nexport { buildHtml, buildText };', {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const context = { exports: {}, require: () => ({}), Deno: { serve() {} }, console };
  vm.runInNewContext(compiled, context);
  const order = {
    order_number: 'ED-BUNDLE', product_name_snapshot: 'Drone W8 Pro Max',
    product_variant_name_snapshot: null, product_price_snapshot: 149900,
    quantity: 2, total_cop: 239900, customer_first_name: 'Cliente',
    customer_last_name: 'Prueba', customer_phone: '3001234567',
    customer_address: 'Calle de prueba', customer_city: 'Bogotá',
    customer_department: 'Bogotá D.C.', created_at: '2026-11-28T12:00:00Z',
  };
  const html = context.exports.buildHtml(order, 'EDrop', null, '');
  const text = context.exports.buildText(order, 'EDrop', '');
  const formattedTotal = new Intl.NumberFormat('es-CO', {
    style: 'currency', currency: 'COP', maximumFractionDigits: 0,
  }).format(239900);
  assert.ok(html.includes('Ahorro por oferta:'));
  assert.ok(html.includes(formattedTotal));
  assert.ok(text.includes('Ahorro por oferta:'));
  assert.ok(text.includes(formattedTotal));
  const currency = value => new Intl.NumberFormat('es-CO', {
    style: 'currency', currency: 'COP', maximumFractionDigits: 0,
  }).format(value);
  for (const [quantity, total, unit] of [[1, 69900, 69900], [2, 79900, 39950], [3, 99900, 33300]]) {
    const kojic = { ...order, product_name_snapshot: 'Jabon Kojic S10', product_price_snapshot: 69900, quantity, total_cop: total };
    const bundleHtml = context.exports.buildHtml(kojic, 'EDrop', null, '');
    const bundleText = context.exports.buildText(kojic, 'EDrop', '');
    assert.ok(bundleHtml.includes(`${currency(unit)} c/u`));
    assert.ok(bundleText.includes(`Precio por unidad: ${currency(unit)}`));
    assert.ok(bundleHtml.includes(currency(total)));
    if (quantity > 1) {
      assert.ok(!bundleHtml.includes(`${currency(69900)} c/u`));
      assert.ok(!bundleHtml.includes(currency(69900 * quantity)));
    }
  }
});
