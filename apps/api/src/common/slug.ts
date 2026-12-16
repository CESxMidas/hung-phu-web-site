import { slugifyVietnamese } from '@hungphu/shared';

export { slugifyVietnamese };

const MAX_SLUG_RETRIES = 5;

function isPrismaUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const code = (error as { code?: unknown }).code;
  return code === 'P2002';
}

/**
 * Sinh slug duy nhất từ chuỗi gốc (kiểm tra cả bản ghi đã xóa mềm thông qua `existsFn`)
 * và tự thử lại khi gặp xung đột unique P2002 (tối đa 5 lần).
 */
export async function generateUniqueSlug<T>(
  baseInput: string,
  existsFn: (candidateSlug: string) => Promise<boolean>,
  createFn: (uniqueSlug: string) => Promise<T>
): Promise<T> {
  const base = slugifyVietnamese(baseInput) || 'muc-moi';
  let suffix = 1;

  for (let attempt = 0; attempt < MAX_SLUG_RETRIES; attempt += 1) {
    let candidate = suffix === 1 ? base : `${base}-${suffix}`;
    while (await existsFn(candidate)) {
      suffix += 1;
      candidate = `${base}-${suffix}`;
    }

    try {
      return await createFn(candidate);
    } catch (error) {
      if (!isPrismaUniqueViolation(error) || attempt === MAX_SLUG_RETRIES - 1) {
        throw error;
      }
      suffix += 1;
    }
  }

  throw new Error('Failed to generate unique slug');
}
