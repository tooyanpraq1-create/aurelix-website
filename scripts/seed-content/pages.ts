/* Page records and their controlled sections. Figures, history and certificates are demonstration data. */

export type Ctx = {
  img: (name: string) => number
  cat: (slug: string) => number
  prod: (sku: string) => number
  proj: (slug: string) => number
}

export type SeedSection = { type: string; visible?: boolean; content: Record<string, unknown> }

export type SeedPage = {
  key: string
  path: string
  titleEn: string
  titleTh: string
  descriptionEn: string
  descriptionTh: string
  seoTitleEn?: string
  seoTitleTh?: string
  ogImage?: string
  sections: SeedSection[]
}

const L = (en: string, th: string) => ({ en, th })

const DEMO_FIGURES = L('Demonstration figures for a fictional company.', 'ตัวเลขสาธิตของบริษัทสมมติ')

function contactCta(ctx: Ctx, image = 's-factory-exterior'): SeedSection {
  return {
    type: 'cta',
    content: {
      eyebrow: L('Start a conversation', 'เริ่มต้นพูดคุย'),
      heading: L('Have a drawing, a specification or a challenge?', 'มีแบบ ข้อกำหนด หรือโจทย์ที่ท้าทายอยู่ใช่ไหม?'),
      text: L(
        'Send us the details and our engineering team will review your requirements and reply with the next steps.',
        'ส่งรายละเอียดมาให้เรา ทีมวิศวกรจะพิจารณาความต้องการของคุณและติดต่อกลับพร้อมขั้นตอนถัดไป',
      ),
      buttonLabel: L('Send an inquiry', 'ส่งคำถามถึงเรา'),
      buttonHref: '/contact',
      image: ctx.img(image),
    },
  }
}

export function buildPages(ctx: Ctx): SeedPage[] {
  return [
    /* ───────────── HOME ───────────── */
    {
      key: 'home',
      path: '/',
      titleEn: 'Home',
      titleTh: 'หน้าแรก',
      seoTitleEn: 'AURELIX | Enclosures, Control Panels & Precision Parts',
      seoTitleTh: 'AURELIX | ตู้ไฟฟ้า ตู้ควบคุม และงานผลิตความแม่นยำสูง',
      descriptionEn:
        'Electrical enclosures, control panels, precision components and industrial equipment, engineered and built under one roof. OEM/ODM and custom manufacturing.',
      descriptionTh:
        'ตู้ไฟฟ้า ตู้ควบคุมอุตสาหกรรม ชิ้นส่วนโลหะความแม่นยำสูง และอุปกรณ์อุตสาหกรรม ออกแบบและผลิตครบในที่เดียว พร้อมบริการ OEM/ODM และงานผลิตตามสั่ง',
      ogImage: 's-hero-hall',
      sections: [
        {
          type: 'hero',
          content: {
            eyebrow: L('Industrial manufacturing · OEM / ODM', 'งานผลิตอุตสาหกรรม · OEM / ODM'),
            heading: L('Engineering tomorrow. Building with precision.', 'วิศวกรรมเพื่อวันพรุ่งนี้ สร้างสรรค์ด้วยความแม่นยำ'),
            subtitle: L(
              'Electrical enclosures, control panels, precision components and industrial equipment, engineered, built and tested under one roof.',
              'ตู้ไฟฟ้า ตู้ควบคุม ชิ้นส่วนความแม่นยำสูง และอุปกรณ์อุตสาหกรรม ออกแบบ ผลิต และทดสอบครบในที่เดียว',
            ),
            image: ctx.img('s-hero-hall'),
            cta1Label: L('Explore products', 'ดูสินค้าทั้งหมด'),
            cta1Href: '/products',
            cta2Label: L('Discuss a project', 'ปรึกษาโครงการ'),
            cta2Href: '/contact',
          },
        },
        {
          type: 'intro',
          content: {
            eyebrow: L('About AURELIX', 'เกี่ยวกับ AURELIX'),
            heading: L('One manufacturing partner from drawing to delivery', 'พันธมิตรการผลิตหนึ่งเดียว ตั้งแต่แบบจนถึงการส่งมอบ'),
            body: L(
              'AURELIX Industrial Systems combines sheet-metal fabrication, CNC machining, panel building and engineering in a single production campus. Customers come to us for standard catalogue products, for products adapted to their requirements, and for complete OEM and ODM programmes.\n\nBecause design, fabrication, assembly and testing happen in the same place, we control quality and lead time at every step.',
              'AURELIX Industrial Systems รวมงานโลหะแผ่น งานกลึงกัด CNC งานประกอบตู้ควบคุม และงานวิศวกรรมไว้ในพื้นที่การผลิตเดียว ลูกค้าเลือกเราทั้งสำหรับสินค้ามาตรฐานในแคตตาล็อก สินค้าที่ปรับให้ตรงตามความต้องการ และโครงการ OEM และ ODM แบบครบวงจร\n\nเพราะการออกแบบ การผลิต การประกอบ และการทดสอบเกิดขึ้นในที่เดียวกัน เราจึงควบคุมคุณภาพและระยะเวลาได้ในทุกขั้นตอน',
            ),
            facts: [
              { value: '2009', label: L('Founded', 'ปีที่ก่อตั้ง') },
              { value: '24,000 m²', label: L('Production area', 'พื้นที่การผลิต') },
              { value: '190', label: L('Employees', 'พนักงาน') },
              { value: '100%', label: L('Panels factory-tested', 'ตู้ควบคุมผ่านการทดสอบที่โรงงาน') },
            ],
            factsNote: DEMO_FIGURES,
          },
        },
        {
          type: 'featureGrid',
          content: {
            eyebrow: L('Capabilities', 'ความสามารถ'),
            heading: L('Everything needed to make industrial hardware', 'ครบทุกขั้นตอนของการผลิตฮาร์ดแวร์อุตสาหกรรม'),
            intro: L(
              'Six in-house disciplines work as one production system, so your project never has to be split between suppliers.',
              'ความเชี่ยวชาญ 6 ด้านภายในโรงงานทำงานเป็นระบบการผลิตเดียว โครงการของคุณจึงไม่ต้องแบ่งให้ผู้ผลิตหลายราย',
            ),
            columns: '3',
            tone: 'light',
            items: [
              { title: L('Sheet-metal fabrication', 'งานโลหะแผ่น'), text: L('Fibre laser cutting, CNC bending, robotic welding and powder coating.', 'ตัดไฟเบอร์เลเซอร์ พับ CNC เชื่อมด้วยหุ่นยนต์ และพ่นสีฝุ่น'), image: null, href: '/manufacturing' },
              { title: L('CNC machining', 'งานกลึงกัด CNC'), text: L('3- and 5-axis machining and turning with dimensional inspection.', 'กัดขึ้นรูป 3 และ 5 แกน และงานกลึง พร้อมการตรวจวัดขนาด'), image: null, href: '/manufacturing' },
              { title: L('Panel building', 'งานประกอบตู้ควบคุม'), text: L('Wiring, labelling and testing of control and distribution panels.', 'เดินสาย ติดป้าย และทดสอบตู้ควบคุมและตู้จ่ายไฟ'), image: null, href: '/products/category/industrial-control-panels' },
              { title: L('Engineering & design', 'วิศวกรรมและการออกแบบ'), text: L('3D design, electrical layouts and design-for-manufacture reviews.', 'ออกแบบ 3 มิติ จัดวางระบบไฟฟ้า และทบทวนแบบเพื่อการผลิต'), image: null, href: '/industries' },
              { title: L('Testing & quality', 'การทดสอบและคุณภาพ'), text: L('Inspection at every stage, CMM measurement and factory acceptance tests.', 'ตรวจสอบทุกขั้นตอน วัดด้วยเครื่อง CMM และทดสอบรับรองที่โรงงาน'), image: null, href: '/quality' },
              { title: L('OEM / ODM programmes', 'โครงการ OEM / ODM'), text: L('Build-to-print and design-and-build programmes with repeat scheduling.', 'ผลิตตามแบบ และออกแบบพร้อมผลิต พร้อมวางแผนการผลิตซ้ำ'), image: null, href: '/contact' },
            ],
          },
        },
        {
          type: 'categoryGrid',
          content: {
            eyebrow: L('Product categories', 'หมวดหมู่สินค้า'),
            heading: L('Four product families, built to order or from the catalogue', 'สินค้า 4 กลุ่ม ผลิตตามสั่งหรือเลือกจากแคตตาล็อก'),
            intro: L('Each family can be supplied as standard or adapted to your drawings.', 'สินค้าทุกกลุ่มมีทั้งรุ่นมาตรฐานและปรับตามแบบของคุณได้'),
            categoryIds: [],
          },
        },
        {
          type: 'featuredProducts',
          content: {
            eyebrow: L('Featured products', 'สินค้าแนะนำ'),
            heading: L('Selected from the catalogue', 'สินค้าคัดสรรจากแคตตาล็อก'),
            intro: L('', ''),
            productIds: [ctx.prod('AX-WM-0608'), ctx.prod('AX-CP-0810'), ctx.prod('AX-PF-240'), ctx.prod('AX-CV-2406')],
            linkLabel: L('View all products', 'ดูสินค้าทั้งหมด'),
          },
        },
        {
          type: 'textImage',
          content: {
            eyebrow: L('Manufacturing', 'การผลิต'),
            heading: L('A production campus built for precision', 'พื้นที่การผลิตที่สร้างขึ้นเพื่อความแม่นยำ'),
            body: L(
              'Sheet metal, machining, welding, coating and assembly are arranged as one continuous flow. Parts move between processes in hours rather than days, and every step is traceable.',
              'งานโลหะแผ่น งานกลึงกัด งานเชื่อม งานพ่นสี และงานประกอบ จัดวางเป็นสายการผลิตต่อเนื่อง ชิ้นงานเคลื่อนระหว่างกระบวนการภายในไม่กี่ชั่วโมงแทนที่จะเป็นหลายวัน และตรวจสอบย้อนกลับได้ทุกขั้นตอน',
            ),
            image: ctx.img('s-laser-cutting'),
            imagePosition: 'right',
            bullets: [
              { text: L('Fibre laser cutting and CNC bending', 'ตัดไฟเบอร์เลเซอร์และพับ CNC') },
              { text: L('5-axis machining centres', 'เครื่องจักรกลึงกัด 5 แกน') },
              { text: L('Robotic welding and powder coating', 'เชื่อมด้วยหุ่นยนต์และพ่นสีฝุ่น') },
            ],
            linkLabel: L('Explore manufacturing', 'ดูข้อมูลการผลิต'),
            linkHref: '/manufacturing',
          },
        },
        {
          type: 'textImage',
          content: {
            eyebrow: L('Engineering', 'วิศวกรรม'),
            heading: L('Engineering support from the first sketch', 'งานวิศวกรรมสนับสนุนตั้งแต่ภาพร่างแรก'),
            body: L(
              'Our mechanical and electrical engineers review drawings for manufacturability, propose material and finish options, and prepare documentation that your team can approve quickly.',
              'วิศวกรเครื่องกลและไฟฟ้าของเราทบทวนแบบเพื่อให้ผลิตได้จริง เสนอทางเลือกด้านวัสดุและผิวสำเร็จ และจัดทำเอกสารที่ทีมของคุณอนุมัติได้รวดเร็ว',
            ),
            image: ctx.img('s-engineering-design'),
            imagePosition: 'left',
            bullets: [
              { text: L('3D models and 2D manufacturing drawings', 'โมเดล 3 มิติและแบบการผลิต 2 มิติ') },
              { text: L('Electrical schematics and panel layouts', 'แบบวงจรไฟฟ้าและแบบจัดวางอุปกรณ์ในตู้') },
              { text: L('Design-for-manufacture and cost reviews', 'ทบทวนแบบเพื่อการผลิตและต้นทุน') },
            ],
            linkLabel: L('Talk to an engineer', 'ปรึกษาวิศวกร'),
            linkHref: '/contact',
          },
        },
        {
          type: 'featureGrid',
          content: {
            eyebrow: L('Industries served', 'อุตสาหกรรมที่เราให้บริการ'),
            heading: L('Built for demanding environments', 'สร้างขึ้นเพื่อสภาพแวดล้อมที่มีความต้องการสูง'),
            intro: L('', ''),
            columns: '3',
            tone: 'dark',
            items: [
              { title: L('Food & beverage', 'อาหารและเครื่องดื่ม'), text: L('Hygienic stainless enclosures for wash-down areas.', 'ตู้สแตนเลสสุขอนามัยสำหรับพื้นที่ล้างทำความสะอาด'), image: null, href: '/industries' },
              { title: L('Water & wastewater', 'น้ำประปาและน้ำเสีย'), text: L('Motor control and PLC panels for pumping and treatment.', 'ตู้ควบคุมมอเตอร์และ PLC สำหรับระบบสูบและบำบัดน้ำ'), image: null, href: '/industries' },
              { title: L('Energy & utilities', 'พลังงานและสาธารณูปโภค'), text: L('Distribution cabinets and skids for power and process plants.', 'ตู้จ่ายไฟและโครงฐานอุปกรณ์สำหรับโรงไฟฟ้าและโรงงานกระบวนการ'), image: null, href: '/industries' },
              { title: L('Electronics & automotive', 'อิเล็กทรอนิกส์และยานยนต์'), text: L('Conveyors, workstations and fixtures for assembly lines.', 'สายพาน โต๊ะทำงาน และฟิกซ์เจอร์สำหรับไลน์ประกอบ'), image: null, href: '/industries' },
              { title: L('Machine building', 'ผู้ผลิตเครื่องจักร'), text: L('Enclosures, panels and machined parts for OEM machines.', 'ตู้ ตู้ควบคุม และชิ้นส่วนกลึงสำหรับเครื่องจักร OEM'), image: null, href: '/industries' },
              { title: L('Infrastructure & buildings', 'โครงสร้างพื้นฐานและอาคาร'), text: L('Distribution boards and control systems for building services.', 'ตู้จ่ายไฟและระบบควบคุมสำหรับงานระบบอาคาร'), image: null, href: '/industries' },
            ],
          },
        },
        {
          type: 'featuredProjects',
          content: {
            eyebrow: L('Featured projects', 'ผลงานเด่น'),
            heading: L('Recent work for industrial customers', 'ผลงานล่าสุดสำหรับลูกค้าอุตสาหกรรม'),
            intro: L('Demonstration case studies showing how projects are presented.', 'กรณีศึกษาสาธิต แสดงรูปแบบการนำเสนอผลงาน'),
            projectIds: [ctx.proj('pumping-station-motor-control-upgrade'), ctx.proj('hygienic-enclosures-for-dairy-processing'), ctx.proj('assembly-line-retrofit-for-electronics-oem')],
            linkLabel: L('View all projects', 'ดูผลงานทั้งหมด'),
          },
        },
        {
          type: 'textImage',
          content: {
            eyebrow: L('Quality', 'คุณภาพ'),
            heading: L('Measured, tested and documented', 'วัดผล ทดสอบ และบันทึกเป็นเอกสาร'),
            body: L(
              'Quality is built into the process rather than inspected at the end. Every enclosure, panel and component is checked against its drawing, and test records are kept for every delivery.',
              'คุณภาพถูกสร้างไว้ในกระบวนการ ไม่ใช่ตรวจเฉพาะตอนท้าย ตู้ ตู้ควบคุม และชิ้นส่วนทุกชิ้นได้รับการตรวจเทียบกับแบบ และเก็บบันทึกผลการทดสอบสำหรับทุกการส่งมอบ',
            ),
            image: ctx.img('s-quality-detail'),
            imagePosition: 'right',
            bullets: [
              { text: L('Incoming, in-process and final inspection', 'ตรวจรับวัตถุดิบ ตรวจระหว่างผลิต และตรวจขั้นสุดท้าย') },
              { text: L('CMM inspection reports for machined parts', 'รายงานการตรวจ CMM สำหรับชิ้นงานกลึงกัด') },
              { text: L('Factory acceptance tests for control panels', 'ทดสอบรับรองที่โรงงานสำหรับตู้ควบคุม') },
            ],
            linkLabel: L('Our approach to quality', 'แนวทางด้านคุณภาพของเรา'),
            linkHref: '/quality',
          },
        },
        {
          type: 'latestNews',
          content: {
            eyebrow: L('News', 'ข่าวสาร'),
            heading: L('Latest from AURELIX', 'ข่าวล่าสุดจาก AURELIX'),
            count: 3,
            linkLabel: L('All news', 'ข่าวทั้งหมด'),
          },
        },
        contactCta(ctx),
      ],
    },

    /* ───────────── ABOUT ───────────── */
    {
      key: 'about',
      path: '/about',
      titleEn: 'About us',
      titleTh: 'เกี่ยวกับเรา',
      descriptionEn: 'AURELIX Industrial Systems manufactures enclosures, control panels, precision components and industrial equipment. Learn about our history, mission and values.',
      descriptionTh: 'AURELIX Industrial Systems ผู้ผลิตตู้ไฟฟ้า ตู้ควบคุม ชิ้นส่วนความแม่นยำสูง และอุปกรณ์อุตสาหกรรม ทำความรู้จักประวัติ พันธกิจ และค่านิยมของเรา',
      ogImage: 's-factory-exterior',
      sections: [
        {
          type: 'pageHeader',
          content: {
            eyebrow: L('About us', 'เกี่ยวกับเรา'),
            heading: L('Precision manufacturing, engineered around your project', 'งานผลิตความแม่นยำสูง ที่ออกแบบรอบโครงการของคุณ'),
            intro: L(
              'We design and manufacture the physical infrastructure of industry: the enclosures, panels, components and equipment that keep production running.',
              'เราออกแบบและผลิตโครงสร้างพื้นฐานทางกายภาพของภาคอุตสาหกรรม ได้แก่ ตู้ ตู้ควบคุม ชิ้นส่วน และอุปกรณ์ ที่ทำให้การผลิตเดินหน้าได้อย่างต่อเนื่อง',
            ),
            image: ctx.img('s-factory-exterior'),
          },
        },
        {
          type: 'intro',
          content: {
            eyebrow: L('Company overview', 'ภาพรวมบริษัท'),
            heading: L('Fabrication, machining and panel building on one campus', 'งานโลหะแผ่น งานกลึงกัด และงานประกอบตู้ ในพื้นที่เดียว'),
            body: L(
              'AURELIX Industrial Systems started as a small sheet-metal workshop and has grown into an integrated manufacturer serving machine builders, contractors and plant owners.\n\nToday our teams cover engineering, fabrication, machining, finishing, electrical assembly and testing. That breadth lets us take responsibility for complete assemblies instead of individual parts.',
              'AURELIX Industrial Systems เริ่มต้นจากโรงงานโลหะแผ่นขนาดเล็ก และเติบโตเป็นผู้ผลิตแบบครบวงจรที่ให้บริการผู้สร้างเครื่องจักร ผู้รับเหมา และเจ้าของโรงงาน\n\nปัจจุบันทีมของเราครอบคลุมงานวิศวกรรม งานโลหะแผ่น งานกลึงกัด งานผิวสำเร็จ งานประกอบไฟฟ้า และการทดสอบ ทำให้เรารับผิดชอบงานประกอบได้ทั้งชุด แทนการผลิตเพียงชิ้นส่วนเดี่ยว',
            ),
            facts: [
              { value: '2009', label: L('Founded', 'ปีที่ก่อตั้ง') },
              { value: '3', label: L('Production halls', 'อาคารผลิต') },
              { value: '190', label: L('Employees', 'พนักงาน') },
              { value: '35', label: L('Engineers', 'วิศวกร') },
            ],
            factsNote: DEMO_FIGURES,
          },
        },
        {
          type: 'timeline',
          content: {
            eyebrow: L('History', 'ประวัติ'),
            heading: L('Milestones', 'เส้นทางการเติบโต'),
            note: L('Fictional company history for demonstration purposes.', 'ประวัติบริษัทสมมติเพื่อการสาธิต'),
            items: [
              { year: '2009', title: L('Sheet-metal workshop opens', 'เปิดโรงงานโลหะแผ่น'), text: L('Production of enclosures and brackets for local machine builders.', 'เริ่มผลิตตู้และขายึดให้ผู้สร้างเครื่องจักรในประเทศ') },
              { year: '2013', title: L('Panel building begins', 'เริ่มงานประกอบตู้ควบคุม'), text: L('First wired control panels with in-house testing.', 'ผลิตตู้ควบคุมที่เดินสายสำเร็จพร้อมการทดสอบภายในเป็นครั้งแรก') },
              { year: '2016', title: L('CNC machining centre', 'ศูนย์งานกลึงกัด CNC'), text: L('Machining capacity added for precision components.', 'เพิ่มกำลังการผลิตงานกลึงกัดสำหรับชิ้นส่วนความแม่นยำสูง') },
              { year: '2019', title: L('Stainless and hygienic line', 'ไลน์ผลิตสแตนเลสและงานสุขอนามัย'), text: L('Dedicated stainless steel fabrication for food and pharma.', 'ไลน์ผลิตสแตนเลสโดยเฉพาะสำหรับอุตสาหกรรมอาหารและยา') },
              { year: '2022', title: L('New production campus', 'พื้นที่การผลิตแห่งใหม่'), text: L('Fabrication, machining and assembly brought together.', 'รวมงานโลหะแผ่น งานกลึงกัด และงานประกอบไว้ในที่เดียว') },
              { year: '2026', title: L('Panel assembly hall', 'โรงประกอบตู้ควบคุม'), text: L('A dedicated hall for wiring and factory acceptance testing.', 'โรงประกอบเฉพาะสำหรับงานเดินสายและการทดสอบรับรองที่โรงงาน') },
            ],
          },
        },
        {
          type: 'featureGrid',
          content: {
            eyebrow: L('Direction', 'ทิศทางองค์กร'),
            heading: L('Mission and vision', 'พันธกิจและวิสัยทัศน์'),
            intro: L('', ''),
            columns: '2',
            tone: 'light',
            items: [
              {
                title: L('Our mission', 'พันธกิจ'),
                text: L(
                  'To give industrial customers one accountable partner for engineered hardware, delivering products that fit the first time, arrive when promised and last for decades.',
                  'เป็นพันธมิตรที่รับผิดชอบงานฮาร์ดแวร์วิศวกรรมให้ลูกค้าอุตสาหกรรมได้ครบในที่เดียว ส่งมอบสินค้าที่ติดตั้งได้ตั้งแต่ครั้งแรก ตรงเวลาที่สัญญา และใช้งานได้ยาวนานหลายสิบปี',
                ),
                image: null,
                href: '',
              },
              {
                title: L('Our vision', 'วิสัยทัศน์'),
                text: L(
                  "To be the region's most trusted manufacturer of industrial enclosures and control systems, recognised for precision, transparency and engineering depth.",
                  'เป็นผู้ผลิตตู้อุตสาหกรรมและระบบควบคุมที่ได้รับความไว้วางใจสูงสุดในภูมิภาค เป็นที่รู้จักในด้านความแม่นยำ ความโปร่งใส และความลึกซึ้งทางวิศวกรรม',
                ),
                image: null,
                href: '',
              },
            ],
          },
        },
        {
          type: 'featureGrid',
          content: {
            eyebrow: L('Values', 'ค่านิยม'),
            heading: L('How we work', 'วิธีการทำงานของเรา'),
            intro: L('', ''),
            columns: '4',
            tone: 'dark',
            items: [
              { title: L('Precision', 'ความแม่นยำ'), text: L('We measure what matters and hold ourselves to the drawing.', 'เราวัดในสิ่งที่สำคัญ และยึดแบบเป็นมาตรฐานของงาน'), image: null, href: '' },
              { title: L('Accountability', 'ความรับผิดชอบ'), text: L('One team owns the result, from quotation to handover.', 'ทีมเดียวรับผิดชอบผลลัพธ์ ตั้งแต่ใบเสนอราคาจนถึงการส่งมอบ'), image: null, href: '' },
              { title: L('Safety', 'ความปลอดภัย'), text: L('Safe people, safe processes and safe products, without exception.', 'บุคลากร กระบวนการ และผลิตภัณฑ์ที่ปลอดภัย โดยไม่มีข้อยกเว้น'), image: null, href: '' },
              { title: L('Partnership', 'ความเป็นพันธมิตร'), text: L('Clear communication and honest timelines with every customer.', 'สื่อสารชัดเจนและแจ้งกำหนดเวลาอย่างตรงไปตรงมากับลูกค้าทุกราย'), image: null, href: '' },
            ],
          },
        },
        {
          type: 'textImage',
          content: {
            eyebrow: L('Company profile', 'ข้อมูลบริษัท'),
            heading: L('What we take responsibility for', 'สิ่งที่เรารับผิดชอบ'),
            body: L(
              'We work as a build-to-print supplier, as a design-and-build partner and as an OEM/ODM manufacturer for customers who sell our products under their own brand.',
              'เราทำงานได้ทั้งในฐานะผู้ผลิตตามแบบ พันธมิตรด้านการออกแบบและผลิต และผู้ผลิต OEM/ODM สำหรับลูกค้าที่จำหน่ายสินค้าภายใต้แบรนด์ของตนเอง',
            ),
            image: ctx.img('s-hall-aisle'),
            imagePosition: 'right',
            bullets: [
              { text: L('Standard catalogue products', 'สินค้ามาตรฐานในแคตตาล็อก') },
              { text: L('Customised and build-to-print products', 'สินค้าปรับแต่งและผลิตตามแบบ') },
              { text: L('Complete OEM / ODM programmes', 'โครงการ OEM / ODM แบบครบวงจร') },
              { text: L('Engineering, documentation and testing', 'งานวิศวกรรม เอกสาร และการทดสอบ') },
            ],
            linkLabel: L('See our manufacturing', 'ดูข้อมูลการผลิต'),
            linkHref: '/manufacturing',
          },
        },
        contactCta(ctx, 's-factory-entrance'),
      ],
    },

    /* ───────────── MANUFACTURING ───────────── */
    {
      key: 'manufacturing',
      path: '/manufacturing',
      titleEn: 'Manufacturing',
      titleTh: 'การผลิต',
      descriptionEn: 'Sheet-metal fabrication, CNC machining, robotic welding, powder coating, panel assembly and inspection in one integrated production campus.',
      descriptionTh: 'งานโลหะแผ่น งานกลึงกัด CNC การเชื่อมด้วยหุ่นยนต์ การพ่นสีฝุ่น งานประกอบตู้ และการตรวจสอบคุณภาพ ในพื้นที่การผลิตแบบครบวงจร',
      ogImage: 's-hall-aisle',
      sections: [
        {
          type: 'pageHeader',
          content: {
            eyebrow: L('Manufacturing', 'การผลิต'),
            heading: L('From flat sheet to finished, tested assembly', 'จากแผ่นโลหะสู่ชิ้นงานประกอบที่ผ่านการทดสอบ'),
            intro: L(
              'Our production campus combines every process needed to build industrial hardware, organised as one continuous and traceable flow.',
              'พื้นที่การผลิตของเรารวมทุกกระบวนการที่จำเป็นต่อการสร้างฮาร์ดแวร์อุตสาหกรรม จัดเป็นสายการผลิตต่อเนื่องที่ตรวจสอบย้อนกลับได้',
            ),
            image: ctx.img('s-hall-aisle'),
          },
        },
        {
          type: 'intro',
          content: {
            eyebrow: L('Overview', 'ภาพรวม'),
            heading: L('Integrated production under one roof', 'การผลิตแบบครบวงจรภายใต้หลังคาเดียว'),
            body: L(
              'Keeping fabrication, machining, finishing and assembly together removes hand-offs between suppliers. Production planning covers the whole job, so parts arrive at assembly when they are needed.',
              'การรวมงานโลหะแผ่น งานกลึงกัด งานผิวสำเร็จ และงานประกอบไว้ด้วยกัน ช่วยตัดขั้นตอนการส่งต่องานระหว่างผู้ผลิตหลายราย การวางแผนการผลิตครอบคลุมทั้งงาน ชิ้นส่วนจึงมาถึงงานประกอบตรงเวลาที่ต้องการ',
            ),
            facts: [
              { value: '24,000 m²', label: L('Production area', 'พื้นที่การผลิต') },
              { value: '2', label: L('Fibre laser lines', 'ไลน์ไฟเบอร์เลเซอร์') },
              { value: '12', label: L('CNC machining centres', 'เครื่องจักร CNC') },
              { value: '2', label: L('Shifts per day', 'กะการผลิตต่อวัน') },
            ],
            factsNote: DEMO_FIGURES,
          },
        },
        {
          type: 'featureGrid',
          content: {
            eyebrow: L('Facilities', 'สิ่งอำนวยความสะดวกด้านการผลิต'),
            heading: L('Three production halls', 'อาคารผลิต 3 หลัง'),
            intro: L('', ''),
            columns: '3',
            tone: 'light',
            items: [
              { title: L('Sheet-metal hall', 'โรงงานโลหะแผ่น'), text: L('Laser cutting, CNC bending, welding and powder coating for enclosures and fabricated parts.', 'ตัดเลเซอร์ พับ CNC เชื่อม และพ่นสีฝุ่น สำหรับตู้และชิ้นงานโลหะแผ่น'), image: ctx.img('s-press-brake'), href: '' },
              { title: L('Machining centre', 'ศูนย์งานกลึงกัด'), text: L('Milling, turning and inspection of precision components in aluminium and steel.', 'งานกัด กลึง และตรวจสอบชิ้นส่วนความแม่นยำสูงจากอะลูมิเนียมและเหล็ก'), image: ctx.img('s-cnc-machining'), href: '' },
              { title: L('Panel assembly hall', 'โรงประกอบตู้ควบคุม'), text: L('Wiring stations and a separate test bay for control and distribution panels.', 'สถานีเดินสายและพื้นที่ทดสอบแยกสำหรับตู้ควบคุมและตู้จ่ายไฟ'), image: ctx.img('s-panel-assembly'), href: '' },
            ],
          },
        },
        {
          type: 'steps',
          content: {
            eyebrow: L('Process', 'กระบวนการ'),
            heading: L('How a job moves through the factory', 'เส้นทางของงานภายในโรงงาน'),
            intro: L('Every order follows the same documented sequence.', 'ทุกคำสั่งผลิตดำเนินตามลำดับขั้นที่กำหนดเป็นเอกสารเดียวกัน'),
            items: [
              { title: L('Design review', 'ทบทวนแบบ'), text: L('Drawings are checked for manufacturability, tolerances and materials.', 'ตรวจแบบด้านความเป็นไปได้ในการผลิต ค่าพิกัด และวัสดุ') },
              { title: L('Programming', 'เขียนโปรแกรม'), text: L('Laser, bending and machining programs are prepared and simulated.', 'จัดทำและจำลองโปรแกรมสำหรับเครื่องเลเซอร์ เครื่องพับ และเครื่องจักร CNC') },
              { title: L('Cutting & forming', 'ตัดและขึ้นรูป'), text: L('Sheets are cut on fibre lasers and formed on CNC press brakes.', 'ตัดแผ่นด้วยไฟเบอร์เลเซอร์และขึ้นรูปด้วยเครื่องพับ CNC') },
              { title: L('Machining', 'กลึงกัด'), text: L('Precision features are milled and turned on CNC centres.', 'กัดและกลึงตำแหน่งที่ต้องการความแม่นยำด้วยเครื่องจักร CNC') },
              { title: L('Welding & finishing', 'เชื่อมและทำผิวสำเร็จ'), text: L('Robotic and manual welding, then powder coating or polishing.', 'เชื่อมด้วยหุ่นยนต์และช่างเชื่อม แล้วพ่นสีฝุ่นหรือขัดผิว') },
              { title: L('Assembly & wiring', 'ประกอบและเดินสาย'), text: L('Mechanical assembly and electrical wiring to approved drawings.', 'ประกอบเชิงกลและเดินสายไฟฟ้าตามแบบที่อนุมัติ') },
              { title: L('Inspection & testing', 'ตรวจสอบและทดสอบ'), text: L('Final inspection, electrical tests and factory acceptance tests.', 'ตรวจขั้นสุดท้าย ทดสอบทางไฟฟ้า และทดสอบรับรองที่โรงงาน') },
              { title: L('Packing & delivery', 'บรรจุและจัดส่ง'), text: L('Protective packing, documentation and scheduled delivery.', 'บรรจุหีบห่อป้องกันความเสียหาย จัดทำเอกสาร และจัดส่งตามกำหนด') },
            ],
          },
        },
        {
          type: 'specTable',
          content: {
            eyebrow: L('Equipment', 'เครื่องจักรและอุปกรณ์'),
            heading: L('Key production equipment', 'เครื่องจักรหลักในการผลิต'),
            intro: L('Demonstration equipment list for a fictional company.', 'รายการเครื่องจักรสาธิตของบริษัทสมมติ'),
            items: [
              { label: L('Fibre laser cutting', 'ตัดไฟเบอร์เลเซอร์'), value: L('2 lines, 6 kW, 3000 × 1500 mm sheets', '2 ไลน์ 6 kW แผ่นขนาด 3000 × 1500 มม.'), note: L('Automatic loading', 'ป้อนแผ่นอัตโนมัติ') },
              { label: L('CNC press brakes', 'เครื่องพับ CNC'), value: L('4 machines, up to 220 t, 3 m bending length', '4 เครื่อง สูงสุด 220 ตัน ความยาวพับ 3 ม.'), note: L('Angle measurement', 'มีระบบวัดมุม') },
              { label: L('CNC machining', 'เครื่องจักรกลึงกัด CNC'), value: L('12 centres including 5-axis milling', '12 เครื่อง รวมเครื่องกัด 5 แกน'), note: L('', '') },
              { label: L('Welding', 'การเชื่อม'), value: L('2 robotic cells, MIG/MAG and TIG stations', 'เซลล์หุ่นยนต์ 2 เซลล์ และสถานีเชื่อม MIG/MAG และ TIG'), note: L('', '') },
              { label: L('Surface finishing', 'งานผิวสำเร็จ'), value: L('Powder coating line, stainless polishing', 'ไลน์พ่นสีฝุ่น และงานขัดผิวสแตนเลส'), note: L('', '') },
              { label: L('Panel assembly', 'งานประกอบตู้'), value: L('24 wiring stations, separate test bay', 'สถานีเดินสาย 24 จุด พร้อมพื้นที่ทดสอบแยก'), note: L('ESD-safe', 'ป้องกันไฟฟ้าสถิต') },
              { label: L('Inspection', 'การตรวจสอบ'), value: L('CMM, height gauges, insulation and dielectric testers', 'เครื่อง CMM เกจวัดความสูง เครื่องทดสอบฉนวนและความทนแรงดัน'), note: L('', '') },
            ],
          },
        },
        {
          type: 'textImage',
          content: {
            eyebrow: L('Capabilities', 'ความสามารถ'),
            heading: L('Automation where it improves consistency', 'ใช้ระบบอัตโนมัติในจุดที่ช่วยให้งานสม่ำเสมอ'),
            body: L(
              'Robotic welding cells handle repeat frames and skids, while skilled welders focus on stainless and low-volume work. The result is consistent weld quality with the flexibility to handle custom jobs.',
              'เซลล์เชื่อมหุ่นยนต์รับงานโครงและฐานที่ผลิตซ้ำ ขณะที่ช่างเชื่อมผู้ชำนาญมุ่งเน้นงานสแตนเลสและงานจำนวนน้อย ผลที่ได้คือคุณภาพงานเชื่อมที่สม่ำเสมอ พร้อมความยืดหยุ่นสำหรับงานสั่งทำ',
            ),
            image: ctx.img('s-robotic-welding'),
            imagePosition: 'left',
            bullets: [
              { text: L('Steel, stainless steel and aluminium', 'เหล็ก สแตนเลส และอะลูมิเนียม') },
              { text: L('Sheet thickness from 0.8 to 12 mm', 'ความหนาแผ่นตั้งแต่ 0.8 ถึง 12 มม.') },
              { text: L('Batch sizes from prototype to series', 'ขนาดล็อตตั้งแต่ต้นแบบจนถึงการผลิตจำนวนมาก') },
            ],
            linkLabel: L('', ''),
            linkHref: '',
          },
        },
        {
          type: 'textImage',
          content: {
            eyebrow: L('Quality inspection', 'การตรวจสอบคุณภาพ'),
            heading: L('Inspection built into every stage', 'การตรวจสอบที่อยู่ในทุกขั้นตอน'),
            body: L(
              'First-article inspection, in-process checks and final inspection are recorded against each order. Machined parts are measured on a coordinate measuring machine before release.',
              'การตรวจชิ้นงานแรก การตรวจระหว่างผลิต และการตรวจขั้นสุดท้าย ถูกบันทึกไว้กับทุกคำสั่งผลิต ชิ้นงานกลึงกัดจะถูกวัดด้วยเครื่องวัดพิกัด (CMM) ก่อนปล่อยงาน',
            ),
            image: ctx.img('s-quality-inspection'),
            imagePosition: 'right',
            bullets: [],
            linkLabel: L('Read about quality', 'อ่านเรื่องคุณภาพ'),
            linkHref: '/quality',
          },
        },
        {
          type: 'gallery',
          content: {
            eyebrow: L('Gallery', 'แกลเลอรี'),
            heading: L('Inside the factory', 'ภายในโรงงาน'),
            items: [
              { image: ctx.img('s-laser-cutting'), caption: L('Fibre laser cutting', 'การตัดไฟเบอร์เลเซอร์') },
              { image: ctx.img('s-laser-detail'), caption: L('Laser cutting head', 'หัวตัดเลเซอร์') },
              { image: ctx.img('s-press-brake'), caption: L('CNC bending', 'การพับ CNC') },
              { image: ctx.img('s-cnc-machining'), caption: L('Machining centres', 'เครื่องจักรกลึงกัด') },
              { image: ctx.img('s-robotic-welding'), caption: L('Robotic welding', 'การเชื่อมด้วยหุ่นยนต์') },
              { image: ctx.img('s-panel-assembly'), caption: L('Panel assembly', 'การประกอบตู้ควบคุม') },
              { image: ctx.img('s-automation-line'), caption: L('Automated line', 'ไลน์อัตโนมัติ') },
              { image: ctx.img('s-quality-detail'), caption: L('Dimensional inspection', 'การตรวจวัดขนาด') },
            ],
          },
        },
        contactCta(ctx),
      ],
    },

    /* ───────────── PRODUCTS (catalog page shell) ───────────── */
    {
      key: 'products',
      path: '/products',
      titleEn: 'Products',
      titleTh: 'สินค้า',
      descriptionEn: 'Browse electrical enclosures, control panels, precision metal components and industrial equipment. Search, filter by category and request information.',
      descriptionTh: 'เลือกดูตู้ไฟฟ้า ตู้ควบคุมอุตสาหกรรม ชิ้นส่วนโลหะความแม่นยำสูง และอุปกรณ์อุตสาหกรรม ค้นหา กรองตามหมวดหมู่ และขอข้อมูลเพิ่มเติม',
      ogImage: 'c-control-panels',
      sections: [
        {
          type: 'pageHeader',
          content: {
            eyebrow: L('Product catalogue', 'แคตตาล็อกสินค้า'),
            heading: L('Products', 'สินค้า'),
            intro: L(
              'Standard series that can be supplied as listed or adapted to your drawings. Every product page includes specifications and a direct inquiry form.',
              'สินค้ามาตรฐานที่สั่งได้ตามรายการหรือปรับตามแบบของคุณ ทุกหน้าสินค้ามีข้อมูลจำเพาะและแบบฟอร์มสอบถามโดยตรง',
            ),
            image: null,
          },
        },
        {
          type: 'cta',
          content: {
            eyebrow: L('Custom manufacturing', 'ผลิตตามสั่ง'),
            heading: L("Can't find exactly what you need?", 'ยังไม่พบสินค้าที่ตรงกับความต้องการ?'),
            text: L(
              'Most of our work is adapted or built to customer drawings. Tell us what you need and we will propose a solution.',
              'งานส่วนใหญ่ของเราเป็นงานปรับแต่งหรือผลิตตามแบบของลูกค้า บอกความต้องการของคุณ แล้วเราจะเสนอแนวทางที่เหมาะสม',
            ),
            buttonLabel: L('Request a custom solution', 'ขอข้อเสนอสำหรับงานสั่งทำ'),
            buttonHref: '/contact',
            image: ctx.img('s-engineering-design'),
          },
        },
      ],
    },

    /* ───────────── INDUSTRIES ───────────── */
    {
      key: 'industries',
      path: '/industries',
      titleEn: 'Industries & solutions',
      titleTh: 'อุตสาหกรรมและโซลูชัน',
      descriptionEn: 'Enclosures, control systems and equipment for food and beverage, water, energy, electronics, machine building and infrastructure projects.',
      descriptionTh: 'ตู้ ระบบควบคุม และอุปกรณ์สำหรับอุตสาหกรรมอาหารและเครื่องดื่ม น้ำ พลังงาน อิเล็กทรอนิกส์ ผู้สร้างเครื่องจักร และงานโครงสร้างพื้นฐาน',
      ogImage: 's-automation-line',
      sections: [
        {
          type: 'pageHeader',
          content: {
            eyebrow: L('Industries & solutions', 'อุตสาหกรรมและโซลูชัน'),
            heading: L('Solutions shaped by the environment they work in', 'โซลูชันที่ออกแบบตามสภาพแวดล้อมการใช้งานจริง'),
            intro: L(
              'Each industry places different demands on equipment: hygiene, uptime, safety or space. We adapt materials, protection and documentation to match.',
              'แต่ละอุตสาหกรรมมีความต้องการต่ออุปกรณ์แตกต่างกัน ทั้งด้านสุขอนามัย ความต่อเนื่องในการผลิต ความปลอดภัย หรือพื้นที่ติดตั้ง เราจึงปรับวัสดุ ระดับการป้องกัน และเอกสารให้เหมาะสม',
            ),
            image: ctx.img('s-automation-line'),
          },
        },
        {
          type: 'featureGrid',
          content: {
            eyebrow: L('Industries', 'อุตสาหกรรม'),
            heading: L('Where our products work', 'อุตสาหกรรมที่ใช้สินค้าของเรา'),
            intro: L('', ''),
            columns: '3',
            tone: 'light',
            items: [
              {
                title: L('Food & beverage', 'อาหารและเครื่องดื่ม'),
                text: L('Hygienic stainless enclosures, sloped roofs and wash-down rated control stations for processing and packing lines.', 'ตู้สแตนเลสสุขอนามัย หลังคาลาดเอียง และสถานีควบคุมที่ทนการฉีดล้าง สำหรับไลน์แปรรูปและบรรจุ'),
                image: ctx.img('s-project-food'),
                href: '/products/category/electrical-enclosures',
              },
              {
                title: L('Water & wastewater', 'น้ำประปาและน้ำเสีย'),
                text: L('Motor control centres, PLC panels and outdoor enclosures for pumping stations and treatment plants.', 'ตู้ควบคุมมอเตอร์ ตู้ PLC และตู้ภายนอกอาคาร สำหรับสถานีสูบน้ำและโรงบำบัด'),
                image: ctx.img('s-project-water'),
                href: '/products/category/industrial-control-panels',
              },
              {
                title: L('Energy & utilities', 'พลังงานและสาธารณูปโภค'),
                text: L('Floor-standing distribution cabinets, auxiliary panels and equipment skids for power and process plants.', 'ตู้จ่ายไฟตั้งพื้น ตู้ระบบเสริม และโครงฐานอุปกรณ์ สำหรับโรงไฟฟ้าและโรงงานกระบวนการ'),
                image: ctx.img('s-project-power'),
                href: '/products/category/electrical-enclosures',
              },
              {
                title: L('Electronics & automotive', 'อิเล็กทรอนิกส์และยานยนต์'),
                text: L('Conveyor modules, ESD workstations, operator consoles and fixtures for assembly lines.', 'โมดูลสายพาน โต๊ะทำงานป้องกันไฟฟ้าสถิต คอนโซลผู้ควบคุม และฟิกซ์เจอร์สำหรับไลน์ประกอบ'),
                image: ctx.img('s-automation-line'),
                href: '/products/category/industrial-equipment',
              },
              {
                title: L('Machine building', 'ผู้สร้างเครื่องจักร'),
                text: L('Build-to-print enclosures, machine panels and machined parts supplied on repeat schedules.', 'ตู้ ตู้ควบคุมเครื่องจักร และชิ้นงานกลึงกัดตามแบบ ส่งมอบตามรอบการผลิตซ้ำ'),
                image: ctx.img('s-cnc-machining'),
                href: '/products/category/precision-metal-components',
              },
              {
                title: L('Infrastructure & buildings', 'โครงสร้างพื้นฐานและอาคาร'),
                text: L('Distribution boards and control systems for building services, transport and public infrastructure.', 'ตู้จ่ายไฟและระบบควบคุมสำหรับงานระบบอาคาร งานคมนาคม และโครงสร้างพื้นฐานสาธารณะ'),
                image: ctx.img('s-factory-entrance'),
                href: '/products/category/industrial-control-panels',
              },
            ],
          },
        },
        {
          type: 'steps',
          content: {
            eyebrow: L('Solutions', 'โซลูชัน'),
            heading: L('How we engage on a project', 'ขั้นตอนการทำงานร่วมกับลูกค้า'),
            intro: L('', ''),
            items: [
              { title: L('Consult', 'ปรึกษา'), text: L('We review your environment, standards and constraints.', 'ทบทวนสภาพแวดล้อม มาตรฐาน และข้อจำกัดของคุณ') },
              { title: L('Engineer', 'ออกแบบวิศวกรรม'), text: L('We propose a design, materials and a test plan for approval.', 'เสนอแบบ วัสดุ และแผนการทดสอบเพื่อขออนุมัติ') },
              { title: L('Build', 'ผลิต'), text: L('Fabrication, machining and assembly in our own halls.', 'ผลิต กลึงกัด และประกอบในอาคารผลิตของเราเอง') },
              { title: L('Test', 'ทดสอบ'), text: L('Inspection and factory acceptance testing, witnessed if required.', 'ตรวจสอบและทดสอบรับรองที่โรงงาน พร้อมให้ลูกค้าร่วมเป็นสักขีพยาน') },
              { title: L('Support', 'ดูแลหลังการขาย'), text: L('Documentation, spare parts and support after delivery.', 'เอกสาร อะไหล่ และการสนับสนุนหลังการส่งมอบ') },
            ],
          },
        },
        {
          type: 'featuredProjects',
          content: {
            eyebrow: L('Case studies', 'กรณีศึกษา'),
            heading: L('Solutions in practice', 'ตัวอย่างโซลูชันจากงานจริง'),
            intro: L('Demonstration case studies.', 'กรณีศึกษาสาธิต'),
            projectIds: [ctx.proj('hygienic-enclosures-for-dairy-processing'), ctx.proj('distribution-cabinets-for-solar-substation'), ctx.proj('pumping-station-motor-control-upgrade')],
            linkLabel: L('View all projects', 'ดูผลงานทั้งหมด'),
          },
        },
        contactCta(ctx),
      ],
    },

    /* ───────────── QUALITY ───────────── */
    {
      key: 'quality',
      path: '/quality',
      titleEn: 'Quality',
      titleTh: 'คุณภาพ',
      descriptionEn: 'How AURELIX controls quality: inspection at every stage, dimensional measurement, factory acceptance testing and traceable documentation.',
      descriptionTh: 'แนวทางควบคุมคุณภาพของ AURELIX ตรวจสอบทุกขั้นตอน วัดขนาด ทดสอบรับรองที่โรงงาน และจัดทำเอกสารที่ตรวจสอบย้อนกลับได้',
      ogImage: 's-quality-inspection',
      sections: [
        {
          type: 'pageHeader',
          content: {
            eyebrow: L('Quality', 'คุณภาพ'),
            heading: L('Quality you can measure and trace', 'คุณภาพที่วัดผลได้และตรวจสอบย้อนกลับได้'),
            intro: L(
              'Our quality system covers every order from design review to delivery, with records our customers can audit.',
              'ระบบคุณภาพของเราครอบคลุมทุกคำสั่งผลิต ตั้งแต่การทบทวนแบบจนถึงการส่งมอบ พร้อมบันทึกที่ลูกค้าสามารถตรวจสอบได้',
            ),
            image: ctx.img('s-quality-inspection'),
          },
        },
        {
          type: 'intro',
          content: {
            eyebrow: L('Our approach', 'แนวทางของเรา'),
            heading: L('Prevent defects, then prove it', 'ป้องกันข้อบกพร่อง แล้วพิสูจน์ด้วยหลักฐาน'),
            body: L(
              'We focus on getting processes right before production starts: validated programs, first-article inspection and clear work instructions. Inspection then confirms the result and documents it.',
              'เรามุ่งให้กระบวนการถูกต้องตั้งแต่ก่อนเริ่มผลิต ทั้งการตรวจสอบความถูกต้องของโปรแกรม การตรวจชิ้นงานแรก และคู่มือการทำงานที่ชัดเจน จากนั้นการตรวจสอบจะยืนยันผลลัพธ์และบันทึกเป็นเอกสาร',
            ),
            facts: [],
            factsNote: L('', ''),
          },
        },
        {
          type: 'certifications',
          content: {
            eyebrow: L('Management systems', 'ระบบการจัดการ'),
            heading: L('Standards and certifications', 'มาตรฐานและการรับรอง'),
            intro: L('How certification information is presented on this website.', 'ตัวอย่างการนำเสนอข้อมูลการรับรองบนเว็บไซต์นี้'),
            note: L(
              'Demonstration content: AURELIX Industrial Systems is a fictional company and holds no certificates. The entries below are placeholders that show the layout only.',
              'เนื้อหาสาธิต: AURELIX Industrial Systems เป็นบริษัทสมมติและไม่ได้ถือใบรับรองใด ๆ รายการด้านล่างเป็นข้อมูลตัวอย่างเพื่อแสดงรูปแบบการจัดวางเท่านั้น',
            ),
            items: [
              { code: 'ISO 9001', title: L('Quality management system', 'ระบบการจัดการคุณภาพ'), text: L('Example scope: design and manufacture of enclosures, control panels and precision components.', 'ขอบเขตตัวอย่าง: การออกแบบและผลิตตู้ ตู้ควบคุม และชิ้นส่วนความแม่นยำสูง') },
              { code: 'ISO 14001', title: L('Environmental management system', 'ระบบการจัดการสิ่งแวดล้อม'), text: L('Example scope: manufacturing operations at the production campus.', 'ขอบเขตตัวอย่าง: การดำเนินงานผลิตในพื้นที่การผลิต') },
              { code: 'ISO 45001', title: L('Occupational health and safety', 'ระบบการจัดการอาชีวอนามัยและความปลอดภัย'), text: L('Example scope: all production and warehouse activities.', 'ขอบเขตตัวอย่าง: กิจกรรมการผลิตและคลังสินค้าทั้งหมด') },
              { code: 'IEC 61439', title: L('Low-voltage switchgear assemblies', 'ชุดประกอบสวิตช์เกียร์แรงดันต่ำ'), text: L('Example: panels designed following the principles of the standard; verification depends on each project.', 'ตัวอย่าง: ตู้ที่ออกแบบตามหลักการของมาตรฐาน การทวนสอบขึ้นกับแต่ละโครงการ') },
            ],
          },
        },
        {
          type: 'steps',
          content: {
            eyebrow: L('Inspection & testing', 'การตรวจสอบและทดสอบ'),
            heading: L('Five checkpoints for every order', 'จุดตรวจสอบ 5 จุดสำหรับทุกคำสั่งผลิต'),
            intro: L('', ''),
            items: [
              { title: L('Incoming inspection', 'ตรวจรับวัตถุดิบ'), text: L('Material certificates and dimensions of purchased parts are verified.', 'ตรวจใบรับรองวัสดุและขนาดของชิ้นส่วนที่จัดซื้อ') },
              { title: L('First-article inspection', 'ตรวจชิ้นงานแรก'), text: L('The first part of every batch is measured against the drawing.', 'วัดชิ้นงานแรกของทุกล็อตเทียบกับแบบ') },
              { title: L('In-process checks', 'ตรวจระหว่างผลิต'), text: L('Operators check critical features at defined intervals.', 'พนักงานตรวจตำแหน่งสำคัญตามช่วงเวลาที่กำหนด') },
              { title: L('Final inspection', 'ตรวจขั้นสุดท้าย'), text: L('Finish, labelling, completeness and packaging are verified.', 'ตรวจผิวสำเร็จ ป้ายกำกับ ความครบถ้วน และบรรจุภัณฑ์') },
              { title: L('Electrical testing', 'ทดสอบทางไฟฟ้า'), text: L('Insulation, dielectric and functional tests for every panel.', 'ทดสอบฉนวน ความทนแรงดัน และการทำงาน สำหรับตู้ทุกใบ') },
            ],
          },
        },
        {
          type: 'specTable',
          content: {
            eyebrow: L('Measurement', 'การวัด'),
            heading: L('Inspection and test equipment', 'เครื่องมือตรวจสอบและทดสอบ'),
            intro: L('Demonstration equipment list for a fictional company.', 'รายการเครื่องมือสาธิตของบริษัทสมมติ'),
            items: [
              { label: L('Coordinate measuring machine', 'เครื่องวัดพิกัด (CMM)'), value: L('Measuring volume 1000 × 700 × 600 mm', 'พื้นที่วัด 1000 × 700 × 600 มม.'), note: L('Temperature-controlled room', 'ห้องควบคุมอุณหภูมิ') },
              { label: L('Height gauges and hand tools', 'เกจวัดความสูงและเครื่องมือวัด'), value: L('Calibrated on a fixed schedule', 'สอบเทียบตามรอบที่กำหนด'), note: L('', '') },
              { label: L('Coating thickness gauge', 'เครื่องวัดความหนาสี'), value: L('Magnetic induction, 0–1500 µm', 'แบบเหนี่ยวนำแม่เหล็ก 0–1500 µm'), note: L('', '') },
              { label: L('Insulation resistance tester', 'เครื่องทดสอบความต้านทานฉนวน'), value: L('Up to 1000 V DC', 'สูงสุด 1000 V DC'), note: L('', '') },
              { label: L('Dielectric test set', 'ชุดทดสอบความทนแรงดัน'), value: L('Up to 5 kV AC', 'สูงสุด 5 kV AC'), note: L('', '') },
            ],
          },
        },
        {
          type: 'textImage',
          content: {
            eyebrow: L('Traceability', 'การตรวจสอบย้อนกลับ'),
            heading: L('Every delivery comes with its records', 'ทุกการส่งมอบมาพร้อมบันทึกของงาน'),
            body: L(
              'Material certificates, inspection reports and test records are linked to the order number marked on each product, so information can be found years later.',
              'ใบรับรองวัสดุ รายงานการตรวจสอบ และบันทึกผลการทดสอบ เชื่อมโยงกับหมายเลขคำสั่งผลิตที่มาร์กไว้บนสินค้าแต่ละชิ้น จึงค้นหาข้อมูลได้แม้ผ่านไปหลายปี',
            ),
            image: ctx.img('s-quality-detail'),
            imagePosition: 'left',
            bullets: [
              { text: L('Material certificates on request', 'ใบรับรองวัสดุเมื่อร้องขอ') },
              { text: L('CMM reports for critical dimensions', 'รายงาน CMM สำหรับขนาดสำคัญ') },
              { text: L('Signed FAT records for control panels', 'บันทึก FAT ที่ลงนามแล้วสำหรับตู้ควบคุม') },
            ],
            linkLabel: L('', ''),
            linkHref: '',
          },
        },
        contactCta(ctx, 's-quality-inspection'),
      ],
    },

    /* ───────────── PROJECTS (listing shell) ───────────── */
    {
      key: 'projects',
      path: '/projects',
      titleEn: 'Projects',
      titleTh: 'ผลงาน',
      descriptionEn: 'Case studies of enclosures, control panels and equipment delivered for water, food, energy and manufacturing customers (demonstration content).',
      descriptionTh: 'กรณีศึกษางานตู้ ตู้ควบคุม และอุปกรณ์ที่ส่งมอบให้ลูกค้าในอุตสาหกรรมน้ำ อาหาร พลังงาน และการผลิต (เนื้อหาสาธิต)',
      ogImage: 's-project-power',
      sections: [
        {
          type: 'pageHeader',
          content: {
            eyebrow: L('Projects', 'ผลงาน'),
            heading: L('Engineering work in the field', 'ผลงานวิศวกรรมจากหน้างานจริง'),
            intro: L(
              'Selected case studies describing the challenge, our solution and the result. These are demonstration projects for a fictional company.',
              'กรณีศึกษาคัดสรรที่อธิบายโจทย์ โซลูชันของเรา และผลลัพธ์ ทั้งหมดเป็นโครงการสาธิตของบริษัทสมมติ',
            ),
            image: ctx.img('s-project-power'),
          },
        },
        contactCta(ctx),
      ],
    },

    /* ───────────── NEWS (listing shell) ───────────── */
    {
      key: 'news',
      path: '/news',
      titleEn: 'News',
      titleTh: 'ข่าวสาร',
      descriptionEn: 'Company news, engineering insights and events from AURELIX Industrial Systems.',
      descriptionTh: 'ข่าวบริษัท สาระวิศวกรรม และกิจกรรมจาก AURELIX Industrial Systems',
      ogImage: 's-panel-assembly',
      sections: [
        {
          type: 'pageHeader',
          content: {
            eyebrow: L('News & insights', 'ข่าวสารและบทความ'),
            heading: L('News', 'ข่าวสาร'),
            intro: L('Updates from our factory and practical articles from our engineers.', 'ข่าวสารจากโรงงานของเรา และบทความเชิงปฏิบัติจากวิศวกรของเรา'),
            image: null,
          },
        },
      ],
    },

    /* ───────────── CONTACT ───────────── */
    {
      key: 'contact',
      path: '/contact',
      titleEn: 'Contact',
      titleTh: 'ติดต่อเรา',
      descriptionEn: 'Contact AURELIX Industrial Systems. Send an inquiry to our sales, engineering or quality teams.',
      descriptionTh: 'ติดต่อ AURELIX Industrial Systems ส่งคำถามถึงทีมขาย ทีมวิศวกรรม หรือทีมคุณภาพของเรา',
      ogImage: 's-factory-entrance',
      sections: [
        {
          type: 'pageHeader',
          content: {
            eyebrow: L('Contact', 'ติดต่อเรา'),
            heading: L("Let's talk about your project", 'มาคุยเรื่องโครงการของคุณกัน'),
            intro: L(
              'Send us an inquiry and it will reach the right team. For product questions, you can also use the form on each product page.',
              'ส่งคำถามมาถึงเรา แล้วคำถามจะถูกส่งต่อไปยังทีมที่เกี่ยวข้อง หากเป็นคำถามเกี่ยวกับสินค้า สามารถใช้แบบฟอร์มในหน้าสินค้าแต่ละรายการได้เช่นกัน',
            ),
            image: null,
          },
        },
        {
          type: 'contactForm',
          content: {
            eyebrow: L('Inquiry form', 'แบบฟอร์มสอบถาม'),
            heading: L('Send an inquiry', 'ส่งคำถามถึงเรา'),
            intro: L(
              'Fields marked with an asterisk (*) are required. Your inquiry is stored securely and reviewed by our team.',
              'ช่องที่มีเครื่องหมายดอกจัน (*) จำเป็นต้องกรอก คำถามของคุณจะถูกจัดเก็บอย่างปลอดภัยและพิจารณาโดยทีมงานของเรา',
            ),
          },
        },
        {
          type: 'departments',
          content: {
            eyebrow: L('Departments', 'แผนกต่าง ๆ'),
            heading: L('Reach the right team', 'ติดต่อทีมที่เกี่ยวข้อง'),
            note: L('Demonstration contact details: these addresses and numbers are not in service.', 'ข้อมูลติดต่อสาธิต: อีเมลและหมายเลขเหล่านี้ไม่ได้เปิดใช้งานจริง'),
            items: [
              { name: L('Sales', 'ฝ่ายขาย'), text: L('Quotations, lead times and catalogue products.', 'ใบเสนอราคา ระยะเวลาผลิต และสินค้าในแคตตาล็อก'), email: 'sales@aurelix.example', phone: '+66 2 000 0001' },
              { name: L('Engineering', 'ฝ่ายวิศวกรรม'), text: L('Drawings, custom designs and technical questions.', 'แบบ งานออกแบบเฉพาะ และคำถามทางเทคนิค'), email: 'engineering@aurelix.example', phone: '+66 2 000 0002' },
              { name: L('Quality', 'ฝ่ายคุณภาพ'), text: L('Certificates, inspection reports and audits.', 'ใบรับรอง รายงานการตรวจสอบ และการตรวจประเมิน'), email: 'quality@aurelix.example', phone: '+66 2 000 0003' },
              { name: L('Media & partnerships', 'สื่อและความร่วมมือ'), text: L('Press, events and partnership requests.', 'สื่อมวลชน กิจกรรม และคำขอความร่วมมือ'), email: 'media@aurelix.example', phone: '' },
            ],
          },
        },
      ],
    },

    /* ───────────── PRIVACY ───────────── */
    {
      key: 'privacy',
      path: '/privacy',
      titleEn: 'Privacy notice',
      titleTh: 'ประกาศความเป็นส่วนตัว',
      descriptionEn: 'How this demonstration website collects and uses personal data submitted through its inquiry forms.',
      descriptionTh: 'วิธีที่เว็บไซต์สาธิตนี้เก็บรวบรวมและใช้ข้อมูลส่วนบุคคลที่ส่งผ่านแบบฟอร์มสอบถาม',
      sections: [
        {
          type: 'pageHeader',
          content: { eyebrow: L('Legal', 'กฎหมาย'), heading: L('Privacy notice', 'ประกาศความเป็นส่วนตัว'), intro: L('Sample privacy notice for a demonstration website.', 'ตัวอย่างประกาศความเป็นส่วนตัวสำหรับเว็บไซต์สาธิต'), image: null },
        },
        {
          type: 'richText',
          content: {
            eyebrow: L('', ''),
            heading: L('', ''),
            body: L(
              `> This is sample text for a demonstration website of a fictional company. It is not legal advice and must be reviewed by a qualified professional before real use.

## What we collect

When you send an inquiry we store the information you enter: your name, company, email address, phone number, country, the department you select, your subject and message, and, on product pages, the product you asked about. We also store the language of the page, the page address and the time of submission.

To protect the form against abuse we keep a one-way, keyed hash of your IP address and your browser's user-agent string. The hash cannot be turned back into your IP address.

## Why we use it

We use this information only to answer your inquiry and to keep a record of our correspondence. We do not use it for advertising and we do not sell it.

## Cookies

The public website does not use tracking or advertising cookies. A single, strictly necessary session cookie is set only when staff sign in to the administration area.

## Retention

Inquiries are kept for as long as needed to handle the request and for a reasonable period afterwards. You may ask us to correct or delete your data at any time.

## Contact

Questions about this notice can be sent through the [contact form](/contact).`,
              `> ข้อความนี้เป็นตัวอย่างสำหรับเว็บไซต์สาธิตของบริษัทสมมติ ไม่ใช่คำแนะนำทางกฎหมาย และต้องได้รับการตรวจสอบโดยผู้เชี่ยวชาญก่อนนำไปใช้จริง

## ข้อมูลที่เราเก็บรวบรวม

เมื่อคุณส่งคำถาม เราจะจัดเก็บข้อมูลที่คุณกรอก ได้แก่ ชื่อ บริษัท อีเมล หมายเลขโทรศัพท์ ประเทศ แผนกที่เลือก หัวข้อและข้อความ และในหน้าสินค้าจะรวมถึงสินค้าที่คุณสอบถาม นอกจากนี้เรายังจัดเก็บภาษาของหน้าเว็บ ที่อยู่หน้าเว็บ และเวลาที่ส่ง

เพื่อป้องกันการใช้แบบฟอร์มในทางที่ผิด เราเก็บค่าแฮชทางเดียวแบบใช้กุญแจของที่อยู่ IP และข้อมูล user-agent ของเบราว์เซอร์ ค่าแฮชนี้ไม่สามารถแปลงกลับเป็นที่อยู่ IP ของคุณได้

## วัตถุประสงค์การใช้ข้อมูล

เราใช้ข้อมูลนี้เพื่อตอบคำถามของคุณและเก็บบันทึกการติดต่อเท่านั้น เราไม่ใช้ข้อมูลเพื่อการโฆษณาและไม่ขายข้อมูล

## คุกกี้

เว็บไซต์สาธารณะไม่ใช้คุกกี้ติดตามหรือคุกกี้โฆษณา มีเพียงคุกกี้เซสชันที่จำเป็นอย่างยิ่งหนึ่งรายการ ซึ่งตั้งค่าเฉพาะเมื่อเจ้าหน้าที่เข้าสู่ระบบหลังบ้าน

## ระยะเวลาการเก็บรักษา

เราเก็บคำถามไว้เท่าที่จำเป็นต่อการดำเนินการตามคำขอ และอีกระยะเวลาหนึ่งที่สมเหตุสมผลหลังจากนั้น คุณสามารถขอให้แก้ไขหรือลบข้อมูลของคุณได้ทุกเมื่อ

## ติดต่อ

หากมีคำถามเกี่ยวกับประกาศนี้ สามารถส่งผ่าน[แบบฟอร์มติดต่อ](/contact)`,
            ),
          },
        },
      ],
    },

    /* ───────────── TERMS ───────────── */
    {
      key: 'terms',
      path: '/terms',
      titleEn: 'Terms of use',
      titleTh: 'ข้อกำหนดการใช้งาน',
      descriptionEn: 'Terms of use for this demonstration website of a fictional company: no offer to sell, computer-generated images, acceptable use and changes.',
      descriptionTh: 'ข้อกำหนดการใช้งานเว็บไซต์สาธิตของบริษัทสมมติ ได้แก่ การไม่เป็นข้อเสนอขาย ภาพที่สร้างด้วยคอมพิวเตอร์ การใช้งานที่เหมาะสม และการเปลี่ยนแปลง',
      sections: [
        {
          type: 'pageHeader',
          content: { eyebrow: L('Legal', 'กฎหมาย'), heading: L('Terms of use', 'ข้อกำหนดการใช้งาน'), intro: L('Sample terms for a demonstration website.', 'ตัวอย่างข้อกำหนดสำหรับเว็บไซต์สาธิต'), image: null },
        },
        {
          type: 'richText',
          content: {
            eyebrow: L('', ''),
            heading: L('', ''),
            body: L(
              `> This is sample text for a demonstration website of a fictional company. It is not legal advice.

## About this website

AURELIX Industrial Systems is a fictional company. This website demonstrates a corporate website and content management system. Product information, specifications, figures, certificates, projects, news and contact details are sample content and must not be relied on.

## No offer

Nothing on this website is an offer to sell. Specifications are illustrative and are not product data.

## Images

All images on this website are computer-generated illustrations.

## Acceptable use

Do not attempt to disrupt the website, to access areas that require authorisation, or to submit unlawful or abusive content through the forms.

## Changes

These terms may be updated at any time. The version published on this page applies.`,
              `> ข้อความนี้เป็นตัวอย่างสำหรับเว็บไซต์สาธิตของบริษัทสมมติ ไม่ใช่คำแนะนำทางกฎหมาย

## เกี่ยวกับเว็บไซต์นี้

AURELIX Industrial Systems เป็นบริษัทสมมติ เว็บไซต์นี้ใช้สาธิตเว็บไซต์องค์กรและระบบจัดการเนื้อหา ข้อมูลสินค้า ข้อมูลจำเพาะ ตัวเลข ใบรับรอง โครงการ ข่าว และข้อมูลติดต่อ เป็นเนื้อหาตัวอย่างและไม่ควรนำไปอ้างอิง

## ไม่ใช่ข้อเสนอขาย

ข้อมูลบนเว็บไซต์นี้ไม่ใช่ข้อเสนอขายสินค้า ข้อมูลจำเพาะมีไว้เพื่อการอธิบายเท่านั้น ไม่ใช่ข้อมูลผลิตภัณฑ์จริง

## รูปภาพ

รูปภาพทั้งหมดบนเว็บไซต์นี้เป็นภาพประกอบที่สร้างด้วยคอมพิวเตอร์

## การใช้งานที่เหมาะสม

ห้ามพยายามรบกวนการทำงานของเว็บไซต์ เข้าถึงพื้นที่ที่ต้องได้รับอนุญาต หรือส่งเนื้อหาที่ผิดกฎหมายหรือไม่เหมาะสมผ่านแบบฟอร์ม

## การเปลี่ยนแปลง

ข้อกำหนดนี้อาจได้รับการปรับปรุงได้ตลอดเวลา โดยให้ใช้ฉบับที่เผยแพร่บนหน้านี้`,
            ),
          },
        },
      ],
    },
  ]
}
