/* Demonstration news articles for a fictional company. Events and figures are invented. */

export const ARTICLE_CATEGORIES = [
  { slug: 'company-news', nameEn: 'Company news', nameTh: 'ข่าวบริษัท' },
  { slug: 'engineering-insights', nameEn: 'Engineering insights', nameTh: 'สาระวิศวกรรม' },
  { slug: 'events', nameEn: 'Events', nameTh: 'กิจกรรม' },
]

export type SeedArticle = {
  slug: string
  category: string
  image: string
  publishedAt: string
  status: 'published' | 'draft'
  titleEn: string
  titleTh: string
  excerptEn: string
  excerptTh: string
  bodyEn: string
  bodyTh: string
  /** Optional search-result texts; empty means automatic (title and excerpt). */
  seo?: { seoTitleEn?: string; seoTitleTh?: string; seoDescriptionEn?: string; seoDescriptionTh?: string }
}

export const ARTICLES: SeedArticle[] = [
  {
    slug: 'engineering-open-day-2026',
    category: 'events',
    image: 's-factory-exterior',
    publishedAt: '2026-11-18T09:00:00+07:00',
    status: 'published',
    titleEn: 'Engineering open day at our production campus',
    titleTh: 'วันเปิดบ้านด้านวิศวกรรม ณ พื้นที่การผลิตของเรา',
    excerptEn: 'Customers and partners are invited to see our sheet-metal, machining and panel assembly halls in operation.',
    excerptTh: 'ขอเชิญลูกค้าและพันธมิตรชมการทำงานจริงของโรงงานโลหะแผ่น งานกลึงกัด และโรงประกอบตู้ควบคุมของเรา',
    bodyEn: `We are opening our production campus to customers and partners for a one-day engineering open day.

## What you will see

- **Sheet-metal hall:** fibre laser cutting, CNC bending and robotic welding
- **Machining centre:** 5-axis machining and dimensional inspection
- **Panel assembly hall:** wiring, labelling and factory acceptance testing

Our engineers will be available throughout the day to review drawings and discuss upcoming projects. Places are limited, so please register through the [contact form](/contact) and select *General inquiry*.

*This is a demonstration article for a fictional company. The event described does not take place.*`,
    bodyTh: `เราเปิดพื้นที่การผลิตให้ลูกค้าและพันธมิตรเข้าเยี่ยมชมในงานวันเปิดบ้านด้านวิศวกรรม 1 วัน

## สิ่งที่คุณจะได้ชม

- **โรงงานโลหะแผ่น:** การตัดไฟเบอร์เลเซอร์ การพับ CNC และการเชื่อมด้วยหุ่นยนต์
- **ศูนย์งานกลึงกัด:** การกัดขึ้นรูป 5 แกน และการตรวจวัดขนาด
- **โรงประกอบตู้ควบคุม:** การเดินสาย การติดป้าย และการทดสอบรับรองที่โรงงาน

วิศวกรของเราพร้อมให้คำปรึกษา ทบทวนแบบ และพูดคุยเกี่ยวกับโครงการของคุณตลอดทั้งวัน จำนวนที่นั่งมีจำกัด กรุณาลงทะเบียนผ่าน[แบบฟอร์มติดต่อ](/contact) และเลือก *สอบถามทั่วไป*

*บทความนี้เป็นเนื้อหาสาธิตของบริษัทสมมติ กิจกรรมที่กล่าวถึงไม่ได้จัดขึ้นจริง*`,
  },
  {
    slug: 'new-panel-assembly-hall',
    category: 'company-news',
    image: 's-panel-assembly',
    publishedAt: '2026-10-14T10:00:00+07:00',
    status: 'published',
    titleEn: 'New panel assembly hall brings wiring and testing under one roof',
    seo: { seoTitleEn: 'New panel assembly hall | AURELIX Industrial Systems', seoTitleTh: 'โรงประกอบตู้ควบคุมแห่งใหม่ | ออเรลิกซ์ อินดัสเทรียล ซิสเต็มส์' },
    titleTh: 'โรงประกอบตู้ควบคุมแห่งใหม่ รวมงานเดินสายและการทดสอบไว้ในที่เดียว',
    excerptEn: 'A dedicated hall for control panel assembly shortens the path from wiring to factory acceptance testing.',
    excerptTh: 'โรงประกอบตู้ควบคุมโดยเฉพาะ ช่วยให้ขั้นตอนจากการเดินสายถึงการทดสอบรับรองที่โรงงานสั้นลง',
    bodyEn: `Our control panel team has moved into a dedicated assembly hall next to the sheet-metal line.

Enclosures now travel a few metres from powder coating to the wiring stations, and every panel passes through a separate test bay before it is packed.

## Why it matters for customers

1. **Shorter lead times** because enclosures and wiring are planned as one job
2. **Clearer documentation** with test records generated at a single station
3. **Easier witness testing** with a meeting room overlooking the test bay

The hall uses the same AX-WS ESD workstations that we supply to customers.

*Demonstration article: AURELIX Industrial Systems is a fictional company.*`,
    bodyTh: `ทีมตู้ควบคุมของเราย้ายเข้าสู่โรงประกอบแห่งใหม่ที่อยู่ติดกับไลน์ผลิตโลหะแผ่น

ตอนนี้ตู้เดินทางเพียงไม่กี่เมตรจากสายพ่นสีฝุ่นไปยังสถานีเดินสาย และตู้ทุกใบต้องผ่านพื้นที่ทดสอบแยกต่างหากก่อนบรรจุ

## ประโยชน์สำหรับลูกค้า

1. **ระยะเวลาผลิตสั้นลง** เพราะวางแผนงานตู้และงานเดินสายเป็นงานเดียวกัน
2. **เอกสารชัดเจนขึ้น** ด้วยบันทึกผลการทดสอบที่จัดทำจากสถานีเดียว
3. **ร่วมเป็นสักขีพยานการทดสอบได้ง่ายขึ้น** ด้วยห้องประชุมที่มองเห็นพื้นที่ทดสอบ

โรงประกอบแห่งนี้ใช้โต๊ะทำงานป้องกันไฟฟ้าสถิต AX-WS รุ่นเดียวกับที่เราจำหน่ายให้ลูกค้า

*บทความสาธิต: AURELIX Industrial Systems เป็นบริษัทสมมติ*`,
  },
  {
    slug: 'choosing-the-right-ip-rating',
    category: 'engineering-insights',
    image: 'c-enclosures',
    publishedAt: '2026-09-02T09:30:00+07:00',
    status: 'published',
    titleEn: 'Choosing the right IP rating for an industrial enclosure',
    titleTh: 'การเลือกระดับ IP ที่เหมาะสมสำหรับตู้ไฟฟ้าอุตสาหกรรม',
    excerptEn: 'IP54, IP66 or IP69K? A practical guide to matching enclosure protection to the real environment.',
    excerptTh: 'IP54, IP66 หรือ IP69K? คู่มือเลือกระดับการป้องกันของตู้ให้ตรงกับสภาพแวดล้อมจริง',
    bodyEn: `The IP code defined in IEC 60529 describes how well an enclosure protects its contents against solid objects and water. It is often over-specified, which adds cost, or under-specified, which shortens equipment life.

## Reading the code

- The **first digit** (0–6) covers solid objects and dust. 5 means dust-protected and 6 means dust-tight.
- The **second digit** (0–9) covers water. 5 is water jets, 6 is powerful water jets and 9 (often written 9K) is high-pressure, high-temperature wash-down.

## Typical choices

| Environment | Typical rating |
| --- | --- |
| Clean indoor electrical room | IP54 |
| General factory floor, outdoor under a canopy | IP65–IP66 |
| Food, beverage and pharmaceutical wash-down | IP66 / IP69K |

## Beyond the IP code

Cable glands, door-mounted devices and cut-outs must keep the same rating as the enclosure. Material choice also matters: stainless steel resists cleaning chemicals far better than painted steel.

*Demonstration article for a fictional company. Always confirm requirements with the applicable standards and your project specification.*`,
    bodyTh: `รหัส IP ตามมาตรฐาน IEC 60529 บอกระดับที่ตู้ป้องกันอุปกรณ์ภายในจากวัตถุแข็งและน้ำ หลายครั้งมักกำหนดสูงเกินจำเป็นจนเพิ่มต้นทุน หรือต่ำเกินไปจนอายุการใช้งานของอุปกรณ์สั้นลง

## วิธีอ่านรหัส

- **ตัวเลขตัวแรก** (0–6) หมายถึงการป้องกันวัตถุแข็งและฝุ่น เลข 5 คือป้องกันฝุ่น และเลข 6 คือกันฝุ่นได้สมบูรณ์
- **ตัวเลขตัวที่สอง** (0–9) หมายถึงการป้องกันน้ำ เลข 5 คือทนน้ำฉีด เลข 6 คือทนน้ำฉีดแรง และเลข 9 (มักเขียนว่า 9K) คือทนการฉีดล้างด้วยน้ำแรงดันสูงและอุณหภูมิสูง

## ตัวอย่างการเลือกใช้

| สภาพแวดล้อม | ระดับที่นิยมใช้ |
| --- | --- |
| ห้องไฟฟ้าภายในอาคารที่สะอาด | IP54 |
| พื้นที่โรงงานทั่วไป หรือภายนอกอาคารใต้หลังคา | IP65–IP66 |
| พื้นที่ล้างทำความสะอาดในอุตสาหกรรมอาหาร เครื่องดื่ม และยา | IP66 / IP69K |

## สิ่งที่ต้องพิจารณานอกเหนือจากรหัส IP

เคเบิลแกลนด์ อุปกรณ์ที่ติดบนประตู และช่องเจาะต่าง ๆ ต้องคงระดับการป้องกันเท่ากับตัวตู้ วัสดุก็มีความสำคัญ สแตนเลสทนสารเคมีทำความสะอาดได้ดีกว่าเหล็กพ่นสีมาก

*บทความสาธิตของบริษัทสมมติ โปรดตรวจสอบข้อกำหนดกับมาตรฐานที่เกี่ยวข้องและข้อกำหนดของโครงการของคุณเสมอ*`,
  },
  {
    slug: 'designing-hygienic-enclosures',
    category: 'engineering-insights',
    image: 's-project-food',
    publishedAt: '2026-07-21T09:00:00+07:00',
    status: 'published',
    titleEn: 'Five details that make an enclosure truly hygienic',
    titleTh: '5 รายละเอียดที่ทำให้ตู้ไฟฟ้าถูกสุขอนามัยอย่างแท้จริง',
    excerptEn: 'Stainless steel alone is not enough. Roof angle, gaskets, hinges and mounting all affect how well an enclosure can be cleaned.',
    excerptTh: 'การใช้สแตนเลสเพียงอย่างเดียวยังไม่พอ มุมหลังคา ซีล บานพับ และวิธีติดตั้ง ล้วนมีผลต่อการทำความสะอาดตู้',
    bodyEn: `Food and beverage plants are cleaned often and aggressively. Enclosures in these areas must not trap water, residue or bacteria.

1. **Sloped roof.** A roof angle of around 9° or more lets water run off instead of pooling.
2. **Continuous welds and radiused corners.** Fewer crevices mean fewer places for residue to collect.
3. **Food-grade gaskets.** Silicone gaskets resist cleaning chemicals; blue detectable versions can be identified if a fragment enters the product.
4. **Concealed hinges.** Hinges inside the enclosure remove hard-to-clean pockets from the outer surface.
5. **Stand-off mounting.** A gap between the enclosure and the wall or frame allows cleaning behind it.

Our AX-SS series combines these details as standard.

*Demonstration article for a fictional company.*`,
    bodyTh: `โรงงานอาหารและเครื่องดื่มต้องทำความสะอาดบ่อยและเข้มข้น ตู้ไฟฟ้าในพื้นที่เหล่านี้ต้องไม่กักเก็บน้ำ คราบ หรือเชื้อแบคทีเรีย

1. **หลังคาลาดเอียง** มุมประมาณ 9° ขึ้นไปช่วยให้น้ำไหลออกแทนการขังบนหลังคา
2. **รอยเชื่อมต่อเนื่องและมุมโค้งมน** ซอกน้อยลงหมายถึงจุดสะสมคราบน้อยลง
3. **ซีลเกรดอาหาร** ซีลซิลิโคนทนสารเคมีทำความสะอาด และรุ่นสีฟ้าแบบตรวจจับได้ช่วยระบุได้หากมีชิ้นส่วนหลุดเข้าไปในผลิตภัณฑ์
4. **บานพับซ่อน** การติดบานพับไว้ด้านในช่วยลดซอกที่ทำความสะอาดยากบนผิวด้านนอก
5. **การติดตั้งแบบเว้นระยะ** ช่องว่างระหว่างตู้กับผนังหรือโครง ช่วยให้ทำความสะอาดด้านหลังตู้ได้

ตู้ซีรีส์ AX-SS ของเรารวมรายละเอียดเหล่านี้ไว้เป็นมาตรฐาน

*บทความสาธิตของบริษัทสมมติ*`,
  },
  {
    slug: 'what-to-expect-from-factory-acceptance-testing',
    category: 'engineering-insights',
    image: 's-quality-inspection',
    publishedAt: '2026-06-10T09:00:00+07:00',
    status: 'published',
    titleEn: 'What to expect from a factory acceptance test',
    titleTh: 'สิ่งที่ควรรู้เกี่ยวกับการทดสอบรับรองที่โรงงาน (FAT)',
    excerptEn: 'A factory acceptance test finds problems while they are still cheap to fix. Here is how we run one for a control panel.',
    excerptTh: 'การทดสอบรับรองที่โรงงานช่วยพบปัญหาตั้งแต่ยังแก้ไขได้ด้วยต้นทุนต่ำ นี่คือขั้นตอนที่เราใช้ทดสอบตู้ควบคุม',
    bodyEn: `A factory acceptance test (FAT) confirms that a panel matches its drawings and works as intended before it leaves our factory.

## Typical FAT steps

1. Visual and mechanical inspection against the layout drawing
2. Wiring check against the schematics, point to point
3. Insulation resistance and dielectric tests
4. Power-on test and I/O check with simulated signals
5. Functional test of the agreed sequences
6. Punch list, corrections and sign-off

Customers are welcome to witness the test. The signed test record travels with the panel and becomes part of the handover documentation.

*Demonstration article for a fictional company.*`,
    bodyTh: `การทดสอบรับรองที่โรงงาน (FAT) เป็นการยืนยันว่าตู้ตรงตามแบบและทำงานได้ตามที่ออกแบบ ก่อนส่งออกจากโรงงานของเรา

## ขั้นตอน FAT โดยทั่วไป

1. ตรวจสอบด้วยสายตาและตรวจสอบเชิงกลเทียบกับแบบการจัดวาง
2. ตรวจการเดินสายเทียบกับแบบวงจรแบบจุดต่อจุด
3. ทดสอบความต้านทานฉนวนและความทนแรงดันไฟฟ้า
4. ทดสอบจ่ายไฟและตรวจสอบ I/O ด้วยสัญญาณจำลอง
5. ทดสอบการทำงานตามลำดับขั้นที่ตกลงกัน
6. สรุปรายการแก้ไข ดำเนินการแก้ไข และลงนามรับรอง

ลูกค้าสามารถเข้าร่วมเป็นสักขีพยานการทดสอบได้ บันทึกผลการทดสอบที่ลงนามแล้วจะส่งไปพร้อมตู้ และเป็นส่วนหนึ่งของเอกสารส่งมอบ

*บทความสาธิตของบริษัทสมมติ*`,
  },
  {
    slug: 'fibre-laser-line-expands-sheet-metal-capacity',
    category: 'company-news',
    image: 's-laser-cutting',
    publishedAt: '2026-04-18T10:00:00+07:00',
    status: 'published',
    titleEn: 'Second fibre laser line expands sheet-metal capacity',
    titleTh: 'ไลน์ไฟเบอร์เลเซอร์ชุดที่สองเพิ่มกำลังการผลิตงานโลหะแผ่น',
    excerptEn: 'A second fibre laser with automatic sheet loading allows longer unattended runs for enclosure and bracket production.',
    excerptTh: 'เครื่องไฟเบอร์เลเซอร์ชุดที่สองพร้อมระบบป้อนแผ่นอัตโนมัติ ช่วยให้ผลิตตู้และขายึดได้ต่อเนื่องนานขึ้นโดยไม่ต้องมีคนคุม',
    bodyEn: `We have commissioned a second fibre laser cutting line in the sheet-metal hall.

The new line includes an automatic loading tower, so sheets for enclosure bodies, doors and brackets can be cut continuously between shifts. Nesting software shares jobs between both lasers to balance the load.

For customers, the main benefit is more predictable lead times on fabricated parts, especially for mixed batches.

*Demonstration article: the equipment and figures described are fictional.*`,
    bodyTh: `เราได้ติดตั้งและเริ่มใช้งานไลน์ตัดไฟเบอร์เลเซอร์ชุดที่สองในโรงงานโลหะแผ่น

ไลน์ใหม่มาพร้อมหอป้อนแผ่นอัตโนมัติ ทำให้ตัดแผ่นสำหรับตัวตู้ ประตู และขายึดได้ต่อเนื่องระหว่างกะ ซอฟต์แวร์จัดเรียงชิ้นงานจะกระจายงานระหว่างเครื่องเลเซอร์ทั้งสองเพื่อให้ภาระงานสมดุล

ประโยชน์หลักสำหรับลูกค้าคือระยะเวลาผลิตชิ้นงานโลหะแผ่นที่คาดการณ์ได้แม่นยำขึ้น โดยเฉพาะงานที่มีหลายรายการในล็อตเดียว

*บทความสาธิต: อุปกรณ์และตัวเลขที่กล่าวถึงเป็นเรื่องสมมติ*`,
  },
  {
    slug: 'modular-cabinet-platform-update',
    category: 'company-news',
    image: 'p-floor-cabinet',
    publishedAt: '2026-12-15T09:00:00+07:00',
    status: 'draft',
    titleEn: 'Update to the AX-FS modular cabinet platform (draft)',
    titleTh: 'อัปเดตแพลตฟอร์มตู้โมดูลาร์ AX-FS (ฉบับร่าง)',
    excerptEn: 'Draft article used to demonstrate the editorial workflow. It is not visible on the public website until it is published.',
    excerptTh: 'บทความฉบับร่างสำหรับสาธิตขั้นตอนการทำงานด้านเนื้อหา จะไม่แสดงบนเว็บไซต์จนกว่าจะเผยแพร่',
    bodyEn: `This draft demonstrates the editorial workflow. Editors can preview it from the admin area, then publish it when it is ready.

*Demonstration content for a fictional company.*`,
    bodyTh: `ฉบับร่างนี้ใช้สาธิตขั้นตอนการทำงานด้านเนื้อหา ผู้แก้ไขสามารถดูตัวอย่างจากระบบหลังบ้าน แล้วเผยแพร่เมื่อพร้อม

*เนื้อหาสาธิตของบริษัทสมมติ*`,
  },
]
