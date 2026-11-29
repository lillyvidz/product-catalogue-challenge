import 'dotenv/config';
import { createApp } from './app.mjs';
import { ProductCatalogue } from './catalogue.mjs';
import { FakeStoreSource } from './fake-store-source.mjs';
import { createMemoryMailer } from './mailer.mjs';

const port = Number(process.env.PORT ?? 3001);
const catalogue = new ProductCatalogue(new FakeStoreSource());
const mailer = createMemoryMailer();
const app = createApp({
  catalogue,
  mailer,
  salesEmail: process.env.SALES_EMAIL ?? 'sales@example.test',
  allowedOrigin: process.env.CLIENT_ORIGIN ?? 'http://127.0.0.1:5173',
  production: process.env.NODE_ENV === 'production',
});

app.listen(port, process.env.HOST ?? '127.0.0.1', () => {
  console.log(`Catalogue API listening at http://127.0.0.1:${port}`);
});