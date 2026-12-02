/**
 * Minimal, dependency-free PDF writer used only to create demonstration datasheets during seeding.
 * Produces a single A4 page with Helvetica text (WinAnsi / Latin-1 characters only).
 */
export function simplePdf(lines: { text: string; size?: number; bold?: boolean; gap?: number }[]): Buffer {
  // WinAnsiEncoding: Latin-1 characters map 1:1; a few common typographic characters are mapped explicitly.
  const WIN: Record<string, string> = { '–': '\x96', '—': '\x97', '‘': '\x91', '’': '\x92', '“': '\x93', '”': '\x94', '•': '\x95', '€': '\x80' }
  const esc = (s: string) => s.replace(/[\\()]/g, (c) => '\\' + c).replace(/[^\x20-\x7e\xa0-\xff]/g, (c) => WIN[c] ?? '?')
  let y = 800
  const ops: string[] = ['0.07 0.36 1 rg 0 812 595 30 re f', '0 0 0 rg']
  for (const l of lines) {
    const size = l.size ?? 11
    y -= l.gap ?? size + 7
    ops.push(`BT /${l.bold ? 'F2' : 'F1'} ${size} Tf 56 ${y} Td (${esc(l.text)}) Tj ET`)
  }
  ops.push('0.6 0.6 0.6 RG 56 60 m 539 60 l S')
  ops.push(`BT /F1 8 Tf 56 46 Td (${esc('Demonstration document - AURELIX Industrial Systems is a fictional company. Not a real product specification.')}) Tj ET`)
  const content = ops.join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
  ]
  let pdf = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'
  const offsets: number[] = []
  objects.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'))
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`
  })
  const xref = Buffer.byteLength(pdf, 'latin1')
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const o of offsets) pdf += `${String(o).padStart(10, '0')} 00000 n \n`
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(pdf, 'latin1')
}
