import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';

interface SendPasswordResetEmailInput {
  to: string;
  fullName: string;
  resetUrl: string;
}

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  async sendPasswordResetEmail(input: SendPasswordResetEmailInput): Promise<void> {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.MAIL_FROM?.trim() || 'Hung Phu CMS <onboarding@resend.dev>';
    const isProd = process.env.NODE_ENV === 'production';

    if (!apiKey) {
      if (isProd) {
        throw new InternalServerErrorException('RESEND_API_KEY is not configured');
      }
      // Ở môi trường dev chưa có RESEND_API_KEY, in link ra console server để kiểm thử
      this.logger.warn(`[DEV MAIL] Password reset link for ${input.to}: ${input.resetUrl}`);
      return;
    }

    const safeFullName = escapeHtml(input.fullName);
    const safeResetUrl = escapeHtml(input.resetUrl);

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: 'Đặt lại mật khẩu quản trị - Hưng Phú CMS',
        html: [
          `<p>Xin chào ${safeFullName},</p>`,
          '<p>Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản quản trị Hưng Phú CMS.</p>',
          `<p><a href="${safeResetUrl}">Nhấn vào đây để đặt lại mật khẩu</a> (liên kết có hiệu lực trong 15 phút).</p>`,
          '<p>Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.</p>',
        ].join(''),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`Resend API failed (${response.status}): ${errorText}`);
      throw new InternalServerErrorException('Failed to send password reset email');
    }
  }
}
