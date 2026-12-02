/* Alt text and titles for the computer-generated (CGI) demonstration images in scripts/render/out. */

export type SeedImage = { name: string; title: string; altEn: string; altTh: string }

export const IMAGES: SeedImage[] = [
  // products
  { name: 'p-wall-enclosure', title: 'AX-WM wall-mount enclosure', altEn: 'Light grey wall-mount steel enclosure with a closed door and a swing handle', altTh: 'ตู้เหล็กติดผนังสีเทาอ่อน ประตูปิดพร้อมมือจับแบบสวิง' },
  { name: 'p-stainless-enclosure', title: 'AX-SS stainless enclosure', altEn: 'Brushed stainless steel enclosure with a sloped roof on a dark background', altTh: 'ตู้สแตนเลสผิวขัดลาย หลังคาลาดเอียง บนพื้นหลังสีเข้ม' },
  { name: 'p-floor-cabinet', title: 'AX-FS floor-standing cabinet', altEn: 'Tall floor-standing double-door cabinet on a black plinth', altTh: 'ตู้ตั้งพื้นสูงแบบประตูคู่ บนฐานสีดำ' },
  { name: 'p-control-panel', title: 'AX-CP PLC control panel', altEn: 'Open control panel showing DIN-rail breakers, PLC modules, terminals and wiring ducts', altTh: 'ตู้ควบคุมเปิดประตู เห็นเบรกเกอร์บนราง DIN โมดูล PLC เทอร์มินัล และรางเดินสาย' },
  { name: 'p-mcc', title: 'AX-MCC motor control center', altEn: 'Three-section motor control center with withdrawable drawers and indicator lights', altTh: 'ตู้ควบคุมมอเตอร์ 3 เซกชัน พร้อมลิ้นชักถอดได้และไฟแสดงสถานะ' },
  { name: 'p-operator-console', title: 'AX-OP operator console', altEn: 'Graphite operator console with a sloped desk, touch screen, push buttons and stack light', altTh: 'คอนโซลผู้ควบคุมสีกราไฟต์ โต๊ะลาดเอียง จอสัมผัส ปุ่มกด และไฟสัญญาณ' },
  { name: 'p-flange', title: 'AX-PF machined flange', altEn: 'Machined aluminium flange with a centre bore and eight bolt holes', altTh: 'หน้าแปลนอะลูมิเนียมกลึง มีรูกลางและรูยึดน็อต 8 รู' },
  { name: 'p-bracket', title: 'AX-LB mounting bracket', altEn: 'Zinc-plated bent steel bracket with slotted mounting holes', altTh: 'ขายึดเหล็กพับชุบซิงค์ พร้อมรูสล็อตสำหรับยึด' },
  { name: 'p-shaft', title: 'AX-TS shaft and coupling', altEn: 'Precision turned steel shaft with a keyway next to an aluminium coupling', altTh: 'เพลาเหล็กกลึงความแม่นยำสูงพร้อมร่องลิ่ม วางคู่กับคัปปลิ้งอะลูมิเนียม' },
  { name: 'p-conveyor', title: 'AX-CV belt conveyor', altEn: 'Aluminium belt conveyor module with a dark belt, guide rails and a geared motor', altTh: 'โมดูลสายพานลำเลียงโครงอะลูมิเนียม สายพานสีเข้ม รางนำทาง และมอเตอร์เกียร์' },
  { name: 'p-workstation', title: 'AX-WS assembly workstation', altEn: 'Assembly workstation with a light worktop, overhead shelf, LED light and drawer unit', altTh: 'โต๊ะประกอบชิ้นงาน ท็อปสีอ่อน ชั้นวางด้านบน ไฟ LED และตู้ลิ้นชัก' },
  { name: 'p-skid', title: 'AX-SK equipment skid', altEn: 'Welded graphite steel skid frame with lifting lugs and a pump module', altTh: 'โครงฐานเหล็กเชื่อมสีกราไฟต์ พร้อมหูยกและโมดูลปั๊ม' },
  // categories
  { name: 'c-enclosures', title: 'Electrical enclosures range', altEn: 'Group of wall-mount, stainless and floor-standing electrical enclosures', altTh: 'กลุ่มตู้ไฟฟ้าแบบติดผนัง ตู้สแตนเลส และตู้ตั้งพื้น' },
  { name: 'c-control-panels', title: 'Control panels range', altEn: 'Control panel, motor control center and operator console side by side', altTh: 'ตู้ควบคุม ตู้ควบคุมมอเตอร์ และคอนโซลผู้ควบคุม วางเรียงกัน' },
  { name: 'c-components', title: 'Precision components range', altEn: 'Machined flange, laser-cut bracket and turned shaft arranged together', altTh: 'หน้าแปลนกลึง ขายึดตัดเลเซอร์ และเพลากลึง จัดวางร่วมกัน' },
  { name: 'c-equipment', title: 'Industrial equipment range', altEn: 'Belt conveyor, assembly workstation and equipment skid arranged together', altTh: 'สายพานลำเลียง โต๊ะประกอบชิ้นงาน และโครงฐานอุปกรณ์ จัดวางร่วมกัน' },
  // scenes
  { name: 's-hero-hall', title: 'Production hall', altEn: 'Long, brightly lit production hall with rows of grey cabinets, a yellow crane beam and assembly lines', altTh: 'โรงผลิตยาวสว่าง มีแถวตู้สีเทา คานเครนสีเหลือง และไลน์ประกอบ' },
  { name: 's-hall-aisle', title: 'Cabinet assembly aisle', altEn: 'Row of finished floor-standing cabinets along a marked aisle in the factory', altTh: 'แถวตู้ตั้งพื้นที่ประกอบเสร็จ เรียงตามทางเดินที่มีเส้นแบ่งในโรงงาน' },
  { name: 's-laser-cutting', title: 'Fibre laser cutting', altEn: 'Fibre laser cutting machine with a blue gantry cutting a steel sheet', altTh: 'เครื่องตัดไฟเบอร์เลเซอร์ โครงเครนสีฟ้ากำลังตัดแผ่นเหล็ก' },
  { name: 's-laser-detail', title: 'Laser cutting head close-up', altEn: 'Close-up of a laser cutting head with sparks on a metal sheet', altTh: 'ภาพระยะใกล้ของหัวตัดเลเซอร์และประกายไฟบนแผ่นโลหะ' },
  { name: 's-press-brake', title: 'CNC press brake', altEn: 'CNC press brake bending a steel sheet', altTh: 'เครื่องพับ CNC กำลังพับแผ่นเหล็ก' },
  { name: 's-cnc-machining', title: 'CNC machining centres', altEn: 'Row of enclosed CNC machining centres with control screens and a parts table', altTh: 'แถวเครื่องจักร CNC แบบปิด พร้อมจอควบคุมและโต๊ะวางชิ้นงาน' },
  { name: 's-robotic-welding', title: 'Robotic welding cell', altEn: 'Industrial robot arm welding a steel frame inside a safety cell', altTh: 'แขนหุ่นยนต์อุตสาหกรรมกำลังเชื่อมโครงเหล็กภายในเซลล์นิรภัย' },
  { name: 's-automation-line', title: 'Automated assembly line', altEn: 'Automated assembly line with conveyors, a robot arm and an operator console', altTh: 'ไลน์ประกอบอัตโนมัติ มีสายพานลำเลียง แขนหุ่นยนต์ และคอนโซลผู้ควบคุม' },
  { name: 's-panel-assembly', title: 'Panel assembly hall', altEn: 'Panel assembly area with workstations and control panels being wired', altTh: 'พื้นที่ประกอบตู้ควบคุม มีโต๊ะทำงานและตู้ควบคุมที่กำลังเดินสาย' },
  { name: 's-quality-inspection', title: 'Quality inspection room', altEn: 'Quality inspection room with a coordinate measuring machine on a granite table', altTh: 'ห้องตรวจสอบคุณภาพ มีเครื่องวัดพิกัด (CMM) บนโต๊ะหินแกรนิต' },
  { name: 's-quality-detail', title: 'Dimensional inspection', altEn: 'Measuring probe checking a machined flange on a granite surface', altTh: 'หัววัดกำลังตรวจหน้าแปลนกลึงบนพื้นผิวหินแกรนิต' },
  { name: 's-factory-exterior', title: 'Factory exterior at dusk', altEn: 'Modern factory building and office block at dusk with loading docks', altTh: 'อาคารโรงงานและอาคารสำนักงานทันสมัยยามพลบค่ำ พร้อมลานขนถ่ายสินค้า' },
  { name: 's-factory-entrance', title: 'Office entrance', altEn: 'Office building entrance with a canopy and lit windows at dusk', altTh: 'ทางเข้าอาคารสำนักงานพร้อมกันสาด และหน้าต่างเปิดไฟยามพลบค่ำ' },
  { name: 's-project-water', title: 'Pumping station electrical room', altEn: 'Electrical room with a motor control center line-up and distribution cabinets', altTh: 'ห้องไฟฟ้าที่มีชุดตู้ควบคุมมอเตอร์และตู้จ่ายไฟ' },
  { name: 's-project-food', title: 'Hygienic process area', altEn: 'Stainless steel process area with hygienic enclosures beside a production line', altTh: 'พื้นที่กระบวนการผลิตสแตนเลส มีตู้สุขอนามัยติดตั้งข้างไลน์การผลิต' },
  { name: 's-project-power', title: 'Distribution switchroom', altEn: 'Switchroom with a line of floor-standing distribution cabinets', altTh: 'ห้องสวิตช์เกียร์ที่มีแถวตู้จ่ายไฟแบบตั้งพื้น' },
  { name: 's-engineering-design', title: 'Engineering design', altEn: 'Blue technical wireframe drawing of an enclosure with dimension lines', altTh: 'แบบโครงร่างทางเทคนิคสีฟ้าของตู้ไฟฟ้าพร้อมเส้นบอกขนาด' },
]
