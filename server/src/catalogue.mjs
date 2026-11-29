export class ProductCatalogue {
  constructor(source, featuredLimit = 5) {
    this.source = source;
    this.featuredLimit = featuredLimit;
  }

  async categories() {
    return this.source.getCategories();
  }

  async product(id) {
    const products = await this.source.getProducts();
    return products.find((item) => String(item.id) === String(id)) ?? null;
  }

  async featured() {
    const products = await this.source.getProducts();
    return [...products]
      .sort((left, right) => (right.rating?.rate ?? 0) - (left.rating?.rate ?? 0))
      .slice(0, this.featuredLimit);
  }

  async search(term = '') {
    const query = term.trim().toLocaleLowerCase();
    const products = await this.source.getProducts();
    if (!query) return products;
    return products.filter((item) =>
      [item.title, item.description, item.category].some((value) => value.toLocaleLowerCase().includes(query)),
    );
  }

  async categoryProducts(category) {
    const products = await this.source.getProducts();
    const matches = products.filter((item) => item.category.toLocaleLowerCase() === category.toLocaleLowerCase());
    const sorted = [...matches].sort((left, right) => (right.rating?.rate ?? 0) - (left.rating?.rate ?? 0));
    return {
      featured: sorted.slice(0, this.featuredLimit),
      additional: sorted.slice(this.featuredLimit),
    };
  }
}