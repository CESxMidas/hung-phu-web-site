import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';

const require = createRequire(import.meta.url);
const { PrismaClient } = require('../dist/generated/prisma/client.js') as typeof import('../src/generated/prisma/client');
const { DEFAULT_ABOUT_PAGE, DEFAULT_SITE_SETTINGS } = require('@hungphu/shared') as typeof import('@hungphu/shared');

const envPath = resolve(import.meta.dirname, '../.env');
if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is required for demo seeding');
}

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

const DEMO_BRANDS = [
  {
    slug: 'lomora-coffee',
    nameVi: 'Cà phê Lomora',
    nameEn: 'Lomora Coffee',
    descriptionVi:
      'Cà phê Lomora nằm ngay trong Khu đô thị Hưng Phú, phục vụ xuyên suốt từ 08:00 đến 22:00 hằng ngày cho cư dân và khách ghé thăm khu vực đường Nguyễn Thị Định.\n\nKhông gian quán được bố trí thoáng mát, tách bạch khu vực yên tĩnh để làm việc, gặp gỡ đối tác buổi sáng và khu vực bàn nhóm rộng rãi cho gia đình, bạn bè vào buổi tối hoặc dịp cuối tuần.\n\nTại trang chi tiết này, quý khách có thể bấm gọi trực tiếp số điện thoại quầy phục vụ hoặc theo dõi các thông báo đồ uống theo mùa do đội ngũ vận hành cập nhật thường xuyên.',
    descriptionEn:
      'Located inside Hung Phu Urban Area along Nguyen Thi Dinh Street, Lomora Coffee opens daily from 08:00 to 22:00 for neighborhood residents and visitors.\n\nThe layout balances quiet corners for morning work or business catch-ups with comfortable tables for families and friends in the evenings and on weekends.\n\nFrom this page, visitors can tap directly to call the venue desk or browse seasonal announcements published by the operations team.',
    phone: '0823 689 369',
    openingHoursVi: '08:00 – 22:00 hằng ngày',
    openingHoursEn: '08:00 – 22:00 daily',
    addressVi: 'Khu đô thị Hưng Phú, đường Nguyễn Thị Định, P. Phú Tân, Vĩnh Long',
    addressEn: 'Hung Phu Urban Area, Nguyen Thi Dinh St., Phu Tan Ward, Vinh Long',
    sortOrder: 1,
    isActive: true,
  },
  {
    slug: 'ecomax-hung-phu',
    nameVi: 'Siêu thị EcoMax Hưng Phú',
    nameEn: 'EcoMax Hung Phu Supermarket',
    descriptionVi:
      'Siêu thị EcoMax Hưng Phú đặt tại tầng trệt Hưng Phú Mall, phục vụ nhu cầu đi chợ và mua sắm hằng ngày cho các hộ gia đình trong khu đô thị và khu vực lân cận.\n\nKhu vực trưng bày sắp xếp gọn gàng theo từng nhóm hàng thiết yếu gồm rau củ quả tươi, thực phẩm chế biến, gia vị nấu ăn, sữa, đồ uống và vật dụng sinh hoạt gia đình.\n\nMở cửa liên tục từ 08:00 đến 22:00 mỗi ngày, EcoMax giúp cư dân tiết kiệm thời gian di chuyển mà vẫn chủ động được bữa cơm gia đình đầy đủ.',
    descriptionEn:
      'Situated on the ground floor of Hung Phu Mall, EcoMax Hung Phu Supermarket serves daily grocery shopping for households inside the urban area and nearby streets.\n\nAisles are organized clearly across fresh produce, kitchen staples, seasonings, dairy, beverages, and everyday household supplies.\n\nOpen continuously from 08:00 to 22:00 seven days a week, EcoMax lets residents pick up daily essentials just steps from home.',
    phone: '0332 242 484',
    openingHoursVi: '08:00 – 22:00 hằng ngày',
    openingHoursEn: '08:00 – 22:00 daily',
    addressVi: 'Tầng trệt Hưng Phú Mall, Khu đô thị Hưng Phú, đường Nguyễn Thị Định, P. Phú Tân, Vĩnh Long',
    addressEn: 'Ground Floor, Hung Phu Mall, Hung Phu Urban Area, Nguyen Thi Dinh St., Phu Tan Ward, Vinh Long',
    sortOrder: 2,
    isActive: true,
  },
  {
    slug: 'five-star-chicken',
    nameVi: 'Gà rán Five Star',
    nameEn: 'Five Star Chicken',
    descriptionVi:
      'Gà rán Five Star tại tầng trệt Hưng Phú Mall là điểm dừng chân quen thuộc của các gia đình, học sinh và nhóm bạn trẻ trong Khu đô thị Hưng Phú.\n\nQuầy bếp chế biến theo từng mẻ nóng giòn trong khung giờ 08:00 – 22:00 mỗi ngày, thuận tiện cho cả bữa ăn nhanh tại chỗ lẫn mua mang về nhà.\n\nQuý khách có thể liên hệ trực tiếp qua hai số điện thoại hỗ trợ tại quầy để hỏi món sẵn có trước khi ghé nhận.',
    descriptionEn:
      'Located on the ground floor of Hung Phu Mall, Five Star Chicken is a familiar quick-service stop for families, students, and neighbors across Hung Phu Urban Area.\n\nKitchen staff prepare fresh batches throughout operating hours from 08:00 to 22:00 daily, making it easy for both dine-in visits and quick takeaway orders.\n\nGuests can call either branch contact number listed on this page to check availability before dropping by.',
    phone: '0275 3818 080 / 0332 242 484',
    openingHoursVi: '08:00 – 22:00 hằng ngày',
    openingHoursEn: '08:00 – 22:00 daily',
    addressVi: 'Tầng trệt Hưng Phú Mall, Khu đô thị Hưng Phú, đường Nguyễn Thị Định, P. Phú Tân, Vĩnh Long',
    addressEn: 'Ground Floor, Hung Phu Mall, Hung Phu Urban Area, Nguyen Thi Dinh St., Phu Tan Ward, Vinh Long',
    sortOrder: 3,
    isActive: true,
  },
  {
    slug: 'wedding-banquet',
    nameVi: 'Nhà hàng Tiệc cưới Eco Garden',
    nameEn: 'Eco Garden Wedding Banquet',
    descriptionVi:
      'Nhà hàng Tiệc cưới Eco Garden là không gian tổ chức tiệc cưới, liên hoan gia đình và sự kiện tiếp khách nằm trong quy hoạch Khu đô thị Hưng Phú.\n\nThông tin chi tiết về thực đơn, các gói trang trí sảnh tiệc và số điện thoại đặt lịch tư vấn riêng hiện đang được cập nhật.',
    descriptionEn:
      'Eco Garden Wedding Banquet is planned as a celebration and event venue inside Hung Phu Urban Area for weddings, family gatherings, and corporate receptions.\n\nDetailed banquet packages, hall specifications, and direct booking phone lines are currently being updated.',
    phone: null,
    openingHoursVi: null,
    openingHoursEn: null,
    addressVi: null,
    addressEn: null,
    sortOrder: 4,
    isActive: true,
  },
] as const;

const DEMO_BANNER_IDS = {
  PRIMARY: '10000000-0000-4000-8000-000000000001',
  POSTER: '10000000-0000-4000-8000-000000000002',
} as const;

function isCloudinaryUrl(url: string | null | undefined): url is string {
  return Boolean(url && url.startsWith('https://res.cloudinary.com/'));
}

async function main(): Promise<void> {
  // 1. Nạp 4 đơn vị Hệ sinh thái (không ghi đè logoUrl / galleryUrls đã có)
  const brandBySlug = new Map<string, { id: string; logoUrl: string | null; galleryUrls: string[] }>();

  for (const brand of DEMO_BRANDS) {
    const existing = await prisma.brand.findUnique({
      where: { slug: brand.slug },
      select: { id: true, logoUrl: true, galleryUrls: true },
    });

    const saved = existing
      ? await prisma.brand.update({
          where: { slug: brand.slug },
          data: {
            nameVi: brand.nameVi,
            nameEn: brand.nameEn,
            descriptionVi: brand.descriptionVi,
            descriptionEn: brand.descriptionEn,
            phone: brand.phone,
            openingHoursVi: brand.openingHoursVi,
            openingHoursEn: brand.openingHoursEn,
            addressVi: brand.addressVi,
            addressEn: brand.addressEn,
            sortOrder: brand.sortOrder,
            isActive: brand.isActive,
            status: 'PUBLISHED',
            publishedAt: new Date(),
            deletedAt: null,
          },
          select: { id: true, logoUrl: true, galleryUrls: true },
        })
      : await prisma.brand.create({
          data: {
            ...brand,
            status: 'PUBLISHED',
            publishedAt: new Date(),
            logoUrl: null,
            galleryUrls: [],
          },
          select: { id: true, logoUrl: true, galleryUrls: true },
        });

    brandBySlug.set(brand.slug, saved);
  }

  const lomora = brandBySlug.get('lomora-coffee');
  const ecomax = brandBySlug.get('ecomax-hung-phu');
  const fiveStar = brandBySlug.get('five-star-chicken');

  const cloudinaryPool = [
    lomora?.logoUrl,
    ...(ecomax?.galleryUrls ?? []),
    fiveStar?.logoUrl,
  ].filter(isCloudinaryUrl);

  // 2. Nạp 2 Banner HOME_HERO nếu có sẵn URL Cloudinary hợp lệ trong DB (không ghi đè ảnh đã chỉnh)
  let bannerCount = 0;
  if (cloudinaryPool.length > 0) {
    const banner1Image = cloudinaryPool[0]!;
    const banner2Image = cloudinaryPool[1] ?? cloudinaryPool[0]!;

    const existingB1 = await prisma.banner.findUnique({
      where: { id: DEMO_BANNER_IDS.PRIMARY },
      select: { id: true },
    });

    if (existingB1) {
      await prisma.banner.update({
        where: { id: DEMO_BANNER_IDS.PRIMARY },
        data: {
          placement: 'HOME_HERO',
          displayMode: 'IMAGE_WITH_OVERLAY',
          badgeVi: 'Hệ sinh thái Hưng Phú',
          badgeEn: 'Hung Phu Ecosystem',
          titleVi: 'Tiện ích thiết yếu ngay tại Khu đô thị Hưng Phú',
          titleEn: 'Everyday Services Inside Hung Phu Urban Area',
          subtitleVi:
            'Cà phê Lomora, Siêu thị EcoMax và Gà rán Five Star phục vụ hằng ngày từ 08:00 – 22:00 dọc trục đường Nguyễn Thị Định.',
          subtitleEn:
            'Lomora Coffee, EcoMax Supermarket, and Five Star Chicken open daily from 08:00 – 22:00 along Nguyen Thi Dinh Street.',
          ctaLabelVi: 'Khám phá Hệ sinh thái',
          ctaLabelEn: 'Explore Ecosystem',
          ctaHref: '/vi/he-sinh-thai',
          secondaryCtaLabelVi: 'Liên hệ với chúng tôi',
          secondaryCtaLabelEn: 'Contact Us',
          secondaryCtaHref: '/vi/lien-he',
          textAlign: 'LEFT',
          isActive: true,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          sortOrder: 1,
          deletedAt: null,
        },
      });
    } else {
      await prisma.banner.create({
        data: {
          id: DEMO_BANNER_IDS.PRIMARY,
          placement: 'HOME_HERO',
          displayMode: 'IMAGE_WITH_OVERLAY',
          imageUrlVi: banner1Image,
          badgeVi: 'Hệ sinh thái Hưng Phú',
          badgeEn: 'Hung Phu Ecosystem',
          titleVi: 'Tiện ích thiết yếu ngay tại Khu đô thị Hưng Phú',
          titleEn: 'Everyday Services Inside Hung Phu Urban Area',
          subtitleVi:
            'Cà phê Lomora, Siêu thị EcoMax và Gà rán Five Star phục vụ hằng ngày từ 08:00 – 22:00 dọc trục đường Nguyễn Thị Định.',
          subtitleEn:
            'Lomora Coffee, EcoMax Supermarket, and Five Star Chicken open daily from 08:00 – 22:00 along Nguyen Thi Dinh Street.',
          ctaLabelVi: 'Khám phá Hệ sinh thái',
          ctaLabelEn: 'Explore Ecosystem',
          ctaHref: '/vi/he-sinh-thai',
          secondaryCtaLabelVi: 'Liên hệ với chúng tôi',
          secondaryCtaLabelEn: 'Contact Us',
          secondaryCtaHref: '/vi/lien-he',
          textAlign: 'LEFT',
          isActive: true,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          sortOrder: 1,
        },
      });
    }

    const existingB2 = await prisma.banner.findUnique({
      where: { id: DEMO_BANNER_IDS.POSTER },
      select: { id: true },
    });

    if (existingB2) {
      await prisma.banner.update({
        where: { id: DEMO_BANNER_IDS.POSTER },
        data: {
          placement: 'HOME_HERO',
          displayMode: 'IMAGE_ONLY',
          titleVi: 'Không gian Tòa nhà Thương mại Hưng Phú',
          titleEn: 'Hung Phu Commercial Building',
          ctaHref: '/vi/gioi-thieu',
          isActive: true,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          sortOrder: 2,
          deletedAt: null,
        },
      });
    } else {
      await prisma.banner.create({
        data: {
          id: DEMO_BANNER_IDS.POSTER,
          placement: 'HOME_HERO',
          displayMode: 'IMAGE_ONLY',
          imageUrlVi: banner2Image,
          titleVi: 'Không gian Tòa nhà Thương mại Hưng Phú',
          titleEn: 'Hung Phu Commercial Building',
          ctaHref: '/vi/gioi-thieu',
          isActive: true,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          sortOrder: 2,
        },
      });
    }

    bannerCount = 2;
  } else {
    console.warn(
      '[seed-demo] Không tìm thấy URL ảnh Cloudinary nào trong DB để tạo 2 Banner mẫu. Vui lòng tải poster lên trực tiếp tại /banners trong CMS.'
    );
  }

  // 3. Nạp 4 bài Tin tức song ngữ (3 PUBLISHED + 1 PENDING_REVIEW để demo nút Duyệt xuất bản)
  const adminUser = await prisma.user.findFirst({
    where: { role: 'ADMIN', isActive: true },
    orderBy: { createdAt: 'asc' },
    select: { id: true },
  });

  const now = new Date();
  const demoPosts = [
    {
      slug: 'khong-gian-ca-phe-lomora-khu-do-thi-hung-phu',
      titleVi: 'Cà phê Lomora – Điểm hẹn buổi sáng và cuối tuần tại Khu đô thị Hưng Phú',
      titleEn: 'Lomora Coffee – A Neighborhood Gathering Spot in Hung Phu Urban Area',
      excerptVi:
        'Phục vụ từ 08:00 đến 22:00 mỗi ngày ngay trục đường Nguyễn Thị Định, Cà phê Lomora đáp ứng nhu cầu làm việc yên tĩnh buổi sáng và gặp gỡ bạn bè cuối tuần.',
      excerptEn:
        'Open daily from 08:00 to 22:00 along Nguyen Thi Dinh Street, Lomora Coffee welcomes residents for quiet morning work and relaxed weekend gatherings.',
      contentVi:
        'Nằm trực tiếp trong lòng Khu đô thị Hưng Phú (phường Phú Tân, Vĩnh Long), Cà phê Lomora được sắp xếp theo hai khu vực rõ ràng để phù hợp với nhịp sinh hoạt hằng ngày của cư dân.\n\nBuổi sáng từ 08:00, khu vực bàn làm việc có ánh sáng tự nhiên và ổ cắm thuận tiện cho khách trao đổi công việc hoặc đọc sách. Từ chiều đến 22:00, không gian mở trở thành điểm dừng chân quen thuộc cho các gia đình, nhóm bạn sau giờ tan tầm.\n\nQuý khách cần hỏi trước tình trạng bàn cho nhóm đông người có thể gọi trực tiếp số 0823 689 369 được gắn ngay trên trang Cà phê Lomora của website.',
      contentEn:
        'Located directly within Hung Phu Urban Area (Phu Tan Ward, Vinh Long), Lomora Coffee is arranged into distinct seating zones tailored to everyday neighborhood routines.\n\nStarting at 08:00 each morning, natural-light tables and accessible power outlets support quiet remote work and business catch-ups. From late afternoon until 22:00, the open seating area welcomes families and friends after the workday.\n\nGuests planning a larger table gathering can call 0823 689 369 directly from the Lomora Coffee detail page on this website.',
      thumbnailUrl: isCloudinaryUrl(lomora?.logoUrl) ? lomora.logoUrl : null,
      brandId: lomora?.id ?? null,
      status: 'PUBLISHED' as const,
      publishedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
    },
    {
      slug: 'mua-sam-thuc-pham-tuoi-moi-ngay-tai-sieu-thi-ecomax',
      titleVi: 'Đi chợ tiện lợi mỗi ngày tại Siêu thị EcoMax Hưng Phú',
      titleEn: 'Convenient Daily Grocery Shopping at EcoMax Hung Phu Supermarket',
      excerptVi:
        'Tọa lạc tại tầng trệt Hưng Phú Mall, Siêu thị EcoMax cung cấp thực phẩm tươi sống, gia vị và nhu yếu phẩm gia đình xuyên suốt từ 08:00 – 22:00.',
      excerptEn:
        'Located on the ground floor of Hung Phu Mall, EcoMax Supermarket supplies fresh groceries, pantry staples, and household goods daily from 08:00 – 22:00.',
      contentVi:
        'Với các gia đình sinh sống tại Khu đô thị Hưng Phú, việc chuẩn bị bữa ăn hằng ngày trở nên gọn nhẹ hơn khi Siêu thị EcoMax Hưng Phú hoạt động ngay tại tầng trệt Hưng Phú Mall.\n\nCác quầy hàng được chia theo từng nhóm quen thuộc gồm rau củ quả, thực phẩm chế biến, đồ khô, gia vị và sản phẩm chăm sóc gia đình, giúp người nội trợ dễ tìm món cần mua chỉ trong vài phút.\n\nSiêu thị mở cửa đều đặn từ 08:00 đến 22:00 cả tuần; khách hàng cần kiểm tra mặt hàng có sẵn tại quầy có thể liên hệ số 0332 242 484.',
      contentEn:
        'For families living in Hung Phu Urban Area, preparing everyday meals is far simpler with EcoMax Hung Phu Supermarket operating right on the ground floor of Hung Phu Mall.\n\nShelves are clearly arranged across fresh vegetables, prepared foods, pantry staples, seasonings, and home care supplies so shoppers can pick up what they need in minutes.\n\nThe supermarket stays open from 08:00 to 22:00 seven days a week; shoppers checking item availability can contact 0332 242 484 directly.',
      thumbnailUrl: isCloudinaryUrl(ecomax?.galleryUrls?.[0]) ? ecomax.galleryUrls[0] : null,
      brandId: ecomax?.id ?? null,
      status: 'PUBLISHED' as const,
      publishedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
    },
    {
      slug: 'ga-ran-five-star-diem-hen-am-thuc-gia-dinh-hung-phu',
      titleVi: 'Gà rán Five Star – Lựa chọn bữa ăn nhanh gọn cho gia đình tại Hưng Phú Mall',
      titleEn: 'Five Star Chicken – Quick Family Meals at Hung Phu Mall',
      excerptVi:
        'Quầy Gà rán Five Star tầng trệt Hưng Phú Mall phục vụ nóng giòn từ 08:00 – 22:00 mỗi ngày, hỗ trợ đặt nhận nhanh qua hai đầu số tại quầy.',
      excerptEn:
        'Five Star Chicken on the ground floor of Hung Phu Mall serves freshly fried meals daily from 08:00 – 22:00 with quick counter pickup.',
      contentVi:
        'Bên cạnh khu siêu thị và không gian cà phê, Gà rán Five Star tại tầng trệt Hưng Phú Mall mang đến lựa chọn bữa ăn nhanh gọn cho các gia đình có trẻ nhỏ và học sinh trong khu vực.\n\nCác mẻ gà được chiên nóng liên tục trong khung giờ mở cửa 08:00 – 22:00 hằng ngày, thuận tiện dùng bữa trực tiếp tại tầng trệt hoặc mua mang về sau giờ tan học.\n\nKhách hàng có thể gọi trước vào một trong hai số điện thoại 0275 3818 080 hoặc 0332 242 484 hiển thị trên trang chi tiết để được chuẩn bị sẵn phần ăn.',
      contentEn:
        'Alongside the supermarket and coffee lounge, Five Star Chicken on the ground floor of Hung Phu Mall provides a convenient meal option for families with children and nearby students.\n\nFresh batches are prepared throughout the 08:00 – 22:00 daily schedule for quick dine-in seating or convenient takeaway after school and work.\n\nCustomers can call 0275 3818 080 or 0332 242 484 listed on the branch page ahead of time for faster counter pickup.',
      thumbnailUrl: isCloudinaryUrl(fiveStar?.logoUrl) ? fiveStar.logoUrl : null,
      brandId: fiveStar?.id ?? null,
      status: 'PUBLISHED' as const,
      publishedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
    },
    {
      slug: 'dinh-huong-phat-trien-du-lich-lu-hanh-hung-phu',
      titleVi: 'Định hướng mở rộng mảng Du lịch – Lữ hành và kết nối Khách sạn đối tác tại Hưng Phú',
      titleEn: 'Expanding Travel Services and Partner Hotel Connections at Hung Phu',
      excerptVi:
        'Song song với 4 đơn vị dịch vụ đang vận hành tại khu đô thị, Công ty Hưng Phú chuẩn bị triển khai mảng Du lịch – Lữ hành nhằm phục vụ khách lưu trú từ hệ thống khách sạn đối tác.',
      excerptEn:
        'Alongside four operating neighborhood venues, Hung Phu is preparing Travel & Tourism services to better connect guests staying at partner hotels.',
      contentVi:
        'Trên nền tảng tổ hợp dịch vụ ăn uống, siêu thị và tổ chức sự kiện đang phục vụ cư dân Khu đô thị Hưng Phú, công ty đang từng bước chuẩn bị lộ trình mở rộng sang lĩnh vực Du lịch – Lữ hành.\n\nHiện nay, hệ thống Khách sạn đối tác đã đi vào hoạt động ổn định với website đặt phòng riêng. Website Hưng Phú sẽ đóng vai trò cầu nối thông tin giữa khách lưu trú của khách sạn đối tác với các dịch vụ cà phê, ẩm thực và mua sắm ngay tại khu đô thị.\n\nBài viết này được chuẩn bị sẵn ở trạng thái Chờ duyệt trong CMS để phục vụ quy trình kiểm duyệt trước khi công bố chính thức.',
      contentEn:
        'Building on its existing dining, supermarket, and event venues inside Hung Phu Urban Area, the company is preparing a structured expansion into Travel & Tourism services.\n\nOur partner hotel system is already operating with its own dedicated booking website. Hung Phu’s website bridges partner hotel guests directly to neighborhood dining, coffee, and grocery conveniences inside the urban area.\n\nThis article is staged in Pending Review status inside the CMS to demonstrate editorial approval prior to public release.',
      thumbnailUrl: isCloudinaryUrl(ecomax?.galleryUrls?.[1]) ? ecomax.galleryUrls[1] : null,
      brandId: null,
      status: 'PENDING_REVIEW' as const,
      publishedAt: null,
    },
  ];

  for (const postData of demoPosts) {
    const existingPost = await prisma.post.findUnique({
      where: { slug: postData.slug },
      select: { id: true, thumbnailUrl: true },
    });

    let postId: string;
    if (existingPost) {
      await prisma.post.update({
        where: { slug: postData.slug },
        data: {
          titleVi: postData.titleVi,
          titleEn: postData.titleEn,
          excerptVi: postData.excerptVi,
          excerptEn: postData.excerptEn,
          contentVi: postData.contentVi,
          contentEn: postData.contentEn,
          brandId: postData.brandId,
          // Giữ thumbnailUrl hiện có nếu người dùng đã tự cập nhật
          thumbnailUrl: existingPost.thumbnailUrl ?? postData.thumbnailUrl,
          deletedAt: null,
        },
      });
      postId = existingPost.id;
    } else {
      const created = await prisma.post.create({
        data: {
          slug: postData.slug,
          titleVi: postData.titleVi,
          titleEn: postData.titleEn,
          excerptVi: postData.excerptVi,
          excerptEn: postData.excerptEn,
          contentVi: postData.contentVi,
          contentEn: postData.contentEn,
          thumbnailUrl: postData.thumbnailUrl,
          brandId: postData.brandId,
          status: postData.status,
          ...(postData.status === 'PENDING_REVIEW'
            ? {
                submittedAt: now,
                reviewExpiresAt: new Date(now.getTime() + 72 * 60 * 60 * 1000),
              }
            : {}),
          publishedAt: postData.publishedAt,
          authorId: adminUser?.id ?? null,
          updatedById: adminUser?.id ?? null,
        },
        select: { id: true },
      });
      postId = created.id;
    }

    const revisionCount = await prisma.postRevision.count({ where: { postId } });
    if (revisionCount === 0) {
      await prisma.postRevision.create({
        data: {
          postId,
          version: 1,
          actorId: adminUser?.id ?? null,
          action: 'CREATE',
          snapshot: {
            titleVi: postData.titleVi,
            titleEn: postData.titleEn,
            excerptVi: postData.excerptVi,
            excerptEn: postData.excerptEn,
            contentVi: postData.contentVi,
            contentEn: postData.contentEn,
            thumbnailUrl: postData.thumbnailUrl,
            brandId: postData.brandId,
            status: postData.status,
          },
          changedFields: ['titleVi', 'titleEn', 'contentVi', 'contentEn'],
          note: 'Khởi tạo dữ liệu demo chuẩn bị nghiệm thu 25/12/2026',
        },
      });
    }
  }

  // 4. Kiểm tra & bảo đảm site_settings và about_page có bản ghi mặc định nếu DB đang trống
  const existingSettings = await prisma.siteSetting.findUnique({ where: { id: 'default' } });
  if (!existingSettings) {
      await prisma.siteSetting.create({
      data: {
        id: 'default',
        hotline: DEFAULT_SITE_SETTINGS.hotline,
        zalo: DEFAULT_SITE_SETTINGS.zalo,
        email: DEFAULT_SITE_SETTINGS.email,
        addressVi: DEFAULT_SITE_SETTINGS.addressVi,
        addressEn: DEFAULT_SITE_SETTINGS.addressEn,
        mapUrl: DEFAULT_SITE_SETTINGS.mapUrl,
        workingHoursVi: DEFAULT_SITE_SETTINGS.workingHoursVi,
        workingHoursEn: DEFAULT_SITE_SETTINGS.workingHoursEn,
        taxCode: DEFAULT_SITE_SETTINGS.taxCode,
        businessLicenseVi: DEFAULT_SITE_SETTINGS.businessLicenseVi,
        businessLicenseEn: DEFAULT_SITE_SETTINGS.businessLicenseEn,
        registeredAddressVi: DEFAULT_SITE_SETTINGS.registeredAddressVi,
        registeredAddressEn: DEFAULT_SITE_SETTINGS.registeredAddressEn,
        facebookUrl: DEFAULT_SITE_SETTINGS.facebookUrl,
        hotelWebsiteUrl: DEFAULT_SITE_SETTINGS.hotelWebsiteUrl,
        updatedById: adminUser?.id ?? null,
      },
    });
  } else if (
    !existingSettings.registeredAddressVi ||
    !existingSettings.businessLicenseVi ||
    existingSettings.businessLicenseVi === 'Giấy CNĐKDN số 1301037083, cấp ngày 05/09/2017'
  ) {
    await prisma.siteSetting.update({
      where: { id: 'default' },
      data: {
        taxCode: existingSettings.taxCode || DEFAULT_SITE_SETTINGS.taxCode,
        businessLicenseVi: DEFAULT_SITE_SETTINGS.businessLicenseVi,
        businessLicenseEn: DEFAULT_SITE_SETTINGS.businessLicenseEn,
        registeredAddressVi:
          existingSettings.registeredAddressVi || DEFAULT_SITE_SETTINGS.registeredAddressVi,
        registeredAddressEn:
          existingSettings.registeredAddressEn || DEFAULT_SITE_SETTINGS.registeredAddressEn,
      },
    });
  }

  const existingAbout = await prisma.aboutPage.findUnique({ where: { id: 'default' } });
  if (!existingAbout) {
    await prisma.aboutPage.create({
      data: {
        id: 'default',
        heroImageUrl: DEFAULT_ABOUT_PAGE.heroImageUrl,
        heroTitleVi: DEFAULT_ABOUT_PAGE.heroTitleVi,
        heroTitleEn: DEFAULT_ABOUT_PAGE.heroTitleEn,
        heroSubtitleVi: DEFAULT_ABOUT_PAGE.heroSubtitleVi,
        heroSubtitleEn: DEFAULT_ABOUT_PAGE.heroSubtitleEn,
        storyTitleVi: DEFAULT_ABOUT_PAGE.storyTitleVi,
        storyTitleEn: DEFAULT_ABOUT_PAGE.storyTitleEn,
        storyContentVi: DEFAULT_ABOUT_PAGE.storyContentVi,
        storyContentEn: DEFAULT_ABOUT_PAGE.storyContentEn,
        storyImageUrl: DEFAULT_ABOUT_PAGE.storyImageUrl,
        stats: DEFAULT_ABOUT_PAGE.stats,
        visionTitleVi: DEFAULT_ABOUT_PAGE.visionTitleVi,
        visionTitleEn: DEFAULT_ABOUT_PAGE.visionTitleEn,
        visionBodyVi: DEFAULT_ABOUT_PAGE.visionBodyVi,
        visionBodyEn: DEFAULT_ABOUT_PAGE.visionBodyEn,
        missionTitleVi: DEFAULT_ABOUT_PAGE.missionTitleVi,
        missionTitleEn: DEFAULT_ABOUT_PAGE.missionTitleEn,
        missionBodyVi: DEFAULT_ABOUT_PAGE.missionBodyVi,
        missionBodyEn: DEFAULT_ABOUT_PAGE.missionBodyEn,
        coreValues: DEFAULT_ABOUT_PAGE.coreValues,
        futurePlans: DEFAULT_ABOUT_PAGE.futurePlans,
        updatedById: adminUser?.id ?? null,
      },
    });
  }

  // 5. Nạp 3 vị trí tuyển dụng mẫu song ngữ (idempotent theo slug, giữ nguyên thumbnailUrl nếu đã chỉnh)
  const sampleJobs = [
    {
      slug: 'tuyen-nhan-vien-pha-che-phuc-vu-lomora-coffee',
      titleVi: 'Nhân viên Pha chế & Phục vụ — Cà phê Lomora',
      titleEn: 'Barista & Service Crew — Lomora Coffee',
      departmentVi: 'Cà phê Lomora',
      departmentEn: 'Lomora Coffee',
      employmentType: 'FULL_TIME' as const,
      locationVi: 'Khu đô thị Hưng Phú, đường Nguyễn Thị Định, TP. Bến Tre',
      locationEn: 'Hung Phu Urban Area, Nguyen Thi Dinh Street, Ben Tre City',
      salaryRangeVi: '6 – 8,5 triệu + thưởng doanh số ca',
      salaryRangeEn: '6 – 8.5M VND + shift performance bonus',
      quantity: 3,
      summaryVi:
        'Pha chế các dòng cà phê máy, trà trái cây, đón tiếp cư dân và giữ không gian quầy sạch đẹp suốt ca làm.',
      summaryEn:
        'Prepare espresso and tea beverages, greet guests warmly, and maintain a clean bar station throughout the shift.',
      descriptionVi:
        '• Thực hiện pha chế cà phê máy, trà sữa, nước ép đúng công thức chuẩn của Lomora.\n• Tư vấn đồ uống thân thiện, nhận order và thanh toán chính xác tại quầy.\n• Vệ sinh dụng cụ, máy pha và khu vực bàn khách theo ca sáng/chiều.',
      descriptionEn:
        '• Prepare specialty coffee, tea, and fresh juices following Lomora recipes.\n• Greet guests, recommend menu items, and handle counter POS orders accurately.\n• Maintain bar equipment hygiene and dining area cleanliness across morning/afternoon shifts.',
      requirementsVi:
        '• Giao tiếp niềm nở, gọn gàng, đúng giờ và có tinh thần hỗ trợ đồng đội.\n• Ưu tiên ứng viên có kinh nghiệm pha chế hoặc F&B; chưa có kinh nghiệm sẽ được đào tạo bài bản.',
      requirementsEn:
        '• Friendly communication, punctuality, and teamwork mindset.\n• Prior barista or hospitality experience is a plus; full hands-on training provided.',
      benefitsVi:
        '• Thu nhập ổn định, phụ cấp ca và thưởng doanh số rõ ràng.\n• Được đào tạo kỹ năng pha chế bài bản, sắp xếp ca linh hoạt giữa 08:00 – 22:00.',
      benefitsEn:
        '• Competitive monthly pay, shift allowance, and clear sales incentives.\n• Structured barista training and flexible shift scheduling between 08:00 – 22:00.',
      thumbnailUrl: isCloudinaryUrl(lomora?.logoUrl) ? lomora!.logoUrl : null,
      sortOrder: 1,
    },
    {
      slug: 'tuyen-nhan-vien-ban-hang-thu-ngan-ecomax',
      titleVi: 'Nhân viên Bán hàng & Thu ngân — Siêu thị EcoMax',
      titleEn: 'Retail Associate & Cashier — EcoMax Supermarket',
      departmentVi: 'Siêu thị EcoMax',
      departmentEn: 'EcoMax Supermarket',
      employmentType: 'FULL_TIME' as const,
      locationVi: 'Tòa nhà Thương mại Hưng Phú, TP. Bến Tre',
      locationEn: 'Hung Phu Commercial Building, Ben Tre City',
      salaryRangeVi: '6,5 – 9 triệu + phụ cấp chuyên cần',
      salaryRangeEn: '6.5 – 9M VND + attendance allowance',
      quantity: 4,
      summaryVi:
        'Kiểm hàng tươi mới hằng ngày, trưng bày quầy kệ gọn gàng, hỗ trợ cư dân tìm sản phẩm và thanh toán nhanh.',
      summaryEn:
        'Check daily fresh produce, keep shelves neatly stocked, assist residents in-aisle, and process quick checkouts.',
      descriptionVi:
        '• Tiếp nhận hàng hóa, kiểm tra hạn sử dụng và trưng bày quầy thực phẩm – tiêu dùng theo đúng chuẩn.\n• Hỗ trợ khách hàng tìm kiếm sản phẩm, cân đo rau củ quả và thanh toán tại quầy thu ngân.\n• Kiểm kê tồn kho cuối ca cùng quản lý cửa hàng.',
      descriptionEn:
        '• Receive merchandise, check expiry dates, and merchandise fresh produce and household aisles.\n• Assist shoppers, weigh produce, and operate POS checkout smoothly.\n• Participate in end-of-shift inventory handovers with the store supervisor.',
      requirementsVi:
        '• Cẩn thận, trung thực với tiền mặt/hàng hóa và nhanh nhẹn với thao tác tính tiền.\n• Có thể xoay ca linh hoạt theo lịch cửa hàng.',
      requirementsEn:
        '• Detail-oriented, trustworthy with cash handling, and comfortable using POS.\n• Able to work rotating store shifts.',
      benefitsVi:
        '• Lương cố định đúng hạn, phụ cấp chuyên cần và tham gia BHXH đầy đủ.\n• Ưu đãi mua sắm thực phẩm, nhu yếu phẩm dành riêng cho nhân viên EcoMax.',
      benefitsEn:
        '• On-time fixed salary, attendance allowance, and statutory social insurance.\n• Employee shopping discounts at EcoMax Supermarket.',
      thumbnailUrl: isCloudinaryUrl(ecomax?.galleryUrls?.[0]) ? ecomax!.galleryUrls[0]! : null,
      sortOrder: 2,
    },
    {
      slug: 'tuyen-nhan-vien-bep-phuc-vu-five-star',
      titleVi: 'Nhân viên Bếp & Phục vụ — Gà rán Five Star',
      titleEn: 'Kitchen & Counter Crew — Five Star Chicken',
      departmentVi: 'Gà rán Five Star',
      departmentEn: 'Five Star Chicken',
      employmentType: 'PART_TIME' as const,
      locationVi: 'Khu đô thị Hưng Phú, đường Nguyễn Thị Định, TP. Bến Tre',
      locationEn: 'Hung Phu Urban Area, Nguyen Thi Dinh Street, Ben Tre City',
      salaryRangeVi: '25.000 – 32.000đ/giờ + hỗ trợ bữa ca',
      salaryRangeEn: '25,000 – 32,000 VND/hour + shift meal',
      quantity: 3,
      summaryVi:
        'Chế biến gà rán giòn nóng theo quy trình vệ sinh an toàn thực phẩm, đóng gói đơn mang đi và phục vụ gia đình.',
      summaryEn:
        'Prepare crispy fried chicken under strict food-safety standards, pack takeaway orders, and serve dine-in families.',
      descriptionVi:
        '• Chiên rán, bảo quản nhiệt và ra món theo đúng quy trình chuẩn Five Star.\n• Chuẩn bị combo ăn nhanh, nhận đơn tại quầy và giữ khu vực bếp luôn sạch sẽ.\n• Tuân thủ nghiêm quy định vệ sinh an toàn thực phẩm.',
      descriptionEn:
        '• Fry, hold temperature, and plate menu items per Five Star operating standards.\n• Pack combo orders, take counter requests, and keep kitchen surfaces spotless.\n• Strictly follow food safety and hygiene procedures.',
      requirementsVi:
        '• Nhanh nhẹn, sạch sẽ, chịu khó; phù hợp sinh viên hoặc ứng viên tìm việc bán thời gian.\n• Không yêu cầu kinh nghiệm trước, được hướng dẫn trực tiếp tại bếp.',
      requirementsEn:
        '• Energetic, clean, and reliable; great fit for students or part-time applicants.\n• No prior experience required; on-site kitchen coaching included.',
      benefitsVi:
        '• Xoay ca linh hoạt 4–6 tiếng theo lịch cá nhân, thưởng doanh số cuối tuần.\n• Hỗ trợ bữa ăn theo ca và môi trường làm việc thân thiện.',
      benefitsEn:
        '• Flexible 4–6 hour shifts plus weekend sales bonuses.\n• Complimentary shift meals in a supportive team environment.',
      thumbnailUrl: isCloudinaryUrl(fiveStar?.logoUrl) ? fiveStar!.logoUrl : null,
      sortOrder: 3,
    },
  ];

  for (const job of sampleJobs) {
    const existingJob = await prisma.jobPosting.findUnique({
      where: { slug: job.slug },
      select: { id: true, thumbnailUrl: true },
    });

    if (existingJob) {
      await prisma.jobPosting.update({
        where: { id: existingJob.id },
        data: {
          titleVi: job.titleVi,
          titleEn: job.titleEn,
          departmentVi: job.departmentVi,
          departmentEn: job.departmentEn,
          employmentType: job.employmentType,
          locationVi: job.locationVi,
          locationEn: job.locationEn,
          salaryRangeVi: job.salaryRangeVi,
          salaryRangeEn: job.salaryRangeEn,
          quantity: job.quantity,
          summaryVi: job.summaryVi,
          summaryEn: job.summaryEn,
          descriptionVi: job.descriptionVi,
          descriptionEn: job.descriptionEn,
          requirementsVi: job.requirementsVi,
          requirementsEn: job.requirementsEn,
          benefitsVi: job.benefitsVi,
          benefitsEn: job.benefitsEn,
          thumbnailUrl: existingJob.thumbnailUrl || job.thumbnailUrl,
          sortOrder: job.sortOrder,
          isActive: true,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          deletedAt: null,
        },
      });
    } else {
      await prisma.jobPosting.create({
        data: {
          ...job,
          isActive: true,
          status: 'PUBLISHED',
          publishedAt: new Date(),
        },
      });
    }
  }

  console.log(
    `[seed-demo] Done: ${DEMO_BRANDS.length} brands, ${bannerCount} banners, ${demoPosts.length} posts (3 PUBLISHED + 1 PENDING_REVIEW), ${sampleJobs.length} careers jobs, settings & about checked.`
  );
}

main()
  .catch((error) => {
    console.error('Demo seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
