// Helper chuẩn hóa thời gian theo múi giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7)
// Dùng chung cho cả Hệ sinh thái và Bài viết để tránh lệch 7 tiếng giữa máy local và server UTC.

const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

function toValidDate(value: Date | string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Chuyển ISO UTC (hoặc Date) sang chuỗi `YYYY-MM-DDTHH:mm` theo giờ Việt Nam (UTC+7)
 * để gán trực tiếp vào `<input type="datetime-local" />`.
 */
export function toVnDatetimeLocal(value: Date | string | null | undefined): string {
  const date = toValidDate(value);
  if (!date) {
    return '';
  }
  const vnTime = new Date(date.getTime() + VN_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${vnTime.getUTCFullYear()}-${pad(vnTime.getUTCMonth() + 1)}-${pad(vnTime.getUTCDate())}T${pad(vnTime.getUTCHours())}:${pad(vnTime.getUTCMinutes())}`;
}

/**
 * Chuyển chuỗi `YYYY-MM-DDTHH:mm` người dùng chọn theo giờ Việt Nam (UTC+7)
 * sang chuẩn ISO UTC string gửi lên API.
 */
export function fromVnDatetimeLocalToIso(localValue: string): string | null {
  const trimmed = localValue.trim();
  if (!trimmed) {
    return null;
  }
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2}))?$/.exec(trimmed);
  if (!match) {
    return null;
  }
  const seconds = match[2] ?? '00';
  const parsed = new Date(`${match[1]}:${seconds}+07:00`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed.toISOString();
}

/**
 * Hiển thị ngày giờ đầy đủ theo giờ Việt Nam (dd/MM/yyyy HH:mm).
 */
export function formatVnDateTime(value: Date | string | null | undefined): string {
  const date = toValidDate(value);
  if (!date) {
    return '—';
  }
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/**
 * Hiển thị gọn ngày giờ Việt Nam (dd/MM HH:mm) cho badge trạng thái.
 */
export function formatVnShortDateTime(value: Date | string | null | undefined): string {
  const date = toValidDate(value);
  if (!date) {
    return '';
  }
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}/${get('month')} ${get('hour')}:${get('minute')}`;
}

export function isFutureDate(value: Date | string | null | undefined): boolean {
  const date = toValidDate(value);
  if (!date) {
    return false;
  }
  return date.getTime() > Date.now();
}
