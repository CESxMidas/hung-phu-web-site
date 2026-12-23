import {
  type AboutPage,
  type Banner,
  type BannerPlacement,
  type Brand,
  DEFAULT_ABOUT_PAGE,
  DEFAULT_SITE_SETTINGS,
  type JobPosting,
  type PaginatedPostsResponse,
  type PostWithRelations,
  type SiteSettings,
} from '@hungphu/shared';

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
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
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
  page?: number;
  pageSize?: number;
  limit?: number;
}): Promise<PostsFetchResult> {
  const fallbackPageSize = options?.pageSize ?? options?.limit ?? 9;
  try {
    const params = new URLSearchParams();
    if (options?.brandSlug) {
      params.set('brandSlug', options.brandSlug);
    }
    if (options?.q) {
      params.set('q', options.q);
    }
    if (options?.page && options.page > 0) {
      params.set('page', String(options.page));
    }
    if (options?.pageSize && options.pageSize > 0) {
      params.set('pageSize', String(options.pageSize));
    } else if (options?.limit && options.limit > 0) {
      params.set('limit', String(options.limit));
    }

    const qs = params.toString();
    const response = await fetch(`${API_BASE_URL}/posts${qs ? `?${qs}` : ''}`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return {
        posts: [],
        total: 0,
        page: 1,
        pageSize: fallbackPageSize,
        totalPages: 1,
        unavailable: true,
      };
    }

    const data = (await response.json()) as PaginatedPostsResponse<PostWithRelations>;
    return {
      posts: Array.isArray(data.items) ? data.items : [],
      total: typeof data.total === 'number' ? data.total : 0,
      page: typeof data.page === 'number' ? data.page : 1,
      pageSize: typeof data.pageSize === 'number' ? data.pageSize : fallbackPageSize,
      totalPages: typeof data.totalPages === 'number' ? data.totalPages : 1,
      unavailable: false,
    };
  } catch {
    return {
      posts: [],
      total: 0,
      page: 1,
      pageSize: fallbackPageSize,
      totalPages: 1,
      unavailable: true,
    };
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

export async function fetchPublicBanners(
  placement: BannerPlacement = 'HOME_HERO'
): Promise<Banner[]> {
  try {
    const response = await fetch(
      `${API_BASE_URL}/banners?placement=${encodeURIComponent(placement)}`,
      {
        cache: 'no-store',
      }
    );

    if (!response.ok) {
      return [];
    }

    const data = (await response.json()) as Banner[];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function fetchPublicSettings(): Promise<SiteSettings> {
  try {
    const response = await fetch(`${API_BASE_URL}/settings`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return DEFAULT_SITE_SETTINGS;
    }

    const data = (await response.json()) as Partial<SiteSettings>;
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...data,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export interface JobsFetchResult {
  jobs: JobPosting[];
  unavailable: boolean;
}

export async function fetchPublicJobs(): Promise<JobsFetchResult> {
  try {
    const response = await fetch(`${API_BASE_URL}/careers/jobs`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return { jobs: [], unavailable: true };
    }

    const data = (await response.json()) as JobPosting[];
    return { jobs: Array.isArray(data) ? data : [], unavailable: false };
  } catch {
    return { jobs: [], unavailable: true };
  }
}

export async function fetchPublicAbout(): Promise<AboutPage> {
  try {
    const response = await fetch(`${API_BASE_URL}/about`, {
      cache: 'no-store',
    });

    if (!response.ok) {
      return DEFAULT_ABOUT_PAGE;
    }

    const data = (await response.json()) as Partial<AboutPage>;
    return {
      ...DEFAULT_ABOUT_PAGE,
      ...data,
      stats: Array.isArray(data.stats) && data.stats.length > 0 ? data.stats : DEFAULT_ABOUT_PAGE.stats,
      coreValues:
        Array.isArray(data.coreValues) && data.coreValues.length > 0
          ? data.coreValues
          : DEFAULT_ABOUT_PAGE.coreValues,
      futurePlans: Array.isArray(data.futurePlans)
        ? data.futurePlans
        : DEFAULT_ABOUT_PAGE.futurePlans,
    };
  } catch {
    return DEFAULT_ABOUT_PAGE;
  }
}
