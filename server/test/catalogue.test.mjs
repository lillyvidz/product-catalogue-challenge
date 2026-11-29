import test from 'node:test';
import assert from 'node:assert/strict';
import { ProductCatalogue } from '../src/catalogue.mjs';

const products = [
  { id: 1, title: 'Amber bowl', description: 'Hand finished ceramic', category: 'home', rating: { rate: 4.2 } },
  { id: 2, title: 'Blue cup', description: 'Stoneware for coffee', category: 'home', rating: { rate: 4.9 } },
  { id: 3, title: 'Field jacket', description: 'Cotton outerwear', category: 'clothing', rating: { rate: 4.7 } },
  { id: 4, title: 'Green vase', description: 'Glass vessel', category: 'home', rating: { rate: 3.8 } },
  { id: 5, title: 'Linen shirt', description: 'Soft woven fabric', category: 'clothing', rating: { rate: 4.4 } },
  { id: 6, title: 'White plate', description: 'Ceramic serving plate', category: 'home', rating: { rate: 4.1 } },
];

function makeCatalogue(featuredLimit = 5) {
  return new ProductCatalogue({
    getProducts: async () => products,
    getCategories: async () => ['home', 'clothing'],
  }, featuredLimit);
}

test('featured returns the five highest-rated products in descending order', async () => {
  const result = await makeCatalogue().featured();
  assert.deepEqual(result.map((product) => product.id), [2, 3, 5, 1, 6]);
});

test('category results separate its top-rated products from the remaining products', async () => {
  const result = await makeCatalogue(2).categoryProducts('HOME');
  assert.deepEqual(result.featured.map((product) => product.id), [2, 1]);
  assert.deepEqual(result.additional.map((product) => product.id), [6, 4]);
});

test('search matches title, description, and category without case sensitivity', async () => {
  const catalogue = makeCatalogue();
  assert.deepEqual((await catalogue.search('CERAMIC')).map((product) => product.id), [1, 6]);
  assert.deepEqual((await catalogue.search('CLOTHING')).map((product) => product.id), [3, 5]);
});

test('search with an empty query returns the catalogue', async () => {
  assert.equal((await makeCatalogue().search('  ')).length, products.length);
});