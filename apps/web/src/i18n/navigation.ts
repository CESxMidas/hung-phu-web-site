import type { Locale, NavItem } from '@hungphu/shared';

export interface NavigationDictionary {
  brandName: string;
  slogan: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchSubmitLabel: string;
  menuToggleLabel: string;
  navigationAriaLabel: string;
  navItems: readonly NavItem[];
}

export const NAVIGATION_I18N: Record<Locale, NavigationDictionary> = {
  vi: {
    brandName: 'HƯNG PHÚ',
    slogan: 'Cuộc sống thăng hoa',
    searchLabel: 'Tìm kiếm',
    searchPlaceholder: 'Tìm kiếm thông tin, thương hiệu, tin tức...',
    searchSubmitLabel: 'Tìm',
    menuToggleLabel: 'Đóng/mở menu điều hướng',
    navigationAriaLabel: 'Điều hướng chính',
    navItems: [
      { key: 'home', href: '/', label: 'Trang chủ' },
      { key: 'about', href: '/gioi-thieu', label: 'Giới thiệu' },
      { key: 'sectors', href: '/linh-vuc', label: 'Lĩnh vực' },
      { key: 'ecosystem', href: '/he-sinh-thai', label: 'Hệ sinh thái' },
      { key: 'news', href: '/tin-tuc', label: 'Tin tức' },
      { key: 'careers', href: '/tuyen-dung', label: 'Tuyển dụng' },
      { key: 'contact', href: '/lien-he', label: 'Liên hệ' },
    ],
  },
  en: {
    brandName: 'HUNG PHU',
    slogan: 'Elevate Your Living',
    searchLabel: 'Search',
    searchPlaceholder: 'Search brands, services, news...',
    searchSubmitLabel: 'Go',
    menuToggleLabel: 'Toggle navigation menu',
    navigationAriaLabel: 'Primary navigation',
    navItems: [
      { key: 'home', href: '/', label: 'Home' },
      { key: 'about', href: '/gioi-thieu', label: 'About' },
      { key: 'sectors', href: '/linh-vuc', label: 'Sectors' },
      { key: 'ecosystem', href: '/he-sinh-thai', label: 'Ecosystem' },
      { key: 'news', href: '/tin-tuc', label: 'News' },
      { key: 'careers', href: '/tuyen-dung', label: 'Careers' },
      { key: 'contact', href: '/lien-he', label: 'Contact' },
    ],
  },
};
