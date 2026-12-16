// Kiểm tra trạng thái mô tả tạm thời để gắn pill badge "Đang cập nhật" / "Updating" đồng nhất
export function isEcosystemUpdating(slug: string, description: string): boolean {
  const normalized = description.trim().toLowerCase();
  return (
    normalized === 'đang cập nhật' ||
    normalized === 'updating' ||
    (slug === 'wedding-banquet' && description.trim().length < 55)
  );
}
