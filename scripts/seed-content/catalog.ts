/* Demonstration catalog for the fictional company AURELIX Industrial Systems. */

export type SeedSpec = [labelEn: string, labelTh: string, valueEn: string, valueTh?: string]

export type SeedProduct = {
  sku: string
  slug: string
  category: string
  image: string
  nameEn: string
  nameTh: string
  summaryEn: string
  summaryTh: string
  descriptionEn: string
  descriptionTh: string
  applicationsEn: string[]
  applicationsTh: string[]
  specs: SeedSpec[]
  related: string[]
  datasheet?: boolean
}

export const CATEGORIES = [
  {
    slug: 'electrical-enclosures',
    image: 'c-enclosures',
    nameEn: 'Electrical Enclosures',
    nameTh: 'ตู้ไฟฟ้าและตู้ครอบอุปกรณ์',
    descriptionEn:
      'Wall-mount, stainless and floor-standing enclosures that protect electrical and electronic equipment in demanding industrial environments.',
    descriptionTh: 'ตู้ไฟฟ้าแบบติดผนัง ตู้สแตนเลส และตู้ตั้งพื้น สำหรับปกป้องอุปกรณ์ไฟฟ้าและอิเล็กทรอนิกส์ในสภาพแวดล้อมอุตสาหกรรมที่มีความต้องการสูง',
  },
  {
    slug: 'industrial-control-panels',
    image: 'c-control-panels',
    nameEn: 'Industrial Control Panels',
    nameTh: 'ตู้ควบคุมอุตสาหกรรม',
    descriptionEn: 'Engineered and fully wired PLC panels, motor control centers and operator consoles, factory-tested before delivery.',
    descriptionTh: 'ตู้ควบคุม PLC ตู้ควบคุมมอเตอร์ (MCC) และคอนโซลผู้ควบคุม ที่ออกแบบ เดินสาย และทดสอบครบถ้วนก่อนส่งมอบ',
  },
  {
    slug: 'precision-metal-components',
    image: 'c-components',
    nameEn: 'Precision Metal Components',
    nameTh: 'ชิ้นส่วนโลหะความแม่นยำสูง',
    descriptionEn: 'CNC-machined, laser-cut and turned parts produced to drawing, with dimensional inspection reports on request.',
    descriptionTh: 'ชิ้นส่วนกลึง กัด CNC และตัดเลเซอร์ ผลิตตามแบบ พร้อมรายงานการตรวจวัดขนาดเมื่อร้องขอ',
  },
  {
    slug: 'industrial-equipment',
    image: 'c-equipment',
    nameEn: 'Industrial Equipment',
    nameTh: 'อุปกรณ์อุตสาหกรรม',
    descriptionEn: 'Conveyor modules, assembly workstations and equipment frames that integrate into new and existing production lines.',
    descriptionTh: 'โมดูลสายพานลำเลียง โต๊ะประกอบชิ้นงาน และโครงฐานอุปกรณ์ ที่ติดตั้งร่วมกับไลน์การผลิตใหม่และไลน์เดิมได้',
  },
]

export const PRODUCTS: SeedProduct[] = [
  {
    sku: 'AX-WM-0608',
    slug: 'ax-wm-wall-mount-steel-enclosure',
    category: 'electrical-enclosures',
    image: 'p-wall-enclosure',
    nameEn: 'AX-WM Wall-Mount Steel Enclosure',
    nameTh: 'ตู้เหล็กติดผนัง AX-WM',
    summaryEn: 'Powder-coated steel enclosure with IP66 protection for control and distribution equipment.',
    summaryTh: 'ตู้เหล็กพ่นสีฝุ่น ระดับการป้องกัน IP66 สำหรับอุปกรณ์ควบคุมและจ่ายไฟ',
    descriptionEn: `The AX-WM is a general-purpose wall-mount enclosure for control gear, terminals and distribution equipment.

**Built for the plant floor**

- Continuous foamed-in-place PU gasket for consistent sealing
- Removable galvanized mounting plate (2.5 mm) with captive fixings
- Bottom gland plate for straightforward cable entry
- Door reversible on site; hinges open to 120°

Every enclosure is inspected for coating thickness and door alignment before packing.`,
    descriptionTh: `AX-WM เป็นตู้ติดผนังอเนกประสงค์สำหรับอุปกรณ์ควบคุม เทอร์มินัล และอุปกรณ์จ่ายไฟ

**ออกแบบสำหรับหน้างานโรงงาน**

- ซีลยาง PU แบบฉีดขึ้นรูปต่อเนื่อง ให้การกันซึมสม่ำเสมอ
- แผ่นติดตั้งอุปกรณ์ชุบกัลวาไนซ์ (2.5 มม.) ถอดออกได้
- แผ่นปิดด้านล่างสำหรับเดินสายเข้า-ออกได้สะดวก
- สลับทิศการเปิดประตูได้ที่หน้างาน บานพับเปิดได้ 120°

ตู้ทุกใบผ่านการตรวจความหนาสีและความเที่ยงของประตูก่อนบรรจุ`,
    applicationsEn: ['Machine control and automation', 'Power distribution', 'Instrumentation and terminal boxes', 'Building services and HVAC control'],
    applicationsTh: ['ระบบควบคุมเครื่องจักรและระบบอัตโนมัติ', 'ระบบจ่ายไฟฟ้า', 'กล่องเครื่องมือวัดและเทอร์มินัล', 'ระบบควบคุมงานอาคารและระบบปรับอากาศ'],
    specs: [
      ['Dimensions (W × H × D)', 'ขนาด (กว้าง × สูง × ลึก)', '600 × 800 × 250 mm', '600 × 800 × 250 มม.'],
      ['Material', 'วัสดุ', 'Cold-rolled steel, 1.5 mm', 'เหล็กรีดเย็น หนา 1.5 มม.'],
      ['Finish', 'ผิวสำเร็จ', 'Textured powder coat, RAL 7035', 'พ่นสีฝุ่นผิวทราย RAL 7035'],
      ['Degree of protection', 'ระดับการป้องกัน', 'IP66 (IEC 60529)'],
      ['Impact resistance', 'ความทนแรงกระแทก', 'IK10 (IEC 62262)'],
      ['Mounting plate', 'แผ่นติดตั้งอุปกรณ์', 'Galvanized steel, 2.5 mm', 'เหล็กกัลวาไนซ์ หนา 2.5 มม.'],
      ['Locking', 'ระบบล็อก', 'Double-bar insert, optional 3-point', 'ล็อกแบบ Double-bar หรือแบบ 3 จุด (เลือกเพิ่ม)'],
    ],
    related: ['AX-SS-0507', 'AX-FS-1220', 'AX-CP-0810'],
    datasheet: true,
  },
  {
    sku: 'AX-SS-0507',
    slug: 'ax-ss-hygienic-stainless-enclosure',
    category: 'electrical-enclosures',
    image: 'p-stainless-enclosure',
    nameEn: 'AX-SS Hygienic Stainless Enclosure',
    nameTh: 'ตู้สแตนเลสสำหรับงานสุขอนามัย AX-SS',
    summaryEn: 'AISI 316L stainless enclosure with sloped roof and IP69K protection for wash-down areas.',
    summaryTh: 'ตู้สแตนเลส AISI 316L หลังคาลาดเอียง ระดับการป้องกัน IP69K สำหรับพื้นที่ล้างทำความสะอาด',
    descriptionEn: `Designed for food, beverage and pharmaceutical plants where equipment is cleaned with high-pressure water and detergents.

- 9° sloped roof prevents standing water and dirt deposits
- Brushed finish (Ra ≤ 0.8 µm) with radiused internal corners
- Food-grade silicone gasket, concealed hinges
- Blue detectable gasket available on request`,
    descriptionTh: `ออกแบบสำหรับโรงงานอาหาร เครื่องดื่ม และยา ที่ต้องทำความสะอาดอุปกรณ์ด้วยน้ำแรงดันสูงและสารทำความสะอาด

- หลังคาลาดเอียง 9° ป้องกันน้ำขังและคราบสกปรกสะสม
- ผิวขัดลาย (Ra ≤ 0.8 µm) มุมด้านในโค้งมน
- ซีลซิลิโคนเกรดอาหาร บานพับซ่อน
- มีซีลสีฟ้าแบบตรวจจับได้ (detectable) ให้เลือกเพิ่ม`,
    applicationsEn: ['Food and beverage processing', 'Dairy and meat plants', 'Pharmaceutical clean areas', 'Outdoor and coastal installations'],
    applicationsTh: ['อุตสาหกรรมแปรรูปอาหารและเครื่องดื่ม', 'โรงงานนมและเนื้อสัตว์', 'พื้นที่สะอาดในอุตสาหกรรมยา', 'การติดตั้งภายนอกอาคารและพื้นที่ชายฝั่ง'],
    specs: [
      ['Dimensions (W × H × D)', 'ขนาด (กว้าง × สูง × ลึก)', '500 × 700 × 250 mm', '500 × 700 × 250 มม.'],
      ['Material', 'วัสดุ', 'Stainless steel AISI 316L, 1.5 mm', 'สแตนเลส AISI 316L หนา 1.5 มม.'],
      ['Surface finish', 'ผิวสำเร็จ', 'Brushed, Ra ≤ 0.8 µm', 'ขัดลาย Ra ≤ 0.8 µm'],
      ['Degree of protection', 'ระดับการป้องกัน', 'IP66 / IP69K'],
      ['Roof', 'หลังคา', 'Sloped 9°', 'ลาดเอียง 9°'],
      ['Gasket', 'ซีล', 'Food-grade silicone', 'ซิลิโคนเกรดอาหาร'],
    ],
    related: ['AX-WM-0608', 'AX-CV-2406'],
    datasheet: true,
  },
  {
    sku: 'AX-FS-1220',
    slug: 'ax-fs-modular-floor-standing-cabinet',
    category: 'electrical-enclosures',
    image: 'p-floor-cabinet',
    nameEn: 'AX-FS Modular Floor-Standing Cabinet',
    nameTh: 'ตู้ตั้งพื้นแบบโมดูลาร์ AX-FS',
    summaryEn: 'Baying cabinet system with 16-fold frame profile for large control and switchgear assemblies.',
    summaryTh: 'ระบบตู้ตั้งพื้นต่อเรียงได้ โครงพับ 16 ทบ สำหรับงานตู้ควบคุมและสวิตช์เกียร์ขนาดใหญ่',
    descriptionEn: `A modular cabinet platform that can be bayed side by side to build complete control lines.

- 16-fold frame profile on a 25 mm pitch for flexible interior installation
- Double doors with swing handles and 3-point locking
- 100 mm plinth with removable trim panels for cable entry
- Roof and side panels removable for installation access`,
    descriptionTh: `แพลตฟอร์มตู้แบบโมดูลาร์ ต่อเรียงข้างกันเพื่อสร้างไลน์ตู้ควบคุมได้ทั้งชุด

- โครงพับ 16 ทบ ระยะรู 25 มม. ติดตั้งอุปกรณ์ภายในได้ยืดหยุ่น
- ประตูคู่พร้อมมือจับแบบสวิง และระบบล็อก 3 จุด
- ฐานสูง 100 มม. พร้อมแผ่นปิดถอดได้สำหรับเดินสาย
- ถอดหลังคาและแผ่นข้างได้เพื่อความสะดวกในการติดตั้ง`,
    applicationsEn: ['Main and sub-distribution boards', 'Large PLC and drive systems', 'Process control rooms', 'Infrastructure and utilities'],
    applicationsTh: ['ตู้จ่ายไฟหลักและตู้จ่ายไฟย่อย', 'ระบบ PLC และอินเวอร์เตอร์ขนาดใหญ่', 'ห้องควบคุมกระบวนการผลิต', 'งานโครงสร้างพื้นฐานและสาธารณูปโภค'],
    specs: [
      ['Dimensions (W × H × D)', 'ขนาด (กว้าง × สูง × ลึก)', '1200 × 2000 × 500 mm', '1200 × 2000 × 500 มม.'],
      ['Frame', 'โครงตู้', '16-fold profile, 25 mm pitch', 'โครงพับ 16 ทบ ระยะรู 25 มม.'],
      ['Degree of protection', 'ระดับการป้องกัน', 'IP55'],
      ['Static load capacity', 'รับน้ำหนักสถิต', '1,000 kg', '1,000 กก.'],
      ['Plinth', 'ฐานตู้', '100 mm, removable trim panels', '100 มม. แผ่นปิดถอดได้'],
      ['Finish', 'ผิวสำเร็จ', 'Powder coat RAL 7035, plinth RAL 9005', 'พ่นสีฝุ่น RAL 7035 ฐาน RAL 9005'],
    ],
    related: ['AX-MCC-3S', 'AX-WM-0608'],
  },
  {
    sku: 'AX-CP-0810',
    slug: 'ax-cp-plc-control-panel',
    category: 'industrial-control-panels',
    image: 'p-control-panel',
    nameEn: 'AX-CP PLC Control Panel',
    nameTh: 'ตู้ควบคุม PLC AX-CP',
    summaryEn: 'Custom-engineered PLC panel, wired and factory-tested to your schematics and I/O list.',
    summaryTh: 'ตู้ควบคุม PLC ออกแบบเฉพาะงาน เดินสายและทดสอบที่โรงงานตามแบบวงจรและรายการ I/O ของลูกค้า',
    descriptionEn: `AX-CP panels are built to order around the PLC platform and components you specify.

**What is included**

1. Electrical design review and panel layout
2. Component procurement with full traceability
3. Wiring with ferrules, printed wire markers and labelled terminals
4. Factory acceptance test (FAT) with a documented test report

Panels are designed following IEC 61439 principles. Final certification depends on the project scope.`,
    descriptionTh: `ตู้ AX-CP ผลิตตามสั่งโดยใช้แพลตฟอร์ม PLC และอุปกรณ์ที่ลูกค้ากำหนด

**สิ่งที่รวมอยู่ในงาน**

1. ทบทวนแบบไฟฟ้าและจัดวางอุปกรณ์ภายในตู้
2. จัดซื้ออุปกรณ์พร้อมการตรวจสอบย้อนกลับได้ครบถ้วน
3. เดินสายพร้อมหางปลา ปลอกมาร์กสาย และเทอร์มินัลติดป้ายชัดเจน
4. ทดสอบรับรองที่โรงงาน (FAT) พร้อมรายงานผลการทดสอบ

ออกแบบตามหลักการของมาตรฐาน IEC 61439 การรับรองขั้นสุดท้ายขึ้นอยู่กับขอบเขตของแต่ละโครงการ`,
    applicationsEn: ['Machine and process automation', 'Packaging and material handling lines', 'Water and wastewater pumping stations', 'Retrofit of legacy relay panels'],
    applicationsTh: ['ระบบอัตโนมัติของเครื่องจักรและกระบวนการผลิต', 'ไลน์บรรจุภัณฑ์และขนถ่ายวัสดุ', 'สถานีสูบน้ำดีและน้ำเสีย', 'ปรับปรุงตู้รีเลย์รุ่นเก่า'],
    specs: [
      ['Typical size (W × H × D)', 'ขนาดทั่วไป (กว้าง × สูง × ลึก)', '800 × 1000 × 300 mm', '800 × 1000 × 300 มม.'],
      ['Rated operational voltage', 'แรงดันใช้งาน', '400 V AC, 3-phase, 50 Hz', '400 V AC 3 เฟส 50 Hz'],
      ['Control voltage', 'แรงดันควบคุม', '24 V DC'],
      ['Short-circuit rating', 'พิกัดกระแสลัดวงจร', 'Up to 25 kA (project-specific)', 'สูงสุด 25 kA (ขึ้นกับโครงการ)'],
      ['PLC platform', 'แพลตฟอร์ม PLC', 'Customer-specified', 'ตามที่ลูกค้ากำหนด'],
      ['Testing', 'การทดสอบ', 'FAT incl. insulation and I/O check', 'FAT รวมการทดสอบฉนวนและตรวจ I/O'],
    ],
    related: ['AX-OP-1000', 'AX-MCC-3S', 'AX-WM-0608'],
    datasheet: true,
  },
  {
    sku: 'AX-MCC-3S',
    slug: 'ax-mcc-motor-control-center',
    category: 'industrial-control-panels',
    image: 'p-mcc',
    nameEn: 'AX-MCC Motor Control Center',
    nameTh: 'ตู้ควบคุมมอเตอร์ AX-MCC',
    summaryEn: 'Withdrawable-drawer MCC for centralised control and protection of motors and drives.',
    summaryTh: 'ตู้ MCC แบบลิ้นชักถอดได้ สำหรับควบคุมและป้องกันมอเตอร์และไดรฟ์จากจุดเดียว',
    descriptionEn: `Group motor starters, drives and feeders in one serviceable line-up.

- Withdrawable functional units for fast replacement without shutting down the line
- Internal separation up to Form 4b
- Horizontal main busbar, vertical distribution bars per section
- Status indication and padlockable isolators on every drawer`,
    descriptionTh: `รวมชุดสตาร์ทมอเตอร์ ไดรฟ์ และวงจรป้อนไว้ในตู้เดียวที่ซ่อมบำรุงง่าย

- ชุดลิ้นชักแบบถอดได้ เปลี่ยนได้รวดเร็วโดยไม่ต้องหยุดทั้งไลน์
- แบ่งช่องภายในได้ถึง Form 4b
- บัสบาร์หลักแนวนอน และบัสบาร์จ่ายแนวตั้งในแต่ละเซกชัน
- ไฟแสดงสถานะและสวิตช์ตัดวงจรที่ล็อกกุญแจได้ทุกลิ้นชัก`,
    applicationsEn: ['Water treatment and pumping', 'Cement, mining and bulk handling', 'HVAC central plants', 'Process industries'],
    applicationsTh: ['ระบบบำบัดและสูบจ่ายน้ำ', 'อุตสาหกรรมซีเมนต์ เหมืองแร่ และขนถ่ายวัสดุ', 'ระบบปรับอากาศส่วนกลาง', 'อุตสาหกรรมกระบวนการผลิต'],
    specs: [
      ['Sections', 'จำนวนเซกชัน', '3 (extendable)', '3 (ต่อขยายได้)'],
      ['Section size (W × H × D)', 'ขนาดต่อเซกชัน', '600 × 2200 × 600 mm', '600 × 2200 × 600 มม.'],
      ['Main busbar rating', 'พิกัดบัสบาร์หลัก', 'Up to 4000 A', 'สูงสุด 4000 A'],
      ['Internal separation', 'การแบ่งช่องภายใน', 'Form 3b / 4b'],
      ['Degree of protection', 'ระดับการป้องกัน', 'IP42 – IP54'],
      ['Functional units', 'ชุดฟังก์ชัน', 'Withdrawable drawers', 'ลิ้นชักแบบถอดได้'],
    ],
    related: ['AX-CP-0810', 'AX-FS-1220'],
  },
  {
    sku: 'AX-OP-1000',
    slug: 'ax-op-operator-console',
    category: 'industrial-control-panels',
    image: 'p-operator-console',
    nameEn: 'AX-OP Operator Console',
    nameTh: 'คอนโซลผู้ควบคุม AX-OP',
    summaryEn: 'Ergonomic sloped-desk console with HMI mounting, emergency stop and command devices.',
    summaryTh: 'คอนโซลโต๊ะลาดเอียงตามหลักสรีรศาสตร์ พร้อมที่ติดตั้งจอ HMI ปุ่มหยุดฉุกเฉิน และอุปกรณ์สั่งการ',
    descriptionEn: `A compact operator station for production lines and control rooms.

- 20° sloped desk with pre-punched cut-outs for 22 mm command devices
- Rear housing for 15.6" HMI panels
- Stack light and emergency stop wired to a numbered terminal strip
- Graphite powder coat with brushed aluminium trim`,
    descriptionTh: `สถานีผู้ควบคุมขนาดกะทัดรัดสำหรับไลน์การผลิตและห้องควบคุม

- โต๊ะลาดเอียง 20° เจาะรูสำหรับอุปกรณ์สั่งการขนาด 22 มม.
- ช่องด้านหลังสำหรับติดตั้งจอ HMI ขนาด 15.6 นิ้ว
- ไฟสัญญาณแบบชั้นและปุ่มหยุดฉุกเฉิน ต่อสายเข้าเทอร์มินัลที่มีหมายเลขกำกับ
- พ่นสีฝุ่นสีกราไฟต์ ขอบตกแต่งอะลูมิเนียมขัดลาย`,
    applicationsEn: ['Line control stations', 'Control rooms', 'Test benches', 'Machine operator panels'],
    applicationsTh: ['สถานีควบคุมไลน์การผลิต', 'ห้องควบคุม', 'โต๊ะทดสอบ', 'แผงควบคุมสำหรับผู้ใช้งานเครื่องจักร'],
    specs: [
      ['Dimensions (W × H × D)', 'ขนาด (กว้าง × สูง × ลึก)', '1000 × 1530 × 700 mm', '1000 × 1530 × 700 มม.'],
      ['Desk angle', 'มุมโต๊ะ', '20°'],
      ['HMI mounting', 'การติดตั้ง HMI', 'Up to 15.6"', 'สูงสุด 15.6 นิ้ว'],
      ['Degree of protection', 'ระดับการป้องกัน', 'IP54'],
      ['Finish', 'ผิวสำเร็จ', 'Graphite powder coat', 'พ่นสีฝุ่นสีกราไฟต์'],
    ],
    related: ['AX-CP-0810', 'AX-WS-1608'],
  },
  {
    sku: 'AX-PF-240',
    slug: 'ax-pf-precision-machined-flange',
    category: 'precision-metal-components',
    image: 'p-flange',
    nameEn: 'AX-PF Precision Machined Flange',
    nameTh: 'หน้าแปลนกลึงความแม่นยำสูง AX-PF',
    summaryEn: 'CNC-machined aluminium flange with ±0.01 mm critical tolerances and inspection report.',
    summaryTh: 'หน้าแปลนอะลูมิเนียมกลึง CNC ค่าพิกัดความคลาดเคลื่อนจุดสำคัญ ±0.01 มม. พร้อมรายงานการตรวจวัด',
    descriptionEn: `Produced on 5-axis machining centres from certified bar stock.

- Bore and spigot diameters held to ±0.01 mm
- 100% CMM inspection of critical features
- Clear or hard anodizing available
- Supplied with material certificate (EN 10204 3.1) on request`,
    descriptionTh: `ผลิตด้วยเครื่องจักรกลึงกัด 5 แกน จากวัตถุดิบที่มีใบรับรอง

- ควบคุมขนาดรูเจาะและบ่าสวมที่ ±0.01 มม.
- ตรวจวัดตำแหน่งสำคัญด้วยเครื่อง CMM 100%
- เลือกชุบอะโนไดซ์ใสหรือแบบแข็งได้
- มีใบรับรองวัสดุ (EN 10204 3.1) เมื่อร้องขอ`,
    applicationsEn: ['Pump and valve assemblies', 'Robotics and motion systems', 'Vacuum and fluid connections', 'Machine building'],
    applicationsTh: ['ชุดประกอบปั๊มและวาล์ว', 'หุ่นยนต์และระบบการเคลื่อนที่', 'ข้อต่อระบบสุญญากาศและของไหล', 'งานสร้างเครื่องจักร'],
    specs: [
      ['Outside diameter', 'เส้นผ่านศูนย์กลางภายนอก', 'Ø 240 mm', 'Ø 240 มม.'],
      ['Material', 'วัสดุ', 'Aluminium 6061-T6', 'อะลูมิเนียม 6061-T6'],
      ['Critical tolerance', 'ค่าพิกัดจุดสำคัญ', '± 0.01 mm', '± 0.01 มม.'],
      ['Surface roughness', 'ความหยาบผิว', 'Ra 0.8 µm'],
      ['Bolt holes', 'รูยึดน็อต', '8 × Ø 18 mm on PCD 188 mm', '8 × Ø 18 มม. บน PCD 188 มม.'],
      ['Inspection', 'การตรวจสอบ', 'CMM report included', 'รวมรายงานการตรวจ CMM'],
    ],
    related: ['AX-LB-160', 'AX-TS-280'],
    datasheet: true,
  },
  {
    sku: 'AX-LB-160',
    slug: 'ax-lb-laser-cut-mounting-bracket',
    category: 'precision-metal-components',
    image: 'p-bracket',
    nameEn: 'AX-LB Laser-Cut Mounting Bracket',
    nameTh: 'ขายึดตัดเลเซอร์ AX-LB',
    summaryEn: 'Laser-cut and CNC-bent steel bracket, zinc-plated, produced in batches from 50 pieces.',
    summaryTh: 'ขายึดเหล็กตัดเลเซอร์และพับ CNC ชุบซิงค์ ผลิตเป็นล็อตตั้งแต่ 50 ชิ้น',
    descriptionEn: `Sheet-metal brackets made from flat pattern to finished part in-house.

- Fibre-laser cutting with clean, burr-free edges
- CNC press brake bending with angle measurement
- Electro-zinc or powder-coated finish
- Slotted holes for adjustable installation`,
    descriptionTh: `ขายึดงานโลหะแผ่น ผลิตครบทุกขั้นตอนภายในโรงงาน ตั้งแต่แผ่นคลี่จนเป็นชิ้นงานสำเร็จ

- ตัดด้วยไฟเบอร์เลเซอร์ ขอบเรียบ ไม่มีครีบ
- พับด้วยเครื่องพับ CNC พร้อมวัดมุม
- ชุบซิงค์ไฟฟ้าหรือพ่นสีฝุ่น
- รูแบบสล็อตสำหรับปรับตำแหน่งการติดตั้ง`,
    applicationsEn: ['Equipment and sensor mounting', 'Cable tray and conduit supports', 'Enclosure accessories', 'Machine guarding'],
    applicationsTh: ['ยึดอุปกรณ์และเซนเซอร์', 'ฐานรองรางเดินสายและท่อร้อยสาย', 'อุปกรณ์เสริมสำหรับตู้', 'การ์ดป้องกันเครื่องจักร'],
    specs: [
      ['Size', 'ขนาด', '160 × 100 × 120 mm', '160 × 100 × 120 มม.'],
      ['Material', 'วัสดุ', 'Steel S275, 4 mm', 'เหล็ก S275 หนา 4 มม.'],
      ['Process', 'กระบวนการผลิต', 'Fibre laser cutting, CNC bending', 'ตัดไฟเบอร์เลเซอร์ พับ CNC'],
      ['Tolerance', 'ค่าพิกัดความคลาดเคลื่อน', '± 0.1 mm (cut), ± 0.5° (bend)', '± 0.1 มม. (ตัด), ± 0.5° (พับ)'],
      ['Finish', 'ผิวสำเร็จ', 'Electro-zinc, 8 µm', 'ชุบซิงค์ไฟฟ้า 8 µm'],
    ],
    related: ['AX-PF-240', 'AX-WM-0608'],
  },
  {
    sku: 'AX-TS-280',
    slug: 'ax-ts-turned-shaft-coupling-set',
    category: 'precision-metal-components',
    image: 'p-shaft',
    nameEn: 'AX-TS Turned Shaft & Coupling Set',
    nameTh: 'ชุดเพลากลึงและคัปปลิ้ง AX-TS',
    summaryEn: 'Hardened alloy-steel shaft with h6 bearing seats and a matched flexible coupling.',
    summaryTh: 'เพลาเหล็กกล้าผสมชุบแข็ง บ่ารองตลับลูกปืนพิกัด h6 พร้อมคัปปลิ้งแบบยืดหยุ่นที่จับคู่มาแล้ว',
    descriptionEn: `Turned, keyed and ground shafts supplied as a ready-to-install set with a matched beam coupling.

- Bearing seats ground to h6
- Keyway to DIN 6885
- Induction hardening on wear surfaces
- Each set is marked and traceable to its production batch`,
    descriptionTh: `เพลากลึง เซาะร่องลิ่ม และเจียระไน จัดส่งเป็นชุดพร้อมติดตั้งพร้อมคัปปลิ้งที่จับคู่มาแล้ว

- บ่ารองตลับลูกปืนเจียระไนพิกัด h6
- ร่องลิ่มตามมาตรฐาน DIN 6885
- ชุบแข็งด้วยการเหนี่ยวนำที่ผิวสัมผัส
- ทุกชุดมีการมาร์กและตรวจสอบย้อนกลับไปยังล็อตการผลิตได้`,
    applicationsEn: ['Conveyor drives', 'Gearbox and pump connections', 'Packaging machinery', 'Spare parts for maintenance'],
    applicationsTh: ['ชุดขับสายพานลำเลียง', 'การต่อเกียร์บ็อกซ์และปั๊ม', 'เครื่องจักรบรรจุภัณฑ์', 'อะไหล่สำหรับงานซ่อมบำรุง'],
    specs: [
      ['Length', 'ความยาว', '280 mm', '280 มม.'],
      ['Material', 'วัสดุ', '42CrMo4, induction hardened', '42CrMo4 ชุบแข็งด้วยการเหนี่ยวนำ'],
      ['Bearing seat tolerance', 'พิกัดบ่ารองตลับลูกปืน', 'h6'],
      ['Keyway', 'ร่องลิ่ม', 'DIN 6885'],
      ['Coupling', 'คัปปลิ้ง', 'Aluminium beam coupling, Ø 60 mm', 'คัปปลิ้งอะลูมิเนียมแบบบีม Ø 60 มม.'],
    ],
    related: ['AX-PF-240', 'AX-CV-2406'],
  },
  {
    sku: 'AX-CV-2406',
    slug: 'ax-cv-belt-conveyor-module',
    category: 'industrial-equipment',
    image: 'p-conveyor',
    nameEn: 'AX-CV Belt Conveyor Module',
    nameTh: 'โมดูลสายพานลำเลียง AX-CV',
    summaryEn: 'Aluminium-profile belt conveyor with geared drive, adjustable speed and modular lengths.',
    summaryTh: 'สายพานลำเลียงโครงอะลูมิเนียมโปรไฟล์ ชุดขับพร้อมเกียร์ ปรับความเร็วได้ และต่อความยาวแบบโมดูลาร์',
    descriptionEn: `A modular conveyor for assembly, inspection and packing lines.

- Anodized aluminium side profiles with T-slots for accessories
- Adjustable guide rails and leg height
- End or centre drive, 0.75 kW geared motor
- Optional stainless version for hygienic areas`,
    descriptionTh: `สายพานลำเลียงแบบโมดูลาร์ สำหรับไลน์ประกอบ ตรวจสอบ และบรรจุ

- โปรไฟล์ด้านข้างอะลูมิเนียมอะโนไดซ์ มีร่อง T สำหรับอุปกรณ์เสริม
- ปรับรางนำทางและความสูงขาได้
- ชุดขับด้านปลายหรือกลาง มอเตอร์เกียร์ 0.75 kW
- มีรุ่นสแตนเลสสำหรับพื้นที่สุขอนามัยให้เลือก`,
    applicationsEn: ['Assembly and packing lines', 'Inspection stations', 'Food and consumer goods', 'Electronics production'],
    applicationsTh: ['ไลน์ประกอบและบรรจุ', 'สถานีตรวจสอบ', 'อาหารและสินค้าอุปโภคบริโภค', 'การผลิตอิเล็กทรอนิกส์'],
    specs: [
      ['Length × belt width', 'ความยาว × ความกว้างสายพาน', '2400 × 600 mm', '2400 × 600 มม.'],
      ['Belt speed', 'ความเร็วสายพาน', '5 – 30 m/min (VFD)', '5 – 30 ม./นาที (ปรับด้วย VFD)'],
      ['Load capacity', 'น้ำหนักบรรทุก', '30 kg/m', '30 กก./ม.'],
      ['Drive', 'ชุดขับ', '0.75 kW geared motor', 'มอเตอร์เกียร์ 0.75 kW'],
      ['Working height', 'ความสูงใช้งาน', '750 – 950 mm adjustable', 'ปรับได้ 750 – 950 มม.'],
    ],
    related: ['AX-WS-1608', 'AX-SK-2011'],
    datasheet: true,
  },
  {
    sku: 'AX-WS-1608',
    slug: 'ax-ws-esd-assembly-workstation',
    category: 'industrial-equipment',
    image: 'p-workstation',
    nameEn: 'AX-WS ESD Assembly Workstation',
    nameTh: 'โต๊ะประกอบชิ้นงานป้องกันไฟฟ้าสถิต AX-WS',
    summaryEn: 'Height-adjustable ESD-safe workbench with LED lighting, shelf and drawer unit.',
    summaryTh: 'โต๊ะทำงานป้องกันไฟฟ้าสถิต ปรับความสูงได้ พร้อมไฟ LED ชั้นวาง และตู้ลิ้นชัก',
    descriptionEn: `The same workstation we use in our own panel assembly hall.

- ESD laminate worktop with earth bonding point
- 1,500 lux LED task light
- Upper shelf and four-drawer pedestal
- Aluminium profile frame for easy reconfiguration`,
    descriptionTh: `โต๊ะทำงานรุ่นเดียวกับที่เราใช้ในโรงประกอบตู้ควบคุมของเราเอง

- ท็อปลามิเนตป้องกันไฟฟ้าสถิตพร้อมจุดต่อกราวด์
- ไฟส่องสว่างเฉพาะจุด LED 1,500 ลักซ์
- ชั้นวางด้านบนและตู้ลิ้นชัก 4 ชั้น
- โครงอะลูมิเนียมโปรไฟล์ ปรับเปลี่ยนรูปแบบได้ง่าย`,
    applicationsEn: ['Electrical panel assembly', 'Electronics and PCB work', 'Quality inspection', 'Maintenance workshops'],
    applicationsTh: ['งานประกอบตู้ไฟฟ้า', 'งานอิเล็กทรอนิกส์และแผงวงจร', 'การตรวจสอบคุณภาพ', 'ห้องซ่อมบำรุง'],
    specs: [
      ['Worktop', 'ท็อปโต๊ะ', '1600 × 800 mm, ESD laminate', '1600 × 800 มม. ลามิเนตป้องกันไฟฟ้าสถิต'],
      ['Working height', 'ความสูงใช้งาน', '750 – 950 mm', '750 – 950 มม.'],
      ['Load capacity', 'น้ำหนักบรรทุก', '300 kg', '300 กก.'],
      ['Lighting', 'แสงสว่าง', 'LED, 1,500 lux', 'LED 1,500 ลักซ์'],
      ['Surface resistance', 'ความต้านทานผิว', '10⁶ – 10⁹ Ω'],
    ],
    related: ['AX-CV-2406', 'AX-OP-1000'],
  },
  {
    sku: 'AX-SK-2011',
    slug: 'ax-sk-equipment-skid-frame',
    category: 'industrial-equipment',
    image: 'p-skid',
    nameEn: 'AX-SK Equipment Skid Frame',
    nameTh: 'โครงฐานอุปกรณ์ AX-SK',
    summaryEn: 'Welded steel skid with lifting lugs for pre-assembled pump, compressor and process modules.',
    summaryTh: 'โครงฐานเหล็กเชื่อมพร้อมหูยก สำหรับโมดูลปั๊ม คอมเพรสเซอร์ และระบบกระบวนการที่ประกอบสำเร็จ',
    descriptionEn: `Skids allow complete process modules to be assembled and tested in our factory, then installed on site in hours.

- Robotically welded main frame
- Four certified lifting lugs
- Integrated drip tray and drain
- Mounting points for local control enclosure`,
    descriptionTh: `โครงฐานช่วยให้ประกอบและทดสอบโมดูลกระบวนการทั้งชุดได้ในโรงงานของเรา แล้วติดตั้งที่หน้างานได้ภายในไม่กี่ชั่วโมง

- โครงหลักเชื่อมด้วยหุ่นยนต์
- หูยก 4 จุด ผ่านการรับรอง
- ถาดรองน้ำมันและท่อระบายในตัว
- จุดยึดสำหรับตู้ควบคุมประจำโมดูล`,
    applicationsEn: ['Pump and booster sets', 'Compressor packages', 'Dosing and filtration units', 'Modular process plants'],
    applicationsTh: ['ชุดปั๊มและบูสเตอร์', 'ชุดคอมเพรสเซอร์', 'ชุดจ่ายสารเคมีและกรอง', 'โรงงานกระบวนการแบบโมดูลาร์'],
    specs: [
      ['Footprint', 'ขนาดพื้นที่', '2000 × 1100 mm', '2000 × 1100 มม.'],
      ['Material', 'วัสดุ', 'Welded structural steel S355', 'เหล็กโครงสร้าง S355 เชื่อม'],
      ['Static load', 'น้ำหนักบรรทุกสถิต', '3,000 kg', '3,000 กก.'],
      ['Lifting', 'การยก', '4 lifting lugs', 'หูยก 4 จุด'],
      ['Finish', 'ผิวสำเร็จ', 'Epoxy primer + graphite topcoat', 'รองพื้นอีพ็อกซี + ทับหน้าสีกราไฟต์'],
    ],
    related: ['AX-CV-2406', 'AX-FS-1220'],
  },
]
