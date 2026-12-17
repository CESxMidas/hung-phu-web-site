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

  it('escapes all user fields in sendContactNotificationEmail', async () => {
    process.env.RESEND_API_KEY = 're_test_key';
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => '{"id":"msg_contact"}',
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const service = new MailService();
    await service.sendContactNotificationEmail({
      to: 'notify@hungphu.vn',
      contactId: 'c-1',
      fullName: '<script>Nguyen</script>',
      phone: '0901&234567',
      email: '"user"@hungphu.vn',
      subject: "Tư vấn 'dịch vụ' & <báo giá>",
      message: '<img src=x onerror=alert(1)>\nDòng 2',
      createdAt: new Date('2026-12-17T01:00:00Z'),
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as { html: string; to: string[] };
    expect(body.to).toEqual(['notify@hungphu.vn']);
    expect(body.html).toContain('&lt;script&gt;Nguyen&lt;/script&gt;');
    expect(body.html).toContain('0901&amp;234567');
    expect(body.html).toContain('&quot;user&quot;@hungphu.vn');
    expect(body.html).toContain('Tư vấn &#39;dịch vụ&#39; &amp; &lt;báo giá&gt;');
    expect(body.html).toContain('&lt;img src=x onerror=alert(1)&gt;<br />Dòng 2');
  });
});
