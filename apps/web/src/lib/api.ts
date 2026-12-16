import type { Brand, PostWithRelations } from '@hungphu/shared';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(
  /\/+$/,
  ''
);

export interface BrandsFetchResult {
  brands: Brand[];
  unavailable: boolean;
}

export interface PostsFetchResult {
  posts: PostWithRelations[];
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

export async function fetchPublicPosts(options?: {
  brandSlug?: string;
  q?: string;
  limit?: number;
}): Promise<PostsFetchResult> {
  try {
    const params = new URLSearchParams();
    if (options?.brandSlug) {
      params.set('brandSlug', options.brandSlug);
    }
    if (options?.q) {
      params.set('q', options.q);
    }
    if (options?.limit) {
      params.set('limit', String(options.limit));
    }

    const qs = params.toString();
    const response = await fetch(`${API_BASE_URL}/posts${qs ? `?${qs}` : ''}`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return { posts: [], unavailable: true };
    }

    const data = (await response.json()) as PostWithRelations[];
    return { posts: Array.isArray(data) ? data : [], unavailable: false };
  } catch {
    return { posts: [], unavailable: true };
  }
}

export async function fetchPublicPostBySlug(slug: string): Promise<PostWithRelations | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/posts/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as PostWithRelations;
  } catch {
    return null;
  }
}
