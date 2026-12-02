/* Demonstration reference projects. Customers, locations and results are fictional. */

export type SeedProject = {
  slug: string
  cover: string
  gallery: string[]
  year: number
  titleEn: string
  titleTh: string
  industryEn: string
  industryTh: string
  locationEn: string
  locationTh: string
  summaryEn: string
  summaryTh: string
  challengeEn: string
  challengeTh: string
  solutionEn: string
  solutionTh: string
  outcomeEn: string
  outcomeTh: string
}

export const PROJECTS: SeedProject[] = [
  {
    slug: 'pumping-station-motor-control-upgrade',
    cover: 's-project-water',
    gallery: ['s-project-water', 's-panel-assembly', 's-hall-aisle'],
    year: 2025,
    titleEn: 'Pumping station motor control upgrade',
    titleTh: 'ปรับปรุงระบบควบคุมมอเตอร์สถานีสูบน้ำ',
    industryEn: 'Water & wastewater',
    industryTh: 'น้ำประปาและน้ำเสีย',
    locationEn: 'Thailand (demonstration project)',
    locationTh: 'ประเทศไทย (โครงการสาธิต)',
    summaryEn: 'Ageing relay panels replaced with a withdrawable MCC line-up and PLC control for a municipal pumping station, completed while the station stayed in service.',
    summaryTh: 'เปลี่ยนตู้รีเลย์รุ่นเก่าเป็นชุดตู้ MCC แบบลิ้นชักถอดได้ พร้อมระบบควบคุม PLC สำหรับสถานีสูบน้ำของเทศบาล โดยสถานียังเดินเครื่องได้ตลอดการติดตั้ง',
    challengeEn: `The station's original relay panels were more than 25 years old, spare parts were difficult to source and faults were hard to trace. The customer could only take one pump out of service at a time, so the changeover had to be staged over several weekends.`,
    challengeTh: `ตู้รีเลย์เดิมของสถานีมีอายุมากกว่า 25 ปี หาอะไหล่ยากและไล่หาจุดเสียได้ลำบาก ลูกค้าหยุดปั๊มได้ครั้งละหนึ่งเครื่องเท่านั้น จึงต้องแบ่งการเปลี่ยนระบบออกเป็นหลายช่วงในวันหยุดสุดสัปดาห์`,
    solutionEn: `- Three-section AX-MCC with withdrawable drawers for six pump drives
- AX-CP PLC panel with remote monitoring interface prepared for the customer's SCADA
- Factory acceptance test with the customer's engineers before shipment
- Staged installation plan with temporary cabling for each changeover`,
    solutionTh: `- ตู้ AX-MCC 3 เซกชัน แบบลิ้นชักถอดได้ สำหรับชุดขับปั๊ม 6 ชุด
- ตู้ควบคุม PLC รุ่น AX-CP พร้อมส่วนเชื่อมต่อการตรวจติดตามระยะไกล รองรับระบบ SCADA ของลูกค้า
- ทดสอบรับรองที่โรงงาน (FAT) ร่วมกับวิศวกรของลูกค้าก่อนจัดส่ง
- แผนการติดตั้งแบบแบ่งช่วง พร้อมเดินสายชั่วคราวสำหรับการเปลี่ยนแต่ละครั้ง`,
    outcomeEn: 'All six pumps were transferred to the new system without an unplanned stoppage. (Demonstration content: this project and its results are fictional.)',
    outcomeTh: 'ย้ายปั๊มทั้ง 6 เครื่องเข้าสู่ระบบใหม่ได้โดยไม่มีการหยุดเดินเครื่องนอกแผน (เนื้อหาสาธิต: โครงการและผลลัพธ์นี้เป็นเรื่องสมมติ)',
  },
  {
    slug: 'hygienic-enclosures-for-dairy-processing',
    cover: 's-project-food',
    gallery: ['s-project-food', 's-robotic-welding'],
    year: 2024,
    titleEn: 'Hygienic enclosures for dairy processing',
    titleTh: 'ตู้สุขอนามัยสำหรับไลน์แปรรูปนม',
    industryEn: 'Food & beverage',
    industryTh: 'อาหารและเครื่องดื่ม',
    locationEn: 'Thailand (demonstration project)',
    locationTh: 'ประเทศไทย (โครงการสาธิต)',
    summaryEn: 'Sloped-roof stainless enclosures and local control stations for a new filling line that is cleaned daily with high-pressure water.',
    summaryTh: 'ตู้สแตนเลสหลังคาลาดเอียงและสถานีควบคุมประจำจุด สำหรับไลน์บรรจุใหม่ที่ต้องล้างทำความสะอาดด้วยน้ำแรงดันสูงทุกวัน',
    challengeEn: `Standard painted enclosures on the previous line corroded within two years and collected residue on flat roofs. The customer needed enclosures that met its hygienic design guidelines and could be cleaned quickly.`,
    challengeTh: `ตู้พ่นสีแบบมาตรฐานในไลน์เดิมเกิดสนิมภายในสองปี และมีคราบสะสมบนหลังคาแบบเรียบ ลูกค้าต้องการตู้ที่สอดคล้องกับแนวทางการออกแบบเพื่อสุขอนามัยของบริษัท และทำความสะอาดได้รวดเร็ว`,
    solutionEn: `- 24 AX-SS enclosures in AISI 316L with 9° sloped roofs
- Concealed hinges and food-grade silicone gaskets
- Stand-off mounting to keep a cleaning gap behind each enclosure
- Pre-wired local control stations delivered ready for connection`,
    solutionTh: `- ตู้ AX-SS วัสดุ AISI 316L จำนวน 24 ใบ หลังคาลาดเอียง 9°
- บานพับซ่อนและซีลซิลิโคนเกรดอาหาร
- ติดตั้งแบบเว้นระยะจากผนัง เพื่อให้ทำความสะอาดด้านหลังตู้ได้
- สถานีควบคุมประจำจุดที่เดินสายเสร็จ พร้อมเชื่อมต่อทันที`,
    outcomeEn: 'The enclosures were installed during the line commissioning window. (Demonstration content: this project and its results are fictional.)',
    outcomeTh: 'ติดตั้งตู้ทั้งหมดได้ทันในช่วงทดสอบเดินเครื่องไลน์ใหม่ (เนื้อหาสาธิต: โครงการและผลลัพธ์นี้เป็นเรื่องสมมติ)',
  },
  {
    slug: 'distribution-cabinets-for-solar-substation',
    cover: 's-project-power',
    gallery: ['s-project-power', 's-hall-aisle'],
    year: 2024,
    titleEn: 'Distribution cabinets for a solar substation',
    titleTh: 'ตู้จ่ายไฟสำหรับสถานีไฟฟ้าย่อยพลังงานแสงอาทิตย์',
    industryEn: 'Energy & utilities',
    industryTh: 'พลังงานและสาธารณูปโภค',
    locationEn: 'Southeast Asia (demonstration project)',
    locationTh: 'เอเชียตะวันออกเฉียงใต้ (โครงการสาธิต)',
    summaryEn: 'A baying line of AX-FS floor-standing cabinets for auxiliary power distribution and protection in a solar plant substation.',
    summaryTh: 'ชุดตู้ตั้งพื้น AX-FS แบบต่อเรียง สำหรับระบบจ่ายไฟเสริมและระบบป้องกันในสถานีไฟฟ้าย่อยของโรงไฟฟ้าพลังงานแสงอาทิตย์',
    challengeEn: `The EPC contractor needed cabinets delivered to a remote site on a fixed date, with all internal wiring and documentation complete so that commissioning could start immediately.`,
    challengeTh: `ผู้รับเหมา EPC ต้องการให้ส่งตู้ไปยังหน้างานที่อยู่ห่างไกลตามวันที่กำหนด โดยเดินสายภายในและจัดทำเอกสารครบถ้วน เพื่อให้เริ่มทดสอบระบบได้ทันที`,
    solutionEn: `- Eight AX-FS cabinets bayed into two transport sections
- Wiring, labelling and point-to-point testing in our panel shop
- As-built drawings and test records delivered with the cabinets
- Transport frames and lifting points designed for the site crane`,
    solutionTh: `- ตู้ AX-FS 8 ใบ ต่อเรียงเป็น 2 ชุดสำหรับขนส่ง
- เดินสาย ติดป้าย และทดสอบจุดต่อจุดในโรงประกอบตู้ของเรา
- ส่งมอบแบบก่อสร้างจริง (As-built) และบันทึกผลการทดสอบพร้อมตู้
- ออกแบบโครงยึดสำหรับขนส่งและจุดยกให้เหมาะกับเครนหน้างาน`,
    outcomeEn: 'Cabinets were delivered on the agreed date and energised after site checks. (Demonstration content: this project and its results are fictional.)',
    outcomeTh: 'ส่งมอบตู้ได้ตามวันที่ตกลง และจ่ายไฟใช้งานได้หลังการตรวจสอบหน้างาน (เนื้อหาสาธิต: โครงการและผลลัพธ์นี้เป็นเรื่องสมมติ)',
  },
  {
    slug: 'assembly-line-retrofit-for-electronics-oem',
    cover: 's-automation-line',
    gallery: ['s-automation-line', 's-cnc-machining', 's-panel-assembly'],
    year: 2023,
    titleEn: 'Assembly line retrofit for an electronics OEM',
    titleTh: 'ปรับปรุงไลน์ประกอบสำหรับผู้ผลิตอิเล็กทรอนิกส์ (OEM)',
    industryEn: 'Electronics & automotive',
    industryTh: 'อิเล็กทรอนิกส์และยานยนต์',
    locationEn: 'Thailand (demonstration project)',
    locationTh: 'ประเทศไทย (โครงการสาธิต)',
    summaryEn: 'Conveyor modules, ESD workstations, operator consoles and machined fixtures supplied as one package for a line retrofit.',
    summaryTh: 'ส่งมอบโมดูลสายพานลำเลียง โต๊ะทำงานป้องกันไฟฟ้าสถิต คอนโซลผู้ควบคุม และจิ๊กกลึงสำเร็จ เป็นแพ็กเกจเดียวสำหรับการปรับปรุงไลน์ผลิต',
    challengeEn: `The customer wanted to rebalance an assembly line for a new product without extending the building, and preferred a single supplier responsible for mechanical and electrical equipment.`,
    challengeTh: `ลูกค้าต้องการปรับสมดุลไลน์ประกอบเพื่อรองรับสินค้าใหม่โดยไม่ต้องขยายอาคาร และต้องการผู้ผลิตรายเดียวที่รับผิดชอบทั้งอุปกรณ์เครื่องกลและไฟฟ้า`,
    solutionEn: `- 14 AX-CV conveyor modules with variable-speed drives
- 20 AX-WS ESD workstations with integrated lighting
- Three AX-OP operator consoles with HMI housings
- CNC-machined fixtures produced to the customer's drawings`,
    solutionTh: `- โมดูลสายพาน AX-CV 14 ชุด พร้อมชุดขับปรับความเร็วได้
- โต๊ะทำงานป้องกันไฟฟ้าสถิต AX-WS 20 ตัว พร้อมไฟส่องสว่างในตัว
- คอนโซลผู้ควบคุม AX-OP 3 ชุด พร้อมช่องติดตั้ง HMI
- จิ๊กและฟิกซ์เจอร์กลึง CNC ผลิตตามแบบของลูกค้า`,
    outcomeEn: 'The retrofitted line was installed over a planned two-week shutdown. (Demonstration content: this project and its results are fictional.)',
    outcomeTh: 'ติดตั้งไลน์ที่ปรับปรุงแล้วเสร็จภายในช่วงหยุดผลิตตามแผน 2 สัปดาห์ (เนื้อหาสาธิต: โครงการและผลลัพธ์นี้เป็นเรื่องสมมติ)',
  },
]
