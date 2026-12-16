import type { Brand } from '@hungphu/shared';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(
  /\/+$/,
  ''
);

export interface BrandsFetchResult {
  brands: Brand[];
  unavailable: boolean;
}

export async function fetchPublicBrands(): Promise<BrandsFetchResult> {
  try {
    const response = await fetch(`${API_BASE_URL}/brands`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return { brands: [], unavailable: true };
    }

    const data = (await response.json()) as Brand[];
    return { brands: Array.isArray(data) ? data : [], unavailable: false };
  } catch {
    return { brands: [], unavailable: true };
  }
}

export async function fetchPublicBrandBySlug(slug: string): Promise<Brand | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/brands/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as Brand;
  } catch {
    return null;
  }
}
