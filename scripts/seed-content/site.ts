/* Site settings and navigation for the fictional company AURELIX Industrial Systems. */

export const SETTINGS = {
  companyNameEn: 'AURELIX Industrial Systems',
  companyNameTh: 'ออเรลิกซ์ อินดัสเทรียล ซิสเต็มส์',
  taglineEn: 'Engineering Tomorrow. Building with Precision.',
  taglineTh: 'วิศวกรรมเพื่อวันพรุ่งนี้ สร้างสรรค์ด้วยความแม่นยำ',
  contactEmail: 'hello@aurelix.example',
  phone: '+66 2 000 0000',
  addressEn: '88 Precision Avenue, Aurelix Industrial Park, Thailand (fictional demonstration address)',
  addressTh: '88 ถนนพรีซิชั่น นิคมอุตสาหกรรมออเรลิกซ์ ประเทศไทย (ที่อยู่สมมติเพื่อการสาธิต)',
  businessHoursEn: 'Monday–Friday, 08:00–17:00 (ICT)',
  businessHoursTh: 'วันจันทร์–ศุกร์ เวลา 08:00–17:00 น.',
  socialLinkedin: '',
  socialYoutube: '',
  socialFacebook: '',
  footerTextEn:
    'AURELIX Industrial Systems designs and manufactures electrical enclosures, industrial control panels, precision metal components and industrial equipment for OEM and project customers.',
  footerTextTh:
    'AURELIX Industrial Systems ออกแบบและผลิตตู้ไฟฟ้า ตู้ควบคุมอุตสาหกรรม ชิ้นส่วนโลหะความแม่นยำสูง และอุปกรณ์อุตสาหกรรม สำหรับลูกค้า OEM และงานโครงการ',
  demoNoticeEn:
    'Demonstration website. AURELIX Industrial Systems is a fictional company: products, figures, certificates, projects, news and contact details are sample content, and all images are computer-generated.',
  demoNoticeTh:
    'เว็บไซต์สาธิต AURELIX Industrial Systems เป็นบริษัทสมมติ ข้อมูลสินค้า ตัวเลข ใบรับรอง โครงการ ข่าว และข้อมูลติดต่อทั้งหมดเป็นเนื้อหาตัวอย่าง และภาพทั้งหมดสร้างด้วยคอมพิวเตอร์',
  showDemoNotice: true,
  defaultLocale: 'en' as const,
}

export type SeedNav = {
  labelEn: string
  labelTh: string
  href: string
  children?: SeedNav[]
}

export const HEADER_NAV: SeedNav[] = [
  {
    labelEn: 'Products',
    labelTh: 'สินค้า',
    href: '/products',
    children: [
      { labelEn: 'Electrical Enclosures', labelTh: 'ตู้ไฟฟ้าและตู้ครอบอุปกรณ์', href: '/products/category/electrical-enclosures' },
      { labelEn: 'Industrial Control Panels', labelTh: 'ตู้ควบคุมอุตสาหกรรม', href: '/products/category/industrial-control-panels' },
      { labelEn: 'Precision Metal Components', labelTh: 'ชิ้นส่วนโลหะความแม่นยำสูง', href: '/products/category/precision-metal-components' },
      { labelEn: 'Industrial Equipment', labelTh: 'อุปกรณ์อุตสาหกรรม', href: '/products/category/industrial-equipment' },
      { labelEn: 'All products', labelTh: 'สินค้าทั้งหมด', href: '/products' },
    ],
  },
  { labelEn: 'Manufacturing', labelTh: 'การผลิต', href: '/manufacturing' },
  { labelEn: 'Industries', labelTh: 'อุตสาหกรรม', href: '/industries' },
  { labelEn: 'Projects', labelTh: 'ผลงาน', href: '/projects' },
  { labelEn: 'Quality', labelTh: 'คุณภาพ', href: '/quality' },
  { labelEn: 'About', labelTh: 'เกี่ยวกับเรา', href: '/about' },
  { labelEn: 'News', labelTh: 'ข่าวสาร', href: '/news' },
]

export const FOOTER_NAV: SeedNav[] = [
  {
    labelEn: 'Products',
    labelTh: 'สินค้า',
    href: '/products',
    children: [
      { labelEn: 'Electrical Enclosures', labelTh: 'ตู้ไฟฟ้าและตู้ครอบอุปกรณ์', href: '/products/category/electrical-enclosures' },
      { labelEn: 'Industrial Control Panels', labelTh: 'ตู้ควบคุมอุตสาหกรรม', href: '/products/category/industrial-control-panels' },
      { labelEn: 'Precision Metal Components', labelTh: 'ชิ้นส่วนโลหะความแม่นยำสูง', href: '/products/category/precision-metal-components' },
      { labelEn: 'Industrial Equipment', labelTh: 'อุปกรณ์อุตสาหกรรม', href: '/products/category/industrial-equipment' },
    ],
  },
  {
    labelEn: 'Company',
    labelTh: 'บริษัท',
    href: '/about',
    children: [
      { labelEn: 'About AURELIX', labelTh: 'เกี่ยวกับ AURELIX', href: '/about' },
      { labelEn: 'Manufacturing', labelTh: 'การผลิต', href: '/manufacturing' },
      { labelEn: 'Quality', labelTh: 'คุณภาพ', href: '/quality' },
      { labelEn: 'Projects', labelTh: 'ผลงาน', href: '/projects' },
      { labelEn: 'News', labelTh: 'ข่าวสาร', href: '/news' },
    ],
  },
  {
    labelEn: 'Support',
    labelTh: 'บริการลูกค้า',
    href: '/contact',
    children: [
      { labelEn: 'Contact & inquiries', labelTh: 'ติดต่อและสอบถาม', href: '/contact' },
      { labelEn: 'Industries & solutions', labelTh: 'อุตสาหกรรมและโซลูชัน', href: '/industries' },
      { labelEn: 'Site search', labelTh: 'ค้นหาในเว็บไซต์', href: '/search' },
      { labelEn: 'Privacy notice', labelTh: 'ประกาศความเป็นส่วนตัว', href: '/privacy' },
      { labelEn: 'Terms of use', labelTh: 'ข้อกำหนดการใช้งาน', href: '/terms' },
    ],
  },
]
