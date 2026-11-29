import type { CategoryProducts, Product } from './types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? `Request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export const catalogueApi = {
  categories: () => request<string[]>('/categories'),
  featured: () => request<Product[]>('/products/featured'),
  products: (search: string) => request<Product[]>(`/products?search=${encodeURIComponent(search)}`),
  category: (name: string) => request<CategoryProducts>(`/categories/${encodeURIComponent(name)}/products`),
  product: (id: string) => request<Product>(`/products/${encodeURIComponent(id)}`),
  enquire: (productId: number, contact: { name: string; email: string; message: string }) =>
    request<{ message: string }>('/enquiries', {
      method: 'POST',
      body: JSON.stringify({ productId, ...contact }),
    }),
};