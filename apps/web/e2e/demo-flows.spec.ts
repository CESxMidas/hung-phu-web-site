import { createServer, type Server } from 'node:http';
import { expect, type Page, test } from '@playwright/test';
import { DEFAULT_ABOUT_PAGE, DEFAULT_SITE_SETTINGS } from '@hungphu/shared';

const LOMORA_BRAND = {
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'lomora-coffee',
  nameVi: 'Cà phê Lomora',
  nameEn: 'Lomora Coffee',
  descriptionVi: 'Không gian cà phê dành cho cư dân và khách ghé thăm khu đô thị Hưng Phú.',
  descriptionEn: 'Coffee space for Hung Phu urban area residents and visitors.',
  phone: '0823 689 369',
  openingHoursVi: '08:00 – 22:00 hằng ngày',
  openingHoursEn: '08:00 – 22:00 daily',
  addressVi: 'Khu đô thị Hưng Phú, P. Phú Tân, Vĩnh Long',
  addressEn: 'Hung Phu Urban Area, Phu Tan Ward, Vinh Long',
  externalUrl: null,
  logoUrl: '/images/hung-phu-building.jpg',
  galleryUrls: ['/images/hung-phu-building.jpg', '/images/hung-phu-urban.webp'],
  isActive: true,
  scheduledAt: null,
  sortOrder: 1,
  createdAt: '2026-12-15T00:00:00.000Z',
  updatedAt: '2026-12-20T00:00:00.000Z',
};

const MOCK_BRANDS = [
  LOMORA_BRAND,
  {
    id: '00000000-0000-4000-8000-000000000002',
    slug: 'wedding-banquet',
    nameVi: 'Nhà hàng Tiệc cưới Eco Garden',
    nameEn: 'Eco Garden Wedding Banquet',
    descriptionVi: 'Đang cập nhật thông tin sảnh tiệc và thực đơn ưu đãi.',
    descriptionEn: 'Banquet hall information and packages are updating.',
    phone: null,
    openingHoursVi: null,
    openingHoursEn: null,
    addressVi: null,
    addressEn: null,
    externalUrl: null,
    logoUrl: '/images/hung-phu-building.jpg',
    galleryUrls: [],
    isActive: true,
    scheduledAt: null,
    sortOrder: 2,
    createdAt: '2026-12-15T00:00:00.000Z',
    updatedAt: '2026-12-20T00:00:00.000Z',
  },
];

const MOCK_POSTS = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    slug: 'khai-truong-lomora-coffee',
    titleVi: 'Không gian mới tại Cà phê Lomora Hưng Phú',
    titleEn: 'New Lounge at Lomora Coffee Hung Phu',
    excerptVi: 'Trải nghiệm thực đơn thức uống mới dành riêng cho cư dân khu đô thị.',
    excerptEn: 'Explore the new beverage menu crafted for urban residents.',
    contentVi: 'Nội dung giới thiệu không gian mới tại Cà phê Lomora.',
    contentEn: 'Introduction to the new space at Lomora Coffee.',
    thumbnailUrl: '/images/hung-phu-urban.webp',
    status: 'PUBLISHED',
    scheduledAt: null,
    publishedAt: '2026-12-18T08:00:00.000Z',
    brandId: LOMORA_BRAND.id,
    authorId: '00000000-0000-4000-8000-000000000901',
    createdAt: '2026-12-18T08:00:00.000Z',
    updatedAt: '2026-12-18T08:00:00.000Z',
    brand: {
      id: LOMORA_BRAND.id,
      slug: LOMORA_BRAND.slug,
      nameVi: LOMORA_BRAND.nameVi,
      nameEn: LOMORA_BRAND.nameEn,
    },
    author: {
      id: '00000000-0000-4000-8000-000000000901',
      fullName: 'Ban Biên Tập',
    },
  },
];

let mockApiServer: Server | null = null;

async function isApiListening(): Promise<boolean> {
  try {
    const res = await fetch('http://127.0.0.1:4000/health');
    return res.status < 500;
  } catch {
    return false;
  }
}

async function setupBrowserMocks(page: Page) {
  await page.route('**/events/content', async (route) => {
    await route.abort();
  });
  await page.route('https://challenges.cloudflare.com/turnstile/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: 'window.turnstile={render:function(){return"e2e";},reset:function(){},remove:function(){}};',
    });
  });
}

test.describe('Public Web Demo Flows', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeAll(async () => {
    if (await isApiListening()) {
      return;
    }

    mockApiServer = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1:4000');
      res.setHeader('Content-Type', 'application/json');

      if (url.pathname === '/health') {
        res.end(JSON.stringify({ status: 'ok' }));
        return;
      }
      if (url.pathname === '/banners') {
        res.end(JSON.stringify([]));
        return;
      }
      if (url.pathname === '/settings') {
        res.end(JSON.stringify(DEFAULT_SITE_SETTINGS));
        return;
      }
      if (url.pathname === '/about') {
        res.end(JSON.stringify(DEFAULT_ABOUT_PAGE));
        return;
      }
      if (url.pathname === '/brands') {
        res.end(JSON.stringify(MOCK_BRANDS));
        return;
      }
      if (url.pathname.startsWith('/brands/')) {
        const slug = decodeURIComponent(url.pathname.slice('/brands/'.length));
        const found = MOCK_BRANDS.find((b) => b.slug === slug);
        if (!found) {
          res.statusCode = 404;
          res.end(JSON.stringify({ message: 'Not Found' }));
          return;
        }
        res.end(JSON.stringify(found));
        return;
      }
      if (url.pathname === '/posts') {
        const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
        const brandSlug = url.searchParams.get('brandSlug') ?? '';
        const items = MOCK_POSTS.filter((p) => {
          const matchesBrand = !brandSlug || p.brand.slug === brandSlug;
          const matchesQ =
            !q ||
            [p.titleVi, p.titleEn, p.excerptVi, p.excerptEn].some((f) =>
              f.toLowerCase().includes(q)
            );
          return matchesBrand && matchesQ;
        });
        res.end(
          JSON.stringify({
            items,
            total: items.length,
            page: 1,
            pageSize: 9,
            totalPages: 1,
          })
        );
        return;
      }

      res.statusCode = 404;
      res.end(JSON.stringify({ message: 'Not Found' }));
    });

    await new Promise<void>((resolve) => {
      mockApiServer?.listen(4000, '127.0.0.1', () => resolve());
    });
  });

  test.afterAll(async () => {
    if (mockApiServer) {
      await new Promise<void>((resolve) => mockApiServer?.close(() => resolve()));
      mockApiServer = null;
    }
  });

  test('Home page has single h1, 5 header links with About 2nd, locale switch and tax code in footer', async ({
    page,
  }) => {
    await setupBrowserMocks(page);
    await page.goto('/vi');

    await expect(page.locator('h1')).toHaveCount(1);

    const desktopLinks = page.locator('header nav a');
    await expect(desktopLinks).toHaveCount(6);
    await expect(desktopLinks.nth(1)).toHaveText(/Giới thiệu/i);

    await expect(page.locator('footer')).toContainText('1301037083');

    const languageGroup = page.locator('header').getByRole('group', { name: /Ngôn ngữ|Language/i });
    await languageGroup.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator('header nav a').nth(1)).toHaveText(/About/i);
  });

  test('About page renders legal info, click-to-load map without horizontal overflow and switches to /en/about', async ({
    page,
  }) => {
    await setupBrowserMocks(page);
    await page.goto('/vi/gioi-thieu');

    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('main')).toContainText('1301037083');

    const mapContainer = page.getByTestId('google-map-container');
    await expect(mapContainer).toBeVisible();
    await mapContainer.getByRole('button', { name: 'Tải bản đồ tương tác' }).click();
    await expect(mapContainer.locator('iframe')).toBeVisible();

    const overflowCheck = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(overflowCheck).toBe(true);

    const languageGroup = page.locator('header').getByRole('group', { name: /Ngôn ngữ|Language/i });
    await languageGroup.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page).toHaveURL(/\/en\/about$/);
  });

  test('Ecosystem list navigates to detail with gallery and venue hours/phone', async ({ page }) => {
    await setupBrowserMocks(page);
    await page.goto('/vi/he-sinh-thai');

    const firstCardLink = page.locator('main article a').first();
    await expect(firstCardLink).toBeVisible();
    await firstCardLink.click();

    await expect(page).toHaveURL(/\/vi\/he-sinh-thai\/[^/]+$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main article img').first()).toBeVisible();

    const detailArticle = page.locator('main article').first();
    const hasPhoneLink = (await detailArticle.locator('a[href^="tel:"]').count()) > 0;
    const hasUpdatingText = await detailArticle.innerText();
    expect(hasPhoneLink || hasUpdatingText.includes('Đang cập nhật')).toBe(true);
  });

  test('News search updates ?q= with noindex meta and clear filter resets URL', async ({ page }) => {
    await setupBrowserMocks(page);
    await page.goto('/vi/tin-tuc');

    const searchInput = page.locator('main input[type="search"]');
    await searchInput.fill('Lomora');

    await expect(page).toHaveURL(/\/vi\/tin-tuc\?.*q=Lomora/, { timeout: 5000 });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/i);

    await page.getByRole('button', { name: 'Xóa bộ lọc' }).first().click();
    await expect(page).toHaveURL(/\/vi\/tin-tuc$/);
  });

  test('Mobile 360x800 has zero horizontal overflow across key routes and drawer opens/closes smoothly', async ({
    page,
  }) => {
    await setupBrowserMocks(page);
    await page.setViewportSize({ width: 360, height: 800 });

    const routes = ['/vi', '/vi/gioi-thieu', '/vi/he-sinh-thai', '/vi/tin-tuc', '/vi/lien-he'];
    for (const route of routes) {
      await page.goto(route);
      const fits = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      );
      expect(fits, `Horizontal overflow detected on ${route}`).toBe(true);
    }

    await page.goto('/vi');
    const drawer = page.locator('#mobile-primary-drawer');
    await expect(drawer).toHaveAttribute('aria-hidden', 'true');

    await page.getByRole('button', { name: /Mở menu|Open menu/i }).click();
    await expect(drawer).toHaveAttribute('aria-hidden', 'false');

    await page.keyboard.press('Escape');
    await expect(drawer).toHaveAttribute('aria-hidden', 'true');

    await page.getByRole('button', { name: /Mở menu|Open menu/i }).click();
    await expect(drawer).toHaveAttribute('aria-hidden', 'false');
    await page.getByRole('button', { name: /Đóng menu|Close navigation menu/i }).click();
    await expect(drawer).toHaveAttribute('aria-hidden', 'true');
  });
});
