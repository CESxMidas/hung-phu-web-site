import { expect, type Page, test } from '@playwright/test';

const TURNSTILE_MOCK_JS = `
window.turnstile = {
  render: function (container, options) {
    setTimeout(function () {
      if (options && typeof options.callback === 'function') {
        options.callback('e2e-turnstile-token');
      }
      if (container) {
        container.setAttribute('data-turnstile-ready', 'true');
        container.textContent = 'Turnstile OK';
      }
    }, 10);
    return 'e2e-widget-1';
  },
  reset: function () {},
  remove: function () {}
};
`;

async function setupOfflineMocks(
  page: Page,
  options?: { onContactPost?: (payload: Record<string, unknown>) => void }
) {
  await page.route('https://challenges.cloudflare.com/turnstile/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: TURNSTILE_MOCK_JS,
    });
  });

  await page.route('**/events/content', async (route) => {
    await route.abort();
  });

  await page.route('**/contacts', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.continue();
      return;
    }

    const body = route.request().postDataJSON() as Record<string, unknown>;
    options?.onContactPost?.(body);

    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        message: 'Đã tiếp nhận yêu cầu liên hệ của bạn.',
      }),
    });
  });
}

test.describe('Public Web SEO, Cookie Banner & Contact Form', () => {
  test('CookieBanner persists acceptance across reloads', async ({ page }) => {
    await setupOfflineMocks(page);
    await page.goto('/vi');

    const banner = page.getByRole('complementary', {
      name: /Thông báo về cookie/i,
    });
    await expect(banner).toBeVisible();

    await banner.getByRole('button', { name: 'Đồng ý', exact: true }).click();
    await expect(banner).toBeHidden();

    const storedConsent = await page.evaluate(() =>
      window.localStorage.getItem('hp_cookie_consent')
    );
    expect(storedConsent).toBe('accepted');

    await page.reload();
    await expect(banner).toBeHidden();
  });

  test('switches contact page locale between /vi/lien-he and /en/contact', async ({ page }) => {
    await setupOfflineMocks(page);
    await page.goto('/vi/lien-he');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Liên hệ Hưng Phú');

    const languageGroup = page.getByRole('group', { name: /Ngôn ngữ|Language/i });
    await languageGroup.getByRole('button', { name: 'EN', exact: true }).click();

    await expect(page).toHaveURL(/\/en\/contact$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Send a Message' })).toBeVisible();
  });

  test('blocks contact form submission when data consent checkbox is unchecked', async ({ page }) => {
    let contactPostCount = 0;
    await setupOfflineMocks(page, {
      onContactPost: () => {
        contactPostCount += 1;
      },
    });

    await page.goto('/vi/lien-he');
    await expect(page.locator('[data-turnstile-ready="true"]')).toBeVisible();

    await page.locator('#contact-fullName').fill('Nguyễn Văn An');
    await page.locator('#contact-phone').fill('0901234567');
    await page.locator('#contact-email').fill('an.nguyen@example.com');
    await page.locator('#contact-subject').fill('Tư vấn tổ chức tiệc');
    await page.locator('#contact-message').fill('Xin tư vấn đặt tiệc 10 bàn cuối tuần này.');

    await page.getByRole('button', { name: 'Gửi liên hệ' }).click();

    await expect(
      page.getByText('Vui lòng tích chọn đồng ý thu thập dữ liệu trước khi gửi.')
    ).toBeVisible();
    expect(contactPostCount).toBe(0);
  });

  test('submits valid contact inquiry when consent is checked and Turnstile completes', async ({
    page,
  }) => {
    let capturedPayload: Record<string, unknown> | null = null;
    await setupOfflineMocks(page, {
      onContactPost: (payload) => {
        capturedPayload = payload;
      },
    });

    await page.goto('/vi/lien-he');
    await expect(page.locator('[data-turnstile-ready="true"]')).toBeVisible();

    await page.locator('#contact-fullName').fill('Nguyễn Văn An');
    await page.locator('#contact-phone').fill('0901234567');
    await page.locator('#contact-email').fill('an.nguyen@example.com');
    await page.locator('#contact-subject').fill('Tư vấn dịch vụ');
    await page.locator('#contact-message').fill('Cần thông tin liên hệ khu đô thị Hưng Phú.');

    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Gửi liên hệ' }).click();

    await expect(
      page.getByRole('status').filter({ hasText: 'Đã tiếp nhận yêu cầu liên hệ của bạn.' })
    ).toBeVisible();

    expect(capturedPayload).toMatchObject({
      fullName: 'Nguyễn Văn An',
      phone: '0901234567',
      email: 'an.nguyen@example.com',
      subject: 'Tư vấn dịch vụ',
      consentAccepted: true,
      turnstileToken: 'e2e-turnstile-token',
    });
  });

  test('serves valid dynamic /sitemap.xml and /robots.txt', async ({ request }) => {
    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    expect(sitemapRes.headers()['content-type']).toContain('xml');
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('/vi/lien-he');
    expect(sitemapXml).toContain('/en/contact');
    expect(sitemapXml).toContain('/vi/he-sinh-thai');
    expect(sitemapXml).toContain('/en/ecosystems');

    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain('Disallow: /maintenance');
    expect(robotsTxt).toContain('Disallow: /api/');
    expect(robotsTxt).toContain('/sitemap.xml');
  });
});
