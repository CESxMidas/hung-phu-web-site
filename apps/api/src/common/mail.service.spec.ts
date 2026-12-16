import { escapeHtml, MailService } from './mail.service';

describe('MailService & escapeHtml', () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('escapes &, <, >, ", and single quote characters', () => {
    expect(escapeHtml(`<script>alert("x" & 'y')</script>`)).toBe(
      '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;'
    );
  });

  it('sends escaped fullName to Resend REST API', async () => {
    process.env.RESEND_API_KEY = 're_test_key';
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => '{"id":"msg_1"}',
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const service = new MailService();
    await service.sendPasswordResetEmail({
      to: 'admin@hungphu.vn',
      fullName: '<b>Admin & "Team"</b>',
      resetUrl: 'http://localhost:3001/reset-password?token=abc',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as { html: string };
    expect(body.html).toContain('&lt;b&gt;Admin &amp; &quot;Team&quot;&lt;/b&gt;');
    expect(body.html).not.toContain('<b>Admin');
  });
});
