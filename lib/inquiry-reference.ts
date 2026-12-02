/** Human-friendly reference shown to the visitor and in the admin inbox. */
export function inquiryReference(id: number) {
  return `INQ-${String(id).padStart(6, '0')}`
}
