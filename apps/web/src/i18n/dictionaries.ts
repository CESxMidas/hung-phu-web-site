import { type Locale, type NavItem, SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import {
  getAboutPath,
  getCareersPath,
  getContactPath,
  getEcosystemListPath,
  getHomePath,
  getNewsListPath,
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
    openingHoursLabel: string;
    phoneLabel: string;
    addressLabel: string;
  };
  footer: {
    companyName: string;
    slogan: string;
    description: string;
    contactCtaLabel: string;
    ecosystemTitle: string;
    navigationTitle: string;
    contactTitle: string;
    hotlineLabel: string;
    zaloLabel: string;
    emailLabel: string;
    updatingLabel: string;
    addressLabel: string;
    viewMapLabel: string;
    hoursLabel: string;
    taxCodeLabel: string;
    registeredAddressLabel: string;
    privacyLabel: string;
    backToTopLabel: string;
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
  contact: {
    metaTitle: string;
    metaDescription: string;
    title: string;
    subtitle: string;
    infoTitle: string;
    infoSubtitle: string;
    hotlineLabel: string;
    zaloLabel: string;
    emailLabel: string;
    addressLabel: string;
    addressValue: string;
    viewMapLabel: string;
    hoursLabel: string;
    hoursValue: string;
    updatingLabel: string;
    privacyCommitment: string;
    privacyLinkLabel: string;
    formTitle: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    emailInputLabel: string;
    emailPlaceholder: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    consentPrefix: string;
    consentLinkText: string;
    consentSuffix: string;
    consentRequiredError: string;
    turnstileLabel: string;
    turnstileRequiredError: string;
    submitButton: string;
    submittingButton: string;
    successTitle: string;
    rateLimitError: string;
  };
  cookieBanner: {
    ariaLabel: string;
    message: string;
    policyLinkLabel: string;
    acceptAll: string;
    essentialOnly: string;
  };
  about: {
    metaTitle: string;
    metaDescription: string;
    heroSlogan: string;
    ecosystemTitle: string;
    ecosystemSubtitle: string;
    ecosystemViewAll: string;
    futureTitle: string;
    futureSubtitle: string;
    hotelDetailCta: string;
    contactCoopCta: string;
    locationTitle: string;
    locationSubtitle: string;
    addressLabel: string;
    hoursLabel: string;
    officeHoursLabel: string;
    hotlineLabel: string;
    zaloLabel: string;
    updatingLabel: string;
    contactButton: string;
    directionsCta: string;
    mapIframeTitle: string;
    loadMapLabel: string;
    mapFacadeHint: string;
    legalTitle: string;
    companyNameLabel: string;
    shortNameLabel: string;
    legalFormLabel: string;
    taxCodeLabel: string;
    establishedLabel: string;
    licenseLabel: string;
    charterCapitalLabel: string;
    representativeLabel: string;
    statusLabel: string;
    registeredAddressLabel: string;
    industriesTitle: string;
    industriesSubtitle: string;
    allIndustriesToggleLabel: string;
    industryCodeCol: string;
    industryNameCol: string;
  };
  careers: {
    metaTitle: string;
    metaDescription: string;
    heroTagline: string;
    heroTitle: string;
    heroSubtitle: string;
    heroCta: string;
    heroSecondaryCta: string;
    heroImageAlt: string;
    jobsTitle: string;
    jobsSubtitle: string;
    departmentFilterLabel: string;
    allDepartments: string;
    allTypes: string;
    fullTime: string;
    partTime: string;
    internship: string;
    quantityPrefix: string;
    quantitySuffix: string;
    deadlineLabel: string;
    noDeadlineLabel: string;
    salaryNegotiable: string;
    viewDetails: string;
    hideDetails: string;
    descriptionHeading: string;
    requirementsHeading: string;
    benefitsHeading: string;
    applyNow: string;
    emptyTitle: string;
    emptySubtitle: string;
    emptyCta: string;
    unavailableNotice: string;
    processTitle: string;
    processSubtitle: string;
    processSteps: { number: string; title: string; description: string }[];
    accompanyTitle: string;
    accompanySubtitle: string;
    accompanyPoints: string[];
    accompanyImageAlt: string;
    growTitle: string;
    growSubtitle: string;
    growPoints: string[];
    growImageAlt: string;
    modalTitlePrefix: string;
    modalSubtitle: string;
    closeModalLabel: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    dobLabel: string;
    coverNoteLabel: string;
    coverNotePlaceholder: string;
    cvSectionTitle: string;
    cvSectionHint: string;
    cvUploadButton: string;
    cvUploadingButton: string;
    cvRemoveButton: string;
    cvUploadedBadge: string;
    cvLinkLabel: string;
    cvLinkPlaceholder: string;
    cvMissingError: string;
    cvUploadUnavailable: string;
    consentPrefix: string;
    consentLinkText: string;
    consentSuffix: string;
    consentRequiredError: string;
    turnstileLabel: string;
    turnstileRequiredError: string;
    submitButton: string;
    submittingButton: string;
    successTitle: string;
    successButton: string;
    rateLimitError: string;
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
          { key: 'about', href: getAboutPath('en'), label: 'About' },
          { key: 'ecosystem', href: getEcosystemListPath('en'), label: 'Ecosystem' },
          { key: 'news', href: getNewsListPath('en'), label: 'News' },
          { key: 'careers', href: getCareersPath('en'), label: 'Careers' },
          { key: 'contact', href: getContactPath('en'), label: 'Contact' },
        ],
      },
      hero: {
        badge: 'Hung Phu Urban Area',
        title: 'Hung Phu Commercial & Service Ecosystem',
        subtitle:
          'Coffee, fresh groceries, quick-service dining, and Eco Garden banquet spaces serving daily life at Hung Phu Urban Area.',
        primaryCta: 'Explore Ecosystem',
        secondaryCta: 'Contact Us',
        imageAlt: 'Aerial view of Hung Phu Urban Area',
      },
      ecosystem: {
        metaTitle: 'Hung Phu Ecosystem | Service Directory',
        metaDescription:
          'Commercial, dining, retail, and event venues operating at Hung Phu Urban Area.',
        title: 'Hung Phu Ecosystem',
        subtitle:
          'Retail, dining, and community service venues operating daily at Hung Phu Urban Area.',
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
          'A central service complex at Hung Phu Urban Area bringing together coffee, fresh groceries, quick-service dining, and event hosting.',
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
        openingHoursLabel: 'Opening hours',
        phoneLabel: 'Contact phone',
        addressLabel: 'Venue address',
      },
      footer: {
        companyName: SITE_PLACEHOLDER_CONFIG.companyNameEn,
        slogan: 'Elevated Living',
        description:
          'Integrated coffee, supermarket, dining, and banquet hospitality ecosystem serving Hung Phu Urban Area residents every day.',
        contactCtaLabel: 'Send an inquiry',
        ecosystemTitle: 'Ecosystem',
        navigationTitle: 'Navigation',
        contactTitle: 'Contact Information',
        hotlineLabel: 'Hotline',
        zaloLabel: 'Zalo',
        emailLabel: 'Email',
        updatingLabel: 'Updating',
        addressLabel: 'Address',
        viewMapLabel: 'View on Google Maps',
        hoursLabel: 'Office hours',
        taxCodeLabel: 'Tax ID / Reg. No.',
        registeredAddressLabel: 'Registered Office',
        privacyLabel: 'Privacy Policy',
        backToTopLabel: 'Back to top',
        navItems: [
          { key: 'home', href: getHomePath('en'), label: 'Home' },
          { key: 'about', href: getAboutPath('en'), label: 'About' },
          { key: 'ecosystem', href: getEcosystemListPath('en'), label: 'Ecosystem' },
          { key: 'news', href: getNewsListPath('en'), label: 'News' },
          { key: 'careers', href: getCareersPath('en'), label: 'Careers' },
          { key: 'contact', href: getContactPath('en'), label: 'Contact' },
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
      contact: {
        metaTitle: 'Contact Us | Hung Phu Ecosystem',
        metaDescription:
          'Send inquiries, service feedback, or partnership requests to Hung Phu Investment - Service - Tourism Co., Ltd.',
        title: 'Contact Hung Phu',
        subtitle:
          'Have a question about our coffee, supermarket, dining, or event spaces? Send us a message and our team will get back to you.',
        infoTitle: 'Direct Contact Channels',
        infoSubtitle: 'Our resident and customer support team handles inquiries daily.',
        hotlineLabel: 'Hotline',
        zaloLabel: 'Zalo',
        emailLabel: 'Email',
        addressLabel: 'Address',
        addressValue: SITE_PLACEHOLDER_CONFIG.addressEn,
        viewMapLabel: 'Open Google Maps directions',
        hoursLabel: 'Support hours',
        hoursValue: SITE_PLACEHOLDER_CONFIG.workingHoursEn,
        updatingLabel: 'Updating',
        privacyCommitment:
          'Submitted contact records are stored for up to 24 months and deleted within 72 hours upon request.',
        privacyLinkLabel: 'Read Privacy Policy',
        formTitle: 'Send a Message',
        fullNameLabel: 'Full name',
        fullNamePlaceholder: 'Nguyen Van An',
        phoneLabel: 'Phone number',
        phonePlaceholder: '0901 234 567',
        emailInputLabel: 'Email (optional)',
        emailPlaceholder: 'you@example.com',
        subjectLabel: 'Subject',
        subjectPlaceholder: 'Event venue inquiry, resident feedback, partnership...',
        messageLabel: 'Message',
        messagePlaceholder: 'Please share the details we can help you with...',
        consentPrefix: 'I agree to the collection and processing of my contact details under the ',
        consentLinkText: 'Privacy Policy',
        consentSuffix: '.',
        consentRequiredError: 'Please tick the consent box before submitting.',
        turnstileLabel: 'Security verification',
        turnstileRequiredError: 'Please complete the security check before submitting.',
        submitButton: 'Send inquiry',
        submittingButton: 'Sending...',
        successTitle: 'Message received',
        rateLimitError: 'Too many requests from your connection. Please wait 15 minutes and try again.',
      },
      cookieBanner: {
        ariaLabel: 'Cookie preferences notice',
        message:
          'We use essential browser storage to keep language preferences and improve your experience across the Hung Phu website.',
        policyLinkLabel: 'Privacy Policy',
        acceptAll: 'Accept all',
        essentialOnly: 'Essential only',
      },
      about: {
        metaTitle: 'About Us | Hung Phu Ecosystem',
        metaDescription:
          'Learn about Hung Phu Investment – Service – Tourism Co., Ltd., our commercial ecosystem at Hung Phu Urban Area, operating values, and expansion roadmap.',
        heroSlogan: 'Elevated Living',
        ecosystemTitle: 'Current Operating Venues',
        ecosystemSubtitle:
          'Explore the service destinations already open daily at Hung Phu Urban Area.',
        ecosystemViewAll: 'View all venues',
        futureTitle: 'Partner Services & Expansion',
        futureSubtitle:
          'Coordinating services for guests of our operating partner hotel alongside our upcoming Travel & Tours arm.',
        hotelDetailCta: 'Visit hotel website',
        contactCoopCta: 'Contact for details',
        locationTitle: 'Visit Hung Phu Urban Area',
        locationSubtitle:
          'Located along Nguyen Thi Dinh Street in Phu Tan Ward — reach our team directly or open turn-by-turn directions.',
        addressLabel: 'Address',
        hoursLabel: 'Service hours',
        officeHoursLabel: 'Office hours',
        hotlineLabel: 'Hotline',
        zaloLabel: 'Zalo',
        updatingLabel: 'Updating',
        contactButton: 'Contact & Partnership',
        directionsCta: 'Open Google Maps',
        mapIframeTitle: 'Map of Hung Phu Urban Area on Google Maps',
        loadMapLabel: 'Load interactive map',
        mapFacadeHint: 'Click to load interactive Google Maps right here or open in a new tab.',
        legalTitle: 'Corporate Registration',
        companyNameLabel: 'Company Name',
        shortNameLabel: 'Short Name',
        legalFormLabel: 'Legal Form',
        taxCodeLabel: 'Enterprise Code (MSDN)',
        establishedLabel: 'Established',
        licenseLabel: 'Registration & Authority',
        charterCapitalLabel: 'Charter Capital',
        representativeLabel: 'Legal Representative',
        statusLabel: 'Operating Status',
        registeredAddressLabel: 'Registered Head Office',
        industriesTitle: 'Registered Business Lines',
        industriesSubtitle:
          'Four core operational pillars aligned with 22 official Vietnam Standard Industrial Classification (VSIC) codes.',
        allIndustriesToggleLabel: 'View all 22 registered business lines (VSIC)',
        industryCodeCol: 'VSIC Code',
        industryNameCol: 'Registered Business Activity',
      },
      careers: {
        metaTitle: 'Careers | Hung Phu Ecosystem',
        metaDescription:
          'Explore open roles and submit your CV across Lomora Coffee, EcoMax Supermarket, Five Star Chicken, and Hung Phu commercial operations.',
        heroTagline: 'Careers at Hung Phu',
        heroTitle: 'Build Everyday Service Right Inside Hung Phu Urban Area',
        heroSubtitle:
          'Join our teams across specialty coffee, fresh grocery retail, quick-service dining, and event hospitality — with stable schedules, clear income, and nearby workplaces.',
        heroCta: 'View Open Positions',
        heroSecondaryCta: 'Contact HR Team',
        heroImageAlt: 'Hung Phu Commercial Building and workplace',
        jobsTitle: 'Open Positions',
        jobsSubtitle:
          'Filter by operating venue or employment type and submit your CV online in a few minutes.',
        departmentFilterLabel: 'Department / Venue',
        allDepartments: 'All departments',
        allTypes: 'All',
        fullTime: 'Full-time',
        partTime: 'Part-time',
        internship: 'Internship',
        quantityPrefix: 'Hiring',
        quantitySuffix: 'openings',
        deadlineLabel: 'Apply by',
        noDeadlineLabel: 'Rolling intake',
        salaryNegotiable: 'Competitive',
        viewDetails: 'View full job details',
        hideDetails: 'Hide details',
        descriptionHeading: 'Responsibilities',
        requirementsHeading: 'Requirements',
        benefitsHeading: 'Benefits',
        applyNow: 'Apply now',
        emptyTitle: 'No matching positions at the moment',
        emptySubtitle:
          'Try clearing your filter or send a general inquiry so our HR team can reach out when new shifts open.',
        emptyCta: 'Send general inquiry',
        unavailableNotice:
          'Openings could not be loaded right now. Please refresh shortly or contact us directly.',
        processTitle: '4-Step Application Process',
        processSubtitle: 'Transparent screening and direct interviews right at Hung Phu Urban Area.',
        processSteps: [
          {
            number: '01',
            title: 'Submit Application & Online CV',
            description:
              'Upload your PDF/DOC/DOCX CV or paste an online CV link directly on this page.',
          },
          {
            number: '02',
            title: 'Initial Screening (2–3 Business Days)',
            description:
              'Our HR coordinator reviews role fit and contacts shortlisted candidates by phone or email.',
          },
          {
            number: '03',
            title: 'In-Person Interview at Hung Phu Urban Area',
            description:
              'Meet the venue manager directly where you will work to discuss shifts, responsibilities, and pay.',
          },
          {
            number: '04',
            title: 'Offer Letter & Onboarding',
            description:
              'Receive your formal offer, complete onboarding guidance, and start with hands-on team coaching.',
          },
        ],
        accompanyTitle: 'Walk With Us — Workplace & Benefits',
        accompanySubtitle:
          'Practical working conditions designed for residents and local service professionals.',
        accompanyPoints: [
          'Modern, clean workplace right inside Hung Phu Urban Area with short commute times.',
          'Transparent base pay, shift allowances, and full statutory social insurance for eligible roles.',
          'Supportive venue supervisors, friendly peers, and clearly scheduled weekly shifts.',
          'Staff perks across Lomora Coffee, EcoMax Supermarket, and dining venues.',
        ],
        accompanyImageAlt: 'Hung Phu Urban Area neighborhood',
        growTitle: 'Grow With Us — Cross-Venue Career Paths',
        growSubtitle:
          'Real hands-on experience across F&B, retail, banquet events, and upcoming tourism operations.',
        growPoints: [
          'Structured on-the-job training in hospitality, retail merchandising, and food safety.',
          'Cross-unit mobility between Lomora Coffee, EcoMax Supermarket, Five Star Chicken, and Eco Garden.',
          'Clear advancement track from team associate to shift lead and store supervisor.',
          'Opportunity to join our expanding Travel & Tours arm as operations grow.',
        ],
        growImageAlt: 'Hung Phu Commercial Building career growth',
        modalTitlePrefix: 'Apply for',
        modalSubtitle: 'Fill in your details and attach a CV file or online CV link.',
        closeModalLabel: 'Close application modal',
        fullNameLabel: 'Full name',
        fullNamePlaceholder: 'Nguyen Van An',
        phoneLabel: 'Phone number',
        phonePlaceholder: '0901 234 567',
        emailLabel: 'Email address',
        emailPlaceholder: 'you@example.com',
        dobLabel: 'Date of birth (optional)',
        coverNoteLabel: 'Brief note / experience summary',
        coverNotePlaceholder: 'Share relevant work experience or preferred shift schedule...',
        cvSectionTitle: 'Your CV (choose at least one option)',
        cvSectionHint:
          'Upload a PDF/DOC/DOCX file (max 5MB) or paste a shareable Google Drive / TopCV / LinkedIn link.',
        cvUploadButton: 'Upload CV file (PDF, DOC, DOCX)',
        cvUploadingButton: 'Uploading CV...',
        cvRemoveButton: 'Remove file',
        cvUploadedBadge: 'Uploaded',
        cvLinkLabel: 'Online CV link (Google Drive / TopCV / LinkedIn)',
        cvLinkPlaceholder: 'https://drive.google.com/...',
        cvMissingError: 'Please upload a CV file (PDF/DOC/DOCX) or paste an online CV link.',
        cvUploadUnavailable:
          'CV file upload is temporarily unavailable. Please paste your online CV link below instead.',
        consentPrefix: 'I agree to allow Hung Phu to store and process my application under the ',
        consentLinkText: 'Privacy Policy',
        consentSuffix: '.',
        consentRequiredError: 'Please accept the privacy consent before submitting.',
        turnstileLabel: 'Anti-spam security verification',
        turnstileRequiredError: 'Please complete the security check before submitting.',
        submitButton: 'Submit Application',
        submittingButton: 'Submitting application...',
        successTitle: 'Application received',
        successButton: 'Close',
        rateLimitError: 'Too many submissions in a short time. Please try again in 15 minutes.',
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
        { key: 'about', href: getAboutPath('vi'), label: 'Giới thiệu' },
        { key: 'ecosystem', href: getEcosystemListPath('vi'), label: 'Hệ sinh thái' },
        { key: 'news', href: getNewsListPath('vi'), label: 'Tin tức' },
        { key: 'careers', href: getCareersPath('vi'), label: 'Tuyển dụng' },
        { key: 'contact', href: getContactPath('vi'), label: 'Liên hệ' },
      ],
    },
    hero: {
      badge: 'Khu đô thị Hưng Phú',
      title: 'Hệ sinh thái Dịch vụ & Thương mại Hưng Phú',
      subtitle:
        'Cà phê, siêu thị, ẩm thực và tiệc cưới đồng bộ phục vụ đời sống hằng ngày tại Khu đô thị Hưng Phú.',
      primaryCta: 'Khám phá hệ sinh thái',
      secondaryCta: 'Liên hệ tư vấn',
      imageAlt: 'Toàn cảnh Khu đô thị Hưng Phú',
    },
    ecosystem: {
      metaTitle: 'Hệ sinh thái Hưng Phú | Danh sách đơn vị',
      metaDescription:
        'Các đơn vị thương mại, ẩm thực, bán lẻ và tiệc cưới đang hoạt động tại Khu đô thị Hưng Phú.',
      title: 'Hệ sinh thái Hưng Phú',
      subtitle:
        'Các điểm đến mua sắm, ẩm thực và dịch vụ phục vụ cư dân Khu đô thị Hưng Phú mỗi ngày.',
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
        'Tổ hợp dịch vụ tại trung tâm Khu đô thị Hưng Phú, quy tụ quán cà phê, siêu thị thực phẩm tươi, ẩm thực nhanh và sảnh tổ chức tiệc.',
      highlights: [
        'Cà phê Lomora — không gian cà phê và gặp gỡ thư giãn',
        'Siêu thị EcoMax Hưng Phú — thực phẩm tươi và nhu yếu phẩm hằng ngày',
        'Gà rán Five Star — ẩm thực nhanh quen thuộc cho gia đình',
        'Nhà hàng Tiệc cưới Eco Garden — không gian tổ chức tiệc cưới và sự kiện',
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
      openingHoursLabel: 'Giờ hoạt động',
      phoneLabel: 'Điện thoại liên hệ',
      addressLabel: 'Địa chỉ cơ sở',
    },
    footer: {
      companyName: SITE_PLACEHOLDER_CONFIG.companyNameVi,
      slogan: SITE_PLACEHOLDER_CONFIG.sloganVi,
      description:
        'Hệ sinh thái cà phê, siêu thị, ẩm thực và tiệc cưới đồng bộ phục vụ cộng đồng cư dân Khu đô thị Hưng Phú mỗi ngày.',
      contactCtaLabel: 'Gửi yêu cầu liên hệ',
      ecosystemTitle: 'Hệ sinh thái',
      navigationTitle: 'Điều hướng',
      contactTitle: 'Thông tin liên hệ',
      hotlineLabel: 'Hotline',
      zaloLabel: 'Zalo',
      emailLabel: 'Email',
      updatingLabel: 'Đang cập nhật',
      addressLabel: 'Địa chỉ',
      viewMapLabel: 'Xem bản đồ',
      hoursLabel: 'Giờ làm việc văn phòng',
      taxCodeLabel: 'MSDN / MST',
      registeredAddressLabel: 'Trụ sở ĐKKD',
      privacyLabel: 'Chính sách bảo mật',
      backToTopLabel: 'Lên đầu trang',
      navItems: [
        { key: 'home', href: getHomePath('vi'), label: 'Trang chủ' },
        { key: 'about', href: getAboutPath('vi'), label: 'Giới thiệu' },
        { key: 'ecosystem', href: getEcosystemListPath('vi'), label: 'Hệ sinh thái' },
        { key: 'news', href: getNewsListPath('vi'), label: 'Tin tức' },
        { key: 'careers', href: getCareersPath('vi'), label: 'Tuyển dụng' },
        { key: 'contact', href: getContactPath('vi'), label: 'Liên hệ' },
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
    contact: {
      metaTitle: 'Liên hệ | Hệ sinh thái Hưng Phú',
      metaDescription:
        'Gửi yêu cầu tư vấn dịch vụ, đặt tiệc, góp ý cư dân hoặc liên hệ hợp tác tới Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú.',
      title: 'Liên hệ Hưng Phú',
      subtitle:
        'Cư dân và quý khách cần tư vấn về dịch vụ cà phê, siêu thị, ẩm thực hay tổ chức tiệc tại Khu đô thị Hưng Phú? Hãy để lại thông tin để chúng tôi phản hồi nhanh chóng.',
      infoTitle: 'Thông tin kết nối trực tiếp',
      infoSubtitle: 'Bộ phận tiếp nhận yêu cầu hỗ trợ cư dân và đối tác làm việc hằng ngày.',
      hotlineLabel: 'Hotline',
      zaloLabel: 'Zalo',
      emailLabel: 'Email',
      addressLabel: 'Địa chỉ',
      addressValue: SITE_PLACEHOLDER_CONFIG.addressVi,
      viewMapLabel: 'Xem chỉ đường Google Maps',
      hoursLabel: 'Giờ hỗ trợ',
      hoursValue: SITE_PLACEHOLDER_CONFIG.workingHoursVi,
      updatingLabel: 'Đang cập nhật',
      privacyCommitment:
        'Thông tin liên hệ được lưu trữ tối đa 24 tháng và xóa hoàn toàn trong vòng 72 giờ khi bạn yêu cầu.',
      privacyLinkLabel: 'Xem Chính sách bảo mật',
      formTitle: 'Gửi yêu cầu liên hệ',
      fullNameLabel: 'Họ và tên',
      fullNamePlaceholder: 'Nguyễn Văn An',
      phoneLabel: 'Số điện thoại',
      phonePlaceholder: '0901 234 567',
      emailInputLabel: 'Email (không bắt buộc)',
      emailPlaceholder: 'ban@example.com',
      subjectLabel: 'Chủ đề liên hệ',
      subjectPlaceholder: 'Tư vấn đặt tiệc, góp ý dịch vụ, hợp tác mặt bằng...',
      messageLabel: 'Nội dung chi tiết',
      messagePlaceholder: 'Nhập câu hỏi hoặc nhu cầu cần hỗ trợ của bạn...',
      consentPrefix: 'Tôi đồng ý cho phép thu thập và xử lý thông tin liên hệ theo ',
      consentLinkText: 'Chính sách bảo mật',
      consentSuffix: '.',
      consentRequiredError: 'Vui lòng tích chọn đồng ý thu thập dữ liệu trước khi gửi.',
      turnstileLabel: 'Xác thực bảo mật chống spam',
      turnstileRequiredError: 'Vui lòng hoàn tất bước xác thực bảo mật trước khi gửi.',
      submitButton: 'Gửi liên hệ',
      submittingButton: 'Đang gửi yêu cầu...',
      successTitle: 'Đã tiếp nhận yêu cầu',
      rateLimitError: 'Bạn đã gửi quá nhiều yêu cầu liên tục. Vui lòng thử lại sau 15 phút.',
    },
    cookieBanner: {
      ariaLabel: 'Thông báo về cookie và lưu trữ trình duyệt',
      message:
        'Website sử dụng lưu trữ trình duyệt thiết yếu để ghi nhớ ngôn ngữ hiển thị và nâng cao trải nghiệm cho cư dân Hưng Phú.',
      policyLinkLabel: 'Chính sách bảo mật',
      acceptAll: 'Đồng ý',
      essentialOnly: 'Chỉ thiết yếu',
    },
    about: {
      metaTitle: 'Giới thiệu | Hệ sinh thái Hưng Phú',
      metaDescription:
        'Tìm hiểu về Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú, quy mô Khu đô thị Hưng Phú 11,25 ha, tầm nhìn, giá trị vận hành và định hướng mở rộng.',
      heroSlogan: 'Cuộc sống thăng hoa',
      ecosystemTitle: 'Hệ sinh thái đang vận hành',
      ecosystemSubtitle:
        'Các điểm đến cà phê, siêu thị, ẩm thực và tiệc cưới đang phục vụ cư dân mỗi ngày.',
      ecosystemViewAll: 'Xem tất cả đơn vị',
      futureTitle: 'Liên kết dịch vụ & Định hướng mở rộng',
      futureSubtitle:
        'Phối hợp phục vụ khách từ hệ thống khách sạn đối tác đang hoạt động và chuẩn bị mở rộng mảng Du lịch – Lữ hành.',
      hotelDetailCta: 'Xem website Khách sạn',
      contactCoopCta: 'Liên hệ tìm hiểu',
      locationTitle: 'Vị trí & Kết nối trực tiếp',
      locationSubtitle:
        'Tọa lạc tại Khu đô thị Hưng Phú, đường Nguyễn Thị Định — liên hệ ngay hoặc xem chỉ đường trực tiếp trên bản đồ.',
      addressLabel: 'Địa chỉ',
      hoursLabel: 'Giờ phục vụ',
      officeHoursLabel: 'Giờ làm việc văn phòng',
      hotlineLabel: 'Hotline',
      zaloLabel: 'Zalo',
      updatingLabel: 'Đang cập nhật',
      contactButton: 'Liên hệ & Hợp tác',
      directionsCta: 'Mở Google Maps',
      mapIframeTitle: 'Bản đồ Khu đô thị Hưng Phú trên Google Maps',
      loadMapLabel: 'Tải bản đồ tương tác',
      mapFacadeHint: 'Bấm để tải bản đồ Google Maps trực tiếp tại đây hoặc mở sang tab mới.',
      legalTitle: 'Thông tin pháp lý doanh nghiệp',
      companyNameLabel: 'Tên doanh nghiệp',
      shortNameLabel: 'Tên viết tắt',
      legalFormLabel: 'Loại hình pháp lý',
      taxCodeLabel: 'Mã số doanh nghiệp',
      establishedLabel: 'Thành lập',
      licenseLabel: 'Giấy CNĐKDN & Nơi cấp',
      charterCapitalLabel: 'Vốn điều lệ',
      representativeLabel: 'Người đại diện pháp luật',
      statusLabel: 'Tình trạng hoạt động',
      registeredAddressLabel: 'Địa chỉ trụ sở chính',
      industriesTitle: 'Lĩnh vực hoạt động',
      industriesSubtitle:
        'Bốn nhóm ngành trụ cột bám sát danh mục 22 ngành, nghề kinh tế Việt Nam (VSIC) theo Giấy chứng nhận đăng ký doanh nghiệp.',
      allIndustriesToggleLabel: 'Xem đầy đủ 22 ngành, nghề đăng ký kinh doanh (VSIC)',
      industryCodeCol: 'Mã ngành',
      industryNameCol: 'Tên ngành, nghề kinh doanh',
    },
    careers: {
      metaTitle: 'Tuyển dụng | Hệ sinh thái Hưng Phú',
      metaDescription:
        'Cơ hội việc làm tại Cà phê Lomora, Siêu thị EcoMax Hưng Phú, Gà rán Five Star và khối vận hành Khu đô thị Hưng Phú. Nộp CV trực tuyến nhanh chóng.',
      heroTagline: 'Tuyển dụng Hưng Phú',
      heroTitle: 'Gia nhập đội ngũ vận hành tại Khu đô thị Hưng Phú',
      heroSubtitle:
        'Tìm kiếm đồng đội tâm huyết cho Cà phê Lomora, Siêu thị EcoMax, Gà rán Five Star và khối sự kiện – thương mại với môi trường văn minh, thu nhập minh bạch ngay gần nhà.',
      heroCta: 'Xem vị trí đang tuyển',
      heroSecondaryCta: 'Liên hệ nhân sự',
      heroImageAlt: 'Tòa nhà Thương mại Hưng Phú và môi trường làm việc',
      jobsTitle: 'Các vị trí đang tuyển',
      jobsSubtitle:
        'Lọc nhanh theo bộ phận hoặc hình thức làm việc và gửi hồ sơ ứng tuyển trực tiếp kèm CV.',
      departmentFilterLabel: 'Bộ phận / Đơn vị',
      allDepartments: 'Tất cả bộ phận',
      allTypes: 'Tất cả',
      fullTime: 'Toàn thời gian',
      partTime: 'Bán thời gian',
      internship: 'Thực tập',
      quantityPrefix: 'Cần tuyển',
      quantitySuffix: 'nhân sự',
      deadlineLabel: 'Hạn nộp',
      noDeadlineLabel: 'Tuyển liên tục',
      salaryNegotiable: 'Thỏa thuận theo năng lực',
      viewDetails: 'Xem mô tả chi tiết',
      hideDetails: 'Thu gọn mô tả',
      descriptionHeading: 'Mô tả công việc',
      requirementsHeading: 'Yêu cầu ứng viên',
      benefitsHeading: 'Quyền lợi',
      applyNow: 'Ứng tuyển ngay',
      emptyTitle: 'Hiện chưa có vị trí phù hợp bộ lọc',
      emptySubtitle:
        'Bạn có thể bỏ bộ lọc hoặc gửi thông tin liên hệ để bộ phận Nhân sự chủ động kết nối khi mở ca tuyển mới.',
      emptyCta: 'Gửi thông tin qua Liên hệ',
      unavailableNotice:
        'Danh sách vị trí tuyển dụng tạm thời chưa tải được. Vui lòng thử lại sau ít phút.',
      processTitle: 'Quy trình ứng tuyển (4 bước)',
      processSubtitle: 'Rõ ràng, nhanh gọn và phỏng vấn trực tiếp tại Khu đô thị Hưng Phú.',
      processSteps: [
        {
          number: '01',
          title: 'Nộp hồ sơ & CV trực tuyến',
          description:
            'Tải tệp CV (PDF, DOC, DOCX) hoặc dán liên kết CV trực tuyến ngay trên website trong vài phút.',
        },
        {
          number: '02',
          title: 'Sàng lọc hồ sơ (2–3 ngày làm việc)',
          description:
            'Bộ phận Nhân sự rà soát thông tin và liên hệ qua điện thoại hoặc email cho ứng viên phù hợp.',
        },
        {
          number: '03',
          title: 'Phỏng vấn trực tiếp tại KĐT Hưng Phú',
          description:
            'Trao đổi trực tiếp cùng Quản lý đơn vị tại địa điểm làm việc thực tế về ca làm và thu nhập.',
        },
        {
          number: '04',
          title: 'Nhận thư mời & Hội nhập',
          description:
            'Nhận thông báo trúng tuyển, hướng dẫn quy trình làm việc và đồng hành cùng đội ngũ ngay từ ngày đầu.',
        },
      ],
      accompanyTitle: 'Đồng hành cùng Công ty',
      accompanySubtitle:
        'Môi trường làm việc ổn định, gần gũi và chính sách đãi ngộ thiết thực cho người lao động.',
      accompanyPoints: [
        'Làm việc ngay trong Khu đô thị Hưng Phú khang trang, di chuyển thuận tiện mỗi ngày.',
        'Thu nhập minh bạch theo ca/tháng, thưởng doanh số và đầy đủ chế độ bảo hiểm theo quy định.',
        'Đội ngũ quản lý và đồng nghiệp thân thiện, sắp xếp lịch ca linh hoạt rõ ràng.',
        'Ưu đãi nội bộ dành cho nhân viên tại hệ thống Cà phê Lomora và Siêu thị EcoMax.',
      ],
      accompanyImageAlt: 'Không gian Khu đô thị Hưng Phú',
      growTitle: 'Phát triển cùng Công ty',
      growSubtitle:
        'Trải nghiệm vận hành thực tế đa mảng dịch vụ và lộ trình đào tạo nội bộ rõ ràng.',
      growPoints: [
        'Được đào tạo bài bản về pha chế F&B, vận hành bán lẻ, kiểm soát chất lượng và phục vụ khách hàng.',
        'Cơ hội luân chuyển, tích lũy kỹ năng giữa Lomora Coffee, EcoMax, Five Star và Eco Garden.',
        'Lộ trình phát triển lên Trưởng ca, Cửa hàng phó và Quản lý điểm bán khi mở rộng quy mô.',
        'Cơ hội tham gia sớm mảng Du lịch & Lữ hành khi công ty triển khai các tuyến dịch vụ mới.',
      ],
      growImageAlt: 'Tòa nhà Thương mại Hưng Phú và cơ hội phát triển nghề nghiệp',
      modalTitlePrefix: 'Ứng tuyển:',
      modalSubtitle: 'Điền thông tin cá nhân và đính kèm tệp CV hoặc đường dẫn CV của bạn.',
      closeModalLabel: 'Đóng hộp thoại ứng tuyển',
      fullNameLabel: 'Họ và tên',
      fullNamePlaceholder: 'Nguyễn Văn An',
      phoneLabel: 'Số điện thoại',
      phonePlaceholder: '0901 234 567',
      emailLabel: 'Email liên hệ',
      emailPlaceholder: 'ban@example.com',
      dobLabel: 'Ngày sinh (không bắt buộc)',
      coverNoteLabel: 'Lời nhắn / tóm tắt kinh nghiệm',
      coverNotePlaceholder: 'Chia sẻ ngắn gọn kinh nghiệm làm việc hoặc ca bạn có thể đăng ký...',
      cvSectionTitle: 'Hồ sơ CV đính kèm (bắt buộc ít nhất 1 trong 2)',
      cvSectionHint:
        'Tải tệp CV (PDF, DOC, DOCX tối đa 5MB) hoặc dán đường dẫn CV trực tuyến (Google Drive / TopCV / LinkedIn).',
      cvUploadButton: 'Tải file CV từ máy (.pdf, .doc, .docx)',
      cvUploadingButton: 'Đang tải tệp CV...',
      cvRemoveButton: 'Gỡ tệp',
      cvUploadedBadge: 'Đã tải lên',
      cvLinkLabel: 'Đường dẫn CV trực tuyến (Google Drive / TopCV / LinkedIn)',
      cvLinkPlaceholder: 'https://drive.google.com/...',
      cvMissingError: 'Vui lòng tải lên tệp CV (PDF/DOC/DOCX) hoặc dán đường dẫn CV trực tuyến.',
      cvUploadUnavailable:
        'Tính năng tải tệp tạm chưa sẵn sàng. Bạn vui lòng dán đường dẫn CV trực tuyến ở ô bên dưới.',
      consentPrefix: 'Tôi đồng ý cho phép Hưng Phú lưu trữ và xử lý hồ sơ ứng tuyển theo ',
      consentLinkText: 'Chính sách bảo mật',
      consentSuffix: '.',
      consentRequiredError: 'Vui lòng tích chọn đồng ý xử lý dữ liệu ứng tuyển trước khi gửi.',
      turnstileLabel: 'Xác thực bảo mật chống spam',
      turnstileRequiredError: 'Vui lòng hoàn tất bước xác thực bảo mật trước khi gửi.',
      submitButton: 'Gửi hồ sơ ứng tuyển',
      submittingButton: 'Đang gửi hồ sơ...',
      successTitle: 'Đã tiếp nhận hồ sơ ứng tuyển',
      successButton: 'Đóng',
      rateLimitError: 'Bạn đã gửi quá nhiều hồ sơ liên tục. Vui lòng thử lại sau 15 phút.',
    },
  };
}
