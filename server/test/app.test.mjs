import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.mjs';
import { createMemoryMailer } from '../src/mailer.mjs';

const product = { id: 7, title: 'Canvas bag', category: 'accessories', price: 24.5 };
const catalogue = {
  categories: async () => ['accessories'],
  featured: async () => [product],
  search: async () => [product],
  categoryProducts: async () => ({ featured: [product], additional: [] }),
  product: async (id) => Number(id) === product.id ? product : null,
};

async function withServer(run) {
  const mailer = createMemoryMailer();
  const server = createApp({ catalogue, mailer });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`, mailer);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('enquiry validates contact details, sends to the inbox and returns thank-you response', async () => {
  await withServer(async (base, mailer) => {
    const response = await fetch(`${base}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 7, name: 'Rae Example', email: 'rae@example.com', message: 'Please tell me more.' }),
    });
    assert.equal(response.status, 201);
    assert.match((await response.json()).message, /Thank you/);
    assert.equal(mailer.messages.length, 1);
    assert.equal(mailer.messages[0].to, 'sales@example.test');
    assert.equal(mailer.messages[0].replyTo, 'rae@example.com');
    assert.match(mailer.messages[0].text, /Canvas bag/);
  });
});

test('invalid email is rejected without sending a message', async () => {
  await withServer(async (base, mailer) => {
    const response = await fetch(`${base}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: 7, name: 'Rae', email: 'not-an-email', message: 'Hello' }),
    });
    assert.equal(response.status, 400);
    assert.equal(mailer.messages.length, 0);
  });
});

test('unknown products return not found', async () => {
  await withServer(async (base) => {
    const response = await fetch(`${base}/api/products/999`);
    assert.equal(response.status, 404);
  });
});