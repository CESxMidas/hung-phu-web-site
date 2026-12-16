import { type Locale, type NavItem, SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import {
  getContactAnchorPath,
  getEcosystemListPath,
  getHomePath,
  getNewsListPath,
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
    metaTitle: string;
    metaDescription: string;
    title: string;
    subtitle: string;
    viewAll: string;
    searchPlaceholder: string;
    searchButton: string;
    cardCta: string;
    emptyNotice: string;
    apiUnavailableNotice: string;
    filteringBy: string;
    clearFilter: string;
    noSearchResults: string;
    updatingBadge: string;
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
    relatedPostsTitlePrefix: string;
    relatedPostsSubtitle: string;
    readMorePost: string;
    otherBrandsTitle: string;
    otherBrandsSubtitle: string;
    cardCta: string;
    statusUpdating: string;
  };
  footer: {
    companyName: string;
    slogan: string;
    description: string;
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
  privacy: {
    metaTitle: string;
    metaDescription: string;
    title: string;
    subtitle: string;
    backHome: string;
    sections: { heading: string; body: string }[];
  };
  news: {
    metaTitle: string;
    metaDescription: string;
    title: string;
    subtitle: string;
    homeSectionTitle: string;
    homeSectionSubtitle: string;
    viewAll: string;
    readMore: string;
    backToNews: string;
    emptyNotice: string;
    emptySearchNotice: string;
    unavailableNotice: string;
    generalCategory: string;
    searchPlaceholder: string;
    allBrandsLabel: string;
    clearFilters: string;
    resultsSummaryUnit: string;
    prevPage: string;
    nextPage: string;
    pageLabel: string;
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
        searchPlaceholder: 'Search ecosystems, services...',
        searchSubmitLabel: 'Search',
        menuToggleLabel: 'Toggle menu',
        navigationAriaLabel: 'Primary navigation',
        navItems: [
          { key: 'home', href: getHomePath('en'), label: 'Home' },
          { key: 'ecosystem', href: getEcosystemListPath('en'), label: 'Ecosystem' },
          { key: 'news', href: getNewsListPath('en'), label: 'News' },
          { key: 'contact', href: getContactAnchorPath('en'), label: 'Contact' },
        ],
      },
      hero: {
        badge: 'Hung Phu Urban Area',
        title: 'Hung Phu Commercial & Service Ecosystem',
        subtitle:
          'Coffee, supermarket, dining, and community event venues serving residents across Hung Phu Urban Area.',
        primaryCta: 'Explore Ecosystem',
        secondaryCta: 'Contact Us',
        imageAlt: 'Aerial view of Hung Phu Urban Area',
      },
      ecosystem: {
        metaTitle: 'Hung Phu Ecosystem | Service Directory',
        metaDescription:
          'All commercial and service units currently operating at Hung Phu Urban Area.',
        title: 'Hung Phu Ecosystem',
        subtitle:
          'Key services operating daily for residents and visitors at Hung Phu Urban Area.',
        viewAll: 'View all',
        searchPlaceholder: 'Search by name or description...',
        searchButton: 'Search',
        cardCta: 'View details',
        emptyNotice: 'Ecosystem information is being updated.',
        apiUnavailableNotice:
          'Ecosystem data is temporarily unavailable. Please try reloading shortly.',
        filteringBy: 'Filtering by',
        clearFilter: 'Clear filter',
        noSearchResults: 'No ecosystem units matched your search keyword.',
        updatingBadge: 'Updating',
      },
      building: {
        title: 'Hung Phu Commercial Building',
        description:
          'A shared service complex in Hung Phu Urban Area with coffee, fresh groceries, quick-service dining, and event space.',
        highlights: [
          'Lomora Coffee — coffee & neighborhood meetup spot',
          'EcoMax Hung Phu Supermarket — daily fresh groceries & essentials',
          'Five Star Chicken — quick-service meals for families',
          'Eco Garden Wedding Banquet — events & celebration venue',
        ],
        cta: 'Contact us',
        imageAlt: 'Hung Phu Commercial Building facade',
      },
      brandDetail: {
        backToEcosystem: 'Back to Ecosystem',
        visitExternalSite: 'Visit website',
        relatedPostsTitlePrefix: 'Related news —',
        relatedPostsSubtitle: 'Recent updates and stories from this location.',
        readMorePost: 'Read article',
        otherBrandsTitle: 'Other Destinations at Hung Phu',
        otherBrandsSubtitle: 'Other services operating in Hung Phu Urban Area.',
        cardCta: 'View details',
        statusUpdating: 'Information is being updated.',
      },
      footer: {
        companyName: SITE_PLACEHOLDER_CONFIG.companyNameEn,
        slogan: 'Elevated Living',
        description:
          'Integrated coffee, supermarket, dining, and banquet hospitality ecosystem serving Hung Phu Urban Area residents every day.',
        navigationTitle: 'Navigation',
        contactTitle: 'Contact Information',
        hotlineLabel: 'Hotline',
        zaloLabel: 'Zalo',
        emailLabel: 'Email',
        addressLabel: 'Address',
        addressValue: 'Hung Phu Urban Area (Address updating)',
        navItems: [
          { key: 'home', href: getHomePath('en'), label: 'Home' },
          { key: 'ecosystem', href: getEcosystemListPath('en'), label: 'Ecosystem' },
          { key: 'news', href: getNewsListPath('en'), label: 'News' },
          { key: 'privacy', href: getPrivacyPath('en'), label: 'Privacy Policy' },
        ],
        copyrightText: `© ${new Date().getFullYear()} ${SITE_PLACEHOLDER_CONFIG.companyNameEn}. All rights reserved.`,
      },
      errors: {
        notFoundTitle: 'Page not found',
        notFoundDescription:
          'The page or ecosystem destination you are looking for does not exist or is no longer available.',
        serverErrorTitle: 'Something went wrong',
        serverErrorDescription:
          'We encountered a temporary issue loading this page. Please try again in a moment.',
        backHome: 'Back to Home',
        tryAgain: 'Try again',
      },
      privacy: {
        metaTitle: 'Privacy Policy | Hung Phu Ecosystem',
        metaDescription:
          'How Hung Phu Investment - Service - Tourism Co., Ltd collects, stores, and protects contact information.',
        title: 'Privacy Policy',
        subtitle:
          'Commitment to protecting personal contact information submitted on the Hung Phu Ecosystem website.',
        backHome: 'Back to Home',
        sections: [
          {
            heading: '1. Information We Collect',
            body: 'When you submit an inquiry or contact request, we only collect the information you explicitly provide (full name, phone number, email address, subject, and message) with your affirmative consent.',
          },
          {
            heading: '2. Purpose & 24-Month Retention',
            body: 'Contact data is used solely to respond to resident inquiries, partnership requests, and service support. We retain submitted contact records for up to 24 months and never sell or share them with unrelated third parties.',
          },
          {
            heading: '3. Right to Request Deletion Within 72 Hours',
            body: 'You may request access, correction, or permanent deletion of your submitted contact data at any time via our official hotline or email. Verified deletion requests are completed within 72 hours.',
          },
        ],
      },
      news: {
        metaTitle: 'News & Events | Hung Phu Ecosystem',
        metaDescription:
          'Latest news, community events, and updates from the Hung Phu Urban Area ecosystem.',
        title: 'News & Events',
        subtitle: 'Updates, announcements, and community highlights across Hung Phu Urban Area.',
        homeSectionTitle: 'Latest News & Events',
        homeSectionSubtitle: 'Highlights and announcements from the Hung Phu Ecosystem.',
        viewAll: 'View all news',
        readMore: 'Read article',
        backToNews: 'Back to News',
        emptyNotice: 'News articles are being updated.',
        emptySearchNotice: 'No articles matched your current search or filter.',
        unavailableNotice: 'Unable to load news at the moment. Please try again shortly.',
        generalCategory: 'Hung Phu Ecosystem',
        searchPlaceholder: 'Search articles by title or summary...',
        allBrandsLabel: 'All Ecosystems',
        clearFilters: 'Clear filters',
        resultsSummaryUnit: 'articles',
        prevPage: 'Previous',
        nextPage: 'Next',
        pageLabel: 'Page',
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
      searchPlaceholder: 'Tìm hệ sinh thái, dịch vụ...',
      searchSubmitLabel: 'Tìm',
      menuToggleLabel: 'Mở menu điều hướng',
      navigationAriaLabel: 'Điều hướng chính',
      navItems: [
        { key: 'home', href: getHomePath('vi'), label: 'Trang chủ' },
        { key: 'ecosystem', href: getEcosystemListPath('vi'), label: 'Hệ sinh thái' },
        { key: 'news', href: getNewsListPath('vi'), label: 'Tin tức' },
        { key: 'contact', href: getContactAnchorPath('vi'), label: 'Liên hệ' },
      ],
    },
    hero: {
      badge: 'Khu đô thị Hưng Phú',
      title: 'Hệ sinh thái Dịch vụ & Thương mại Hưng Phú',
      subtitle:
        'Không gian cà phê, siêu thị, ẩm thực và tiệc cưới phục vụ đời sống hằng ngày tại Khu đô thị Hưng Phú.',
      primaryCta: 'Khám phá hệ sinh thái',
      secondaryCta: 'Liên hệ tư vấn',
      imageAlt: 'Toàn cảnh Khu đô thị Hưng Phú',
    },
    ecosystem: {
      metaTitle: 'Hệ sinh thái Hưng Phú | Danh sách đơn vị',
      metaDescription:
        'Các đơn vị thương mại, ẩm thực, bán lẻ và dịch vụ đang hoạt động tại Khu đô thị Hưng Phú.',
      title: 'Hệ sinh thái Hưng Phú',
      subtitle:
        'Các đơn vị dịch vụ đang hoạt động phục vụ cư dân và khách ghé thăm Khu đô thị Hưng Phú.',
      viewAll: 'Xem tất cả',
      searchPlaceholder: 'Tìm theo tên hoặc mô tả...',
      searchButton: 'Tìm kiếm',
      cardCta: 'Xem chi tiết',
      emptyNotice: 'Danh sách Hệ sinh thái đang được cập nhật.',
      apiUnavailableNotice:
        'Không thể tải dữ liệu Hệ sinh thái lúc này. Vui lòng tải lại trang sau ít phút.',
      filteringBy: 'Đang lọc theo',
      clearFilter: 'Xóa bộ lọc',
      noSearchResults: 'Không tìm thấy đơn vị nào trong Hệ sinh thái phù hợp với từ khóa bạn nhập.',
      updatingBadge: 'Đang cập nhật',
    },
    building: {
      title: 'Tòa nhà Thương mại Hưng Phú',
      description:
        'Khu dịch vụ tập trung tại trung tâm Khu đô thị Hưng Phú, gồm quán cà phê, siêu thị thực phẩm, cửa hàng thức ăn nhanh và sảnh tổ chức tiệc.',
      highlights: [
        'Cà phê Lomora — không gian cà phê và gặp gỡ thư giãn',
        'Siêu thị EcoMax Hưng Phú — thực phẩm tươi và nhu yếu phẩm hằng ngày',
        'Gà rán Five Star — ẩm thực nhanh quen thuộc cho gia đình',
        'Tiệc cưới Hưng Phú — không gian tổ chức tiệc cưới và sự kiện',
      ],
      cta: 'Liên hệ tư vấn & hợp tác',
      imageAlt: 'Tòa nhà Thương mại Hưng Phú',
    },
    brandDetail: {
      backToEcosystem: 'Quay lại Hệ sinh thái',
      visitExternalSite: 'Truy cập website',
      relatedPostsTitlePrefix: 'Tin tức liên quan —',
      relatedPostsSubtitle: 'Bài viết và thông tin mới nhất của đơn vị này.',
      readMorePost: 'Đọc chi tiết',
      otherBrandsTitle: 'Các đơn vị khác tại Hưng Phú',
      otherBrandsSubtitle: 'Xem thêm các dịch vụ khác đang hoạt động trong khu đô thị.',
      cardCta: 'Xem chi tiết',
      statusUpdating: 'Thông tin đang được cập nhật.',
    },
    footer: {
      companyName: SITE_PLACEHOLDER_CONFIG.companyNameVi,
      slogan: SITE_PLACEHOLDER_CONFIG.sloganVi,
      description:
        'Hệ sinh thái cà phê, siêu thị, ẩm thực và tiệc cưới đồng bộ phục vụ cộng đồng cư dân Khu đô thị Hưng Phú mỗi ngày.',
      navigationTitle: 'Điều hướng',
      contactTitle: 'Thông tin liên hệ',
      hotlineLabel: 'Hotline',
      zaloLabel: 'Zalo',
      emailLabel: 'Email',
      addressLabel: 'Địa chỉ',
      addressValue: 'Khu đô thị Hưng Phú (Đang cập nhật địa chỉ chính thức)',
      navItems: [
        { key: 'home', href: getHomePath('vi'), label: 'Trang chủ' },
        { key: 'ecosystem', href: getEcosystemListPath('vi'), label: 'Hệ sinh thái' },
        { key: 'news', href: getNewsListPath('vi'), label: 'Tin tức' },
        { key: 'privacy', href: getPrivacyPath('vi'), label: 'Chính sách bảo mật' },
      ],
      copyrightText: `© ${new Date().getFullYear()} ${SITE_PLACEHOLDER_CONFIG.companyNameVi}.`,
    },
    errors: {
      notFoundTitle: 'Không tìm thấy trang',
      notFoundDescription:
        'Trang hoặc mục Hệ sinh thái bạn đang tìm không tồn tại hoặc tạm thời chưa hiển thị.',
      serverErrorTitle: 'Đã xảy ra sự cố tạm thời',
      serverErrorDescription:
        'Hệ thống đang gặp trục trặc khi tải nội dung. Vui lòng thử lại sau ít phút.',
      backHome: 'Về trang chủ',
      tryAgain: 'Thử lại',
    },
    privacy: {
      metaTitle: 'Chính sách bảo mật | Hệ sinh thái Hưng Phú',
      metaDescription:
        'Quy định thu thập, lưu trữ 24 tháng và quyền yêu cầu xóa dữ liệu liên hệ trong 72 giờ của Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú.',
      title: 'Chính sách bảo mật',
      subtitle:
        'Cam kết bảo vệ thông tin cá nhân của cư dân và khách hàng khi gửi yêu cầu liên hệ trên website Hệ sinh thái Hưng Phú.',
      backHome: 'Về trang chủ',
      sections: [
        {
          heading: '1. Phạm vi thu thập thông tin',
          body: 'Khi bạn gửi yêu cầu liên hệ hoặc hợp tác, chúng tôi chỉ thu thập các thông tin do bạn chủ động cung cấp (họ tên, số điện thoại, email, chủ đề và nội dung) sau khi bạn tích chọn đồng ý thu thập dữ liệu.',
        },
        {
          heading: '2. Mục đích sử dụng & Thời hạn lưu trữ 24 tháng',
          body: 'Thông tin chỉ được sử dụng để phản hồi thắc mắc, hỗ trợ cư dân và trao đổi hợp tác dịch vụ. Dữ liệu liên hệ được lưu trữ tối đa 24 tháng và không chia sẻ hay mua bán cho bên thứ ba không liên quan.',
        },
        {
          heading: '3. Quyền yêu cầu xóa dữ liệu trong 72 giờ',
          body: 'Bạn có quyền yêu cầu kiểm tra, chỉnh sửa hoặc xóa vĩnh viễn thông tin liên hệ của mình bất kỳ lúc nào qua Hotline hoặc email chính thức. Yêu cầu xóa dữ liệu hợp lệ sẽ được xử lý hoàn tất trong vòng 72 giờ.',
        },
      ],
    },
    news: {
      metaTitle: 'Tin tức & Sự kiện | Hệ sinh thái Hưng Phú',
      metaDescription:
        'Cập nhật tin tức, sự kiện cộng đồng và thông báo mới nhất từ Hệ sinh thái Khu đô thị Hưng Phú.',
      title: 'Tin tức & Sự kiện',
      subtitle: 'Cập nhật hoạt động, thông báo và sự kiện nổi bật tại Khu đô thị Hưng Phú.',
      homeSectionTitle: 'Tin tức & Sự kiện nổi bật',
      homeSectionSubtitle: 'Thông tin mới nhất từ Hệ sinh thái dịch vụ Hưng Phú.',
      viewAll: 'Xem tất cả tin tức',
      readMore: 'Đọc chi tiết',
      backToNews: 'Quay lại danh sách Tin tức',
      emptyNotice: 'Chưa có bài viết nào được xuất bản.',
      emptySearchNotice: 'Không tìm thấy bài viết nào khớp với từ khóa hoặc bộ lọc hiện tại.',
      unavailableNotice: 'Không thể tải danh sách tin tức lúc này. Vui lòng thử lại sau.',
      generalCategory: 'Hệ sinh thái Hưng Phú',
      searchPlaceholder: 'Tìm bài viết theo tiêu đề, mô tả...',
      allBrandsLabel: 'Tất cả Hệ sinh thái',
      clearFilters: 'Xóa bộ lọc',
      resultsSummaryUnit: 'bài viết',
      prevPage: 'Trang trước',
      nextPage: 'Trang sau',
      pageLabel: 'Trang',
    },
  };
}
