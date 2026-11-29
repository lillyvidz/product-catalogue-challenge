const DEFAULT_BASE_URL = 'https://fakestoreapi.com';
const CACHE_MS = 60_000;

export class FakeStoreSource {
  constructor({ baseUrl = process.env.FAKE_STORE_API_URL ?? DEFAULT_BASE_URL, fetchImpl = fetch } = {}) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.fetchImpl = fetchImpl;
    this.productsCache = null;
    this.categoriesCache = null;
  }

  async getProducts() {
    if (this.productsCache && Date.now() - this.productsCache.loadedAt < CACHE_MS) return this.productsCache.value;
    const value = await this.get('/products');
    this.productsCache = { value, loadedAt: Date.now() };
    return value;
  }

  async getCategories() {
    if (this.categoriesCache && Date.now() - this.categoriesCache.loadedAt < CACHE_MS) return this.categoriesCache.value;
    const value = await this.get('/products/categories');
    this.categoriesCache = { value, loadedAt: Date.now() };
    return value;
  }

  async get(path) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    try {
      const response = await this.fetchImpl(`${this.baseUrl}${path}`, { signal: controller.signal });
      if (!response.ok) throw new Error(`Product source returned ${response.status}`);
      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('Product source timed out');
      throw new Error(`Could not load catalogue data: ${error.message}`);
    } finally {
      clearTimeout(timeout);
    }
  }
}