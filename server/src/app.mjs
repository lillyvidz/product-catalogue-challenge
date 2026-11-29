import { createServer } from 'node:http';

const MAX_BODY_BYTES = 16 * 1024;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sendJson(response, status, body, origin) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': origin,
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error('Request body is too large'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Request body must be valid JSON'), { status: 400 });
  }
}

function validateEnquiry(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'An enquiry object is required.' };
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const productId = Number(body.productId);
  if (!name || name.length > 100) return { error: 'Name is required and must be 100 characters or fewer.' };
  if (!EMAIL_PATTERN.test(email) || email.length > 254) return { error: 'Enter a valid email address.' };
  if (!message || message.length > 2000) return { error: 'Message is required and must be 2,000 characters or fewer.' };
  if (!Number.isInteger(productId) || productId < 1) return { error: 'A valid product is required.' };
  return { value: { name, email, message, productId } };
}

export function createApp({ catalogue, mailer, salesEmail = 'sales@example.test', allowedOrigin = 'http://127.0.0.1:5173', production = false }) {
  return createServer(async (request, response) => {
    const requestOrigin = request.headers.origin;
    const origin = allowedOrigin;
    if (requestOrigin && requestOrigin !== allowedOrigin) {
      sendJson(response, 403, { error: 'Origin not allowed.' }, origin);
      return;
    }
    if (request.method === 'OPTIONS') {
      response.writeHead(204, {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Vary': 'Origin',
      });
      response.end();
      return;
    }

    const url = new URL(request.url, 'http://localhost');
    const path = url.pathname.replace(/\/$/, '') || '/';
    try {
      if (request.method === 'GET' && path === '/api/health') {
        sendJson(response, 200, { status: 'ok' }, origin);
      } else if (request.method === 'GET' && path === '/api/categories') {
        sendJson(response, 200, await catalogue.categories(), origin);
      } else if (request.method === 'GET' && path === '/api/products/featured') {
        sendJson(response, 200, await catalogue.featured(), origin);
      } else if (request.method === 'GET' && path === '/api/products') {
        sendJson(response, 200, await catalogue.search(url.searchParams.get('search') ?? ''), origin);
      } else if (request.method === 'GET' && path.startsWith('/api/categories/') && path.endsWith('/products')) {
        const category = decodeURIComponent(path.slice('/api/categories/'.length, -'/products'.length));
        sendJson(response, 200, await catalogue.categoryProducts(category), origin);
      } else if (request.method === 'GET' && /^\/api\/products\/[^/]+$/.test(path)) {
        const product = await catalogue.product(decodeURIComponent(path.slice('/api/products/'.length)));
        sendJson(response, product ? 200 : 404, product ?? { error: 'Product not found.' }, origin);
      } else if (request.method === 'POST' && path === '/api/enquiries') {
        if (!request.headers['content-type']?.includes('application/json')) {
          sendJson(response, 415, { error: 'Content-Type must be application/json.' }, origin);
          return;
        }
        const body = await readJson(request);
        const validated = validateEnquiry(body);
        if (validated.error) {
          sendJson(response, 400, { error: validated.error }, origin);
          return;
        }
        const product = await catalogue.product(validated.value.productId);
        if (!product) {
          sendJson(response, 404, { error: 'Product not found.' }, origin);
          return;
        }
        await mailer.send({
          to: salesEmail,
          replyTo: validated.value.email,
          subject: `Product enquiry: ${product.title}`,
          text: `From: ${validated.value.name} <${validated.value.email}>\nProduct: ${product.title} (ID ${product.id})\n\n${validated.value.message}`,
        });
        sendJson(response, 201, { message: 'Thank you. Your enquiry has been received.' }, origin);
      } else if (!production && request.method === 'GET' && path === '/api/dev/sales-inbox') {
        sendJson(response, 200, mailer.messages ?? [], origin);
      } else {
        sendJson(response, 404, { error: 'Not found.' }, origin);
      }
    } catch (error) {
      const status = error.status ?? (error.message === 'Product not found.' ? 404 : 502);
      sendJson(response, status, { error: status < 500 ? error.message : 'The request could not be completed.' }, origin);
    }
  });
}