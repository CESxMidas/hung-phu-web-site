export type BusinessPillarIconKey = 'utensils' | 'compass' | 'building' | 'briefcase';

export interface BusinessPillar {
  id: string;
  iconKey: BusinessPillarIconKey;
  isPrimaryGroup?: boolean;
  badgeVi?: string;
  badgeEn?: string;
  titleVi: string;
  titleEn: string;
  summaryVi: string;
  summaryEn: string;
  codes: string[];
}

export interface VsicBusinessLine {
  code: string;
  nameVi: string;
  nameEn: string;
  isPrimary?: boolean;
  noteVi?: string;
  noteEn?: string;
}

export const BUSINESS_PILLARS: readonly BusinessPillar[] = [
  {
    id: 'food-banquet-beverage',
    iconKey: 'utensils',
    isPrimaryGroup: true,
    badgeVi: 'Ngành chính · 5621',
    badgeEn: 'Primary Sector · 5621',
    titleVi: 'Ẩm thực, Hội nghị Tiệc cưới & Đồ uống',
    titleEn: 'Dining, Wedding Banquet & Beverages',
    summaryVi:
      'Vận hành không gian cà phê, ẩm thực nhanh, dịch vụ ăn uống và tổ chức hội nghị – tiệc cưới phục vụ cư dân và đối tác.',
    summaryEn:
      'Operating coffee spaces, quick-service dining, catering, and wedding banquet venues for residents and partners.',
    codes: ['5621', '5610', '5629', '4633', '1101'],
  },
  {
    id: 'tourism-hospitality-events',
    iconKey: 'compass',
    titleVi: 'Du lịch, Lữ hành, Lưu trú & Sự kiện',
    titleEn: 'Tourism, Accommodation & Events',
    summaryVi:
      'Phát triển dịch vụ đại lý, điều hành tour du lịch, xúc tiến thương mại và hoạt động giải trí – sự kiện cộng đồng.',
    summaryEn:
      'Developing travel agency services, tour operations, trade promotion, and community entertainment events.',
    codes: ['7911', '7912', '5510', '8230', '9000', '9329'],
  },
  {
    id: 'construction-design',
    iconKey: 'building',
    titleVi: 'Xây dựng, Hoàn thiện & Thiết kế',
    titleEn: 'Construction, Finishing & Design',
    summaryVi:
      'Triển khai xây dựng công trình dân dụng – thương mại, hoàn thiện nội ngoại thất và thiết kế chuyên dụng.',
    summaryEn:
      'Delivering residential and commercial construction, interior–exterior finishing, and specialized design.',
    codes: ['4101', '4102', '4311', '4312', '4330', '4390', '7410'],
  },
  {
    id: 'trade-equipment-advertising',
    iconKey: 'briefcase',
    titleVi: 'Thương mại Thiết bị & Quảng cáo',
    titleEn: 'Equipment Trade & Advertising',
    summaryVi:
      'Cung ứng vật liệu, cho thuê thiết bị phục vụ công trình – sự kiện và dịch vụ quảng cáo thương hiệu.',
    summaryEn:
      'Supplying materials, renting equipment for projects and events, and delivering brand advertising services.',
    codes: ['4663', '4662', '7730', '7310'],
  },
] as const;

export const OFFICIAL_VSIC_BUSINESS_LINES: readonly VsicBusinessLine[] = [
  {
    code: '5621',
    isPrimary: true,
    nameVi: 'Cung cấp dịch vụ ăn uống theo hợp đồng không thường xuyên với khách hàng',
    nameEn: 'Event catering and occasional contract food services',
    noteVi: 'Ngành chính',
    noteEn: 'Primary line',
  },
  {
    code: '5610',
    nameVi: 'Nhà hàng và các dịch vụ ăn uống phục vụ lưu động',
    nameEn: 'Restaurants and mobile food service activities',
  },
  {
    code: '5629',
    nameVi: 'Dịch vụ ăn uống khác',
    nameEn: 'Other food service activities',
  },
  {
    code: '4633',
    nameVi: 'Bán buôn đồ uống',
    nameEn: 'Wholesale of beverages',
  },
  {
    code: '1101',
    nameVi: 'Chưng, tinh cất và pha chế các loại rượu mạnh',
    nameEn: 'Distilling, rectifying and blending of spirits',
    noteVi: 'Không hoạt động tại trụ sở chính',
    noteEn: 'Not operating at head office',
  },
  {
    code: '7911',
    nameVi: 'Đại lý du lịch',
    nameEn: 'Travel agency activities',
  },
  {
    code: '7912',
    nameVi: 'Điều hành tua du lịch',
    nameEn: 'Tour operator activities',
  },
  {
    code: '5510',
    nameVi: 'Dịch vụ lưu trú ngắn ngày',
    nameEn: 'Short-term accommodation activities',
  },
  {
    code: '8230',
    nameVi: 'Tổ chức giới thiệu và xúc tiến thương mại',
    nameEn: 'Organization of conventions and trade shows',
  },
  {
    code: '9000',
    nameVi: 'Hoạt động sáng tác, nghệ thuật và giải trí',
    nameEn: 'Creative, arts and entertainment activities',
  },
  {
    code: '9329',
    nameVi: 'Hoạt động vui chơi giải trí khác chưa được phân vào đâu',
    nameEn: 'Other amusement and recreation activities n.e.c.',
  },
  {
    code: '4101',
    nameVi: 'Xây dựng nhà để ở',
    nameEn: 'Construction of residential buildings',
  },
  {
    code: '4102',
    nameVi: 'Xây dựng nhà không để ở',
    nameEn: 'Construction of non-residential buildings',
  },
  {
    code: '4311',
    nameVi: 'Phá dỡ',
    nameEn: 'Demolition',
  },
  {
    code: '4312',
    nameVi: 'Chuẩn bị mặt bằng',
    nameEn: 'Site preparation',
  },
  {
    code: '4330',
    nameVi: 'Hoàn thiện công trình xây dựng',
    nameEn: 'Building completion and finishing',
  },
  {
    code: '4390',
    nameVi: 'Hoạt động xây dựng chuyên dụng khác',
    nameEn: 'Other specialized construction activities',
  },
  {
    code: '7410',
    nameVi: 'Hoạt động thiết kế chuyên dụng',
    nameEn: 'Specialized design activities',
  },
  {
    code: '4663',
    nameVi: 'Bán buôn vật liệu, thiết bị lắp đặt khác trong xây dựng',
    nameEn: 'Wholesale of construction materials and hardware',
    noteVi: 'Không hoạt động tại trụ sở chính',
    noteEn: 'Not operating at head office',
  },
  {
    code: '4662',
    nameVi: 'Bán buôn kim loại và quặng kim loại',
    nameEn: 'Wholesale of metals and metal ores',
    noteVi: 'Trừ bán buôn vàng',
    noteEn: 'Excluding wholesale of gold',
  },
  {
    code: '7730',
    nameVi: 'Cho thuê máy móc, thiết bị và đồ dùng hữu hình khác không kèm người điều khiển',
    nameEn: 'Renting and leasing of other machinery, equipment and tangible goods',
  },
  {
    code: '7310',
    nameVi: 'Quảng cáo',
    nameEn: 'Advertising',
  },
] as const;
