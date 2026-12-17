import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';

interface SendPasswordResetEmailInput {
  to: string;
  fullName: string;
  resetUrl: string;
}

interface SendInviteEmailInput {
  to: string;
  fullName: string;
  inviteUrl: string;
}

interface SendContactNotificationEmailInput {
  to: string;
  contactId: string;
  fullName: string;
  phone: string;
  email?: string | null;
  subject: string;
  message: string;
  createdAt: Date;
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
    const safeFullName = escapeHtml(input.fullName);
    const safeResetUrl = escapeHtml(input.resetUrl);

    await this.sendEmail({
      to: input.to,
      subject: 'Đặt lại mật khẩu quản trị - Hưng Phú CMS',
      devLogLabel: `Password reset link for ${input.to}: ${input.resetUrl}`,
      html: [
        `<p>Xin chào ${safeFullName},</p>`,
        '<p>Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản quản trị Hưng Phú CMS.</p>',
        `<p><a href="${safeResetUrl}">Nhấn vào đây để đặt lại mật khẩu</a> (liên kết có hiệu lực trong 15 phút).</p>`,
        '<p>Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.</p>',
      ].join(''),
    });
  }

  async sendInviteEmail(input: SendInviteEmailInput): Promise<void> {
    const safeFullName = escapeHtml(input.fullName);
    const safeInviteUrl = escapeHtml(input.inviteUrl);

    await this.sendEmail({
      to: input.to,
      subject: 'Mời kích hoạt tài khoản quản trị - Hưng Phú CMS',
      devLogLabel: `Invite activation link for ${input.to}: ${input.inviteUrl}`,
      html: [
        `<p>Xin chào ${safeFullName},</p>`,
        '<p>Quản trị viên đã tạo tài khoản cho bạn trên hệ thống Hưng Phú CMS.</p>',
        `<p><a href="${safeInviteUrl}">Nhấn vào đây để đặt mật khẩu và kích hoạt tài khoản</a> (liên kết có hiệu lực trong 48 giờ).</p>`,
      ].join(''),
    });
  }

  async sendContactNotificationEmail(input: SendContactNotificationEmailInput): Promise<void> {
    const safeFullName = escapeHtml(input.fullName);
    const safePhone = escapeHtml(input.phone);
    const safeEmail = input.email ? escapeHtml(input.email) : 'Không cung cấp';
    const safeSubject = escapeHtml(input.subject);
    const safeMessage = escapeHtml(input.message).replace(/\r?\n/g, '<br />');
    const safeContactId = escapeHtml(input.contactId);
    const createdAtVn = new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      dateStyle: 'short',
      timeStyle: 'medium',
    }).format(input.createdAt);

    await this.sendEmail({
      to: input.to,
      subject: `[Liên hệ mới] ${input.subject}`,
      devLogLabel: `Contact #${input.contactId} from ${input.fullName} (${input.phone}) -> ${input.to}`,
      html: [
        '<h2>Yêu cầu liên hệ mới từ website Hưng Phú</h2>',
        `<p><strong>Mã hồ sơ:</strong> ${safeContactId}</p>`,
        `<p><strong>Thời gian gửi (VN):</strong> ${escapeHtml(createdAtVn)}</p>`,
        `<p><strong>Họ và tên:</strong> ${safeFullName}</p>`,
        `<p><strong>Số điện thoại:</strong> ${safePhone}</p>`,
        `<p><strong>Email:</strong> ${safeEmail}</p>`,
        `<p><strong>Chủ đề:</strong> ${safeSubject}</p>`,
        '<p><strong>Nội dung:</strong></p>',
        `<blockquote>${safeMessage}</blockquote>`,
      ].join(''),
    });
  }

  private async sendEmail(params: {
    to: string;
    subject: string;
    html: string;
    devLogLabel: string;
  }): Promise<void> {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const from = process.env.MAIL_FROM?.trim() || 'Hung Phu CMS <onboarding@resend.dev>';
    const isProd = process.env.NODE_ENV === 'production';

    if (!apiKey) {
      if (isProd) {
        throw new InternalServerErrorException('RESEND_API_KEY is not configured');
      }
      // Ở môi trường dev chưa có RESEND_API_KEY, in link ra console server để kiểm thử
      this.logger.warn(`[DEV MAIL] ${params.devLogLabel}`);
      return;
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error(`Resend API failed (${response.status}): ${errorText}`);
      throw new InternalServerErrorException('Failed to send email');
    }
  }
}
