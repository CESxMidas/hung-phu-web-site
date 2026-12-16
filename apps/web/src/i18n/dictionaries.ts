import { type Locale, type NavItem, SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import {
  getContactAnchorPath,
  getEcosystemAnchorPath,
  getHomePath,
  getPrivacyPath,
} from './routes';

export interface WebDictionary {
  meta: {
    siteName: string;
    homeTitle: string;
    homeDescription: string;
    brandTitleSuffix: string;
  };
  header: {
    brandName: string;
    slogan: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchSubmitLabel: string;
    menuToggleLabel: string;
    navigationAriaLabel: string;
    navItems: NavItem[];
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    imageAlt: string;
  };
  ecosystem: {
    title: string;
    subtitle: string;
    cardCta: string;
    emptyNotice: string;
    apiUnavailableNotice: string;
  };
  building: {
    title: string;
    description: string;
    highlights: string[];
    cta: string;
    imageAlt: string;
  };
  brandDetail: {
    backToEcosystem: string;
    visitExternalSite: string;
    otherBrandsTitle: string;
    otherBrandsSubtitle: string;
    cardCta: string;
    statusUpdating: string;
  };
  footer: {
    companyName: string;
    slogan: string;
    navigationTitle: string;
    contactTitle: string;
    hotlineLabel: string;
    zaloLabel: string;
    emailLabel: string;
    addressLabel: string;
    addressValue: string;
    navItems: NavItem[];
    copyrightText: string;
  };
  errors: {
    notFoundTitle: string;
    notFoundDescription: string;
    serverErrorTitle: string;
    serverErrorDescription: string;
    backHome: string;
    tryAgain: string;
  };
}

export function getDictionary(locale: Locale): WebDictionary {
  if (locale === 'en') {
    return {
      meta: {
        siteName: SITE_PLACEHOLDER_CONFIG.companyNameEn,
        homeTitle: 'Hung Phu Ecosystem | Elevated Urban Living',
        homeDescription:
          'Discover the Hung Phu urban ecosystem: Lomora Coffee, EcoMax Supermarket, Five Star Chicken, and Eco Garden Wedding Banquet.',
        brandTitleSuffix: 'Hung Phu Ecosystem',
      },
      header: {
        brandName: 'HUNG PHU',
        slogan: 'Elevated Living',
        searchLabel: 'Search',
        searchPlaceholder: 'Search brands, services...',
        searchSubmitLabel: 'Search',
        menuToggleLabel: 'Toggle menu',
        navigationAriaLabel: 'Primary navigation',
        navItems: [
          { key: 'home', href: getHomePath('en'), label: 'Home' },
          { key: 'ecosystem', href: getEcosystemAnchorPath('en'), label: 'Ecosystem' },
          { key: 'contact', href: getContactAnchorPath('en'), label: 'Contact' },
        ],
      },
      hero: {
        badge: 'Hung Phu Urban Area',
        title: 'Hung Phu Service & Commercial Ecosystem',
        subtitle:
          'Connecting daily essentials, dining, coffee, and community events right at the heart of Hung Phu Urban Area.',
        primaryCta: 'Explore Ecosystem',
        secondaryCta: 'Contact Us',
        imageAlt: 'Aerial view of Hung Phu Urban Area',
      },
      ecosystem: {
        title: 'Hung Phu Ecosystem',
        subtitle:
          'Four core destinations serving residents and visitors of Hung Phu Urban Area every day.',
        cardCta: 'View details',
        emptyNotice: 'Brand information is being updated.',
        apiUnavailableNotice:
          'Brand data is temporarily unavailable. Please try reloading shortly.',
      },
      building: {
        title: 'Hung Phu Commercial Complex',
        description:
          'A unified destination designed for modern urban residents — bringing together specialty coffee, daily groceries, quick-service dining, and banquet hospitality under one trusted roof.',
        highlights: [
          'Lomora Coffee — relaxing café & meeting space',
          'EcoMax Hung Phu Supermarket — daily fresh groceries & essentials',
          'Five Star Chicken — familiar quick-service dining',
          'Eco Garden Wedding Banquet — events & celebration venue',
        ],
        cta: 'Contact for partnership & inquiries',
        imageAlt: 'Hung Phu Commercial Building facade',
      },
      brandDetail: {
        backToEcosystem: 'Back to Ecosystem',
        visitExternalSite: 'Visit official website',
        otherBrandsTitle: 'Other Brands in the Ecosystem',
        otherBrandsSubtitle: 'Explore more services available at Hung Phu Urban Area.',
        cardCta: 'View details',
        statusUpdating: 'Information is being updated.',
      },
      footer: {
        companyName: SITE_PLACEHOLDER_CONFIG.companyNameEn,
        slogan: 'Elevated Living',
        navigationTitle: 'Navigation',
        contactTitle: 'Contact Information',
        hotlineLabel: 'Hotline',
        zaloLabel: 'Zalo',
        emailLabel: 'Email',
        addressLabel: 'Address',
        addressValue: 'Hung Phu Urban Area (Address updating)',
        navItems: [
          { key: 'home', href: getHomePath('en'), label: 'Home' },
          { key: 'ecosystem', href: getEcosystemAnchorPath('en'), label: 'Ecosystem' },
          { key: 'privacy', href: getPrivacyPath('en'), label: 'Privacy Policy' },
        ],
        copyrightText: `© ${new Date().getFullYear()} ${SITE_PLACEHOLDER_CONFIG.companyNameEn}. All rights reserved.`,
      },
      errors: {
        notFoundTitle: 'Page not found',
        notFoundDescription:
          'The page or brand you are looking for does not exist or is no longer available.',
        serverErrorTitle: 'Something went wrong',
        serverErrorDescription:
          'We encountered a temporary issue loading this page. Please try again in a moment.',
        backHome: 'Back to Home',
        tryAgain: 'Try again',
      },
    };
  }

  return {
    meta: {
      siteName: SITE_PLACEHOLDER_CONFIG.companyNameVi,
      homeTitle: 'Hệ sinh thái Hưng Phú | Cuộc sống thăng hoa',
      homeDescription:
        'Khám phá hệ sinh thái Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú: Cà phê Lomora, Siêu thị EcoMax, Gà rán Five Star và Tiệc cưới Eco Garden.',
      brandTitleSuffix: 'Hệ sinh thái Hưng Phú',
    },
    header: {
      brandName: 'HƯNG PHÚ',
      slogan: SITE_PLACEHOLDER_CONFIG.sloganVi,
      searchLabel: 'Tìm kiếm',
      searchPlaceholder: 'Tìm thương hiệu, dịch vụ...',
      searchSubmitLabel: 'Tìm',
      menuToggleLabel: 'Mở menu điều hướng',
      navigationAriaLabel: 'Điều hướng chính',
      navItems: [
        { key: 'home', href: getHomePath('vi'), label: 'Trang chủ' },
        { key: 'ecosystem', href: getEcosystemAnchorPath('vi'), label: 'Hệ sinh thái' },
        { key: 'contact', href: getContactAnchorPath('vi'), label: 'Liên hệ' },
      ],
    },
    hero: {
      badge: 'Khu đô thị Hưng Phú',
      title: 'Hệ sinh thái Dịch vụ & Thương mại Hưng Phú',
      subtitle:
        'Kiến tạo chuẩn sống tiện nghi cho cư dân Khu đô thị Hưng Phú với không gian cà phê, siêu thị, ẩm thực và tiệc cưới đồng bộ.',
      primaryCta: 'Khám phá hệ sinh thái',
      secondaryCta: 'Liên hệ tư vấn',
      imageAlt: 'Toàn cảnh Khu đô thị Hưng Phú',
    },
    ecosystem: {
      title: 'Hệ sinh thái Hưng Phú',
      subtitle:
        'Bốn thương hiệu trọng điểm phục vụ nhu cầu hằng ngày của cư dân và khách ghé thăm Khu đô thị Hưng Phú.',
      cardCta: 'Xem chi tiết',
      emptyNotice: 'Danh sách thương hiệu đang được cập nhật.',
      apiUnavailableNotice:
        'Không thể tải dữ liệu thương hiệu lúc này. Vui lòng tải lại trang sau ít phút.',
    },
    building: {
      title: 'Tòa nhà Thương mại Hưng Phú',
      description:
        'Tổ hợp dịch vụ đồng bộ ngay trung tâm Khu đô thị Hưng Phú — kết nối trọn vẹn nhu cầu gặp gỡ, mua sắm thiết yếu, ẩm thực nhanh và tổ chức sự kiện cho cả gia đình.',
      highlights: [
        'Cà phê Lomora — không gian cà phê và gặp gỡ thư giãn',
        'Siêu thị EcoMax Hưng Phú — thực phẩm tươi và nhu yếu phẩm hằng ngày',
        'Gà rán Five Star — ẩm thực nhanh quen thuộc cho mọi lứa tuổi',
        'Tiệc cưới Eco Garden — không gian tiệc cưới và sự kiện trang trọng',
      ],
      cta: 'Liên hệ hợp tác & hỗ trợ cư dân',
      imageAlt: 'Tòa nhà Thương mại Hưng Phú',
    },
    brandDetail: {
      backToEcosystem: 'Quay lại Hệ sinh thái',
      visitExternalSite: 'Truy cập website chính thức',
      otherBrandsTitle: 'Các thương hiệu khác trong hệ sinh thái',
      otherBrandsSubtitle: 'Khám phá thêm những tiện ích và dịch vụ tại Khu đô thị Hưng Phú.',
      cardCta: 'Xem chi tiết',
      statusUpdating: 'Thông tin đang được cập nhật.',
    },
    footer: {
      companyName: SITE_PLACEHOLDER_CONFIG.companyNameVi,
      slogan: SITE_PLACEHOLDER_CONFIG.sloganVi,
      navigationTitle: 'Điều hướng',
      contactTitle: 'Thông tin liên hệ',
      hotlineLabel: 'Hotline',
      zaloLabel: 'Zalo',
      emailLabel: 'Email',
      addressLabel: 'Địa chỉ',
      addressValue: 'Khu đô thị Hưng Phú (Đang cập nhật địa chỉ chính thức)',
      navItems: [
        { key: 'home', href: getHomePath('vi'), label: 'Trang chủ' },
        { key: 'ecosystem', href: getEcosystemAnchorPath('vi'), label: 'Hệ sinh thái' },
        { key: 'privacy', href: getPrivacyPath('vi'), label: 'Chính sách bảo mật' },
      ],
      copyrightText: `© ${new Date().getFullYear()} ${SITE_PLACEHOLDER_CONFIG.companyNameVi}.`,
    },
    errors: {
      notFoundTitle: 'Không tìm thấy trang',
      notFoundDescription:
        'Trang hoặc thương hiệu bạn đang tìm không tồn tại hoặc tạm thời chưa hiển thị.',
      serverErrorTitle: 'Đã xảy ra sự cố tạm thời',
      serverErrorDescription:
        'Hệ thống đang gặp trục trặc khi tải nội dung. Vui lòng thử lại sau ít phút.',
      backHome: 'Về trang chủ',
      tryAgain: 'Thử lại',
    },
  };
}
