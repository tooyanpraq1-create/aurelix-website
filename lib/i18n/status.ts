import type { Locale } from './config'

/**
 * Strings needed by client-side error boundaries, which cannot receive server props.
 * Kept separate so the full dictionary is not shipped to the browser; dictionary.ts reuses them.
 */
export const STATUS_STRINGS: Record<Locale, { errorTitle: string; errorBody: string; tryAgain: string; backHome: string; errorReference: string }> = {
  en: {
    errorTitle: 'Something went wrong',
    errorBody: 'An unexpected error occurred. Please try again. If the problem continues, contact us.',
    tryAgain: 'Try again',
    backHome: 'Back to home',
    errorReference: 'Error reference',
  },
  th: {
    errorTitle: 'เกิดข้อผิดพลาด',
    errorBody: 'เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง หากยังพบปัญหา โปรดติดต่อเรา',
    tryAgain: 'ลองอีกครั้ง',
    backHome: 'กลับหน้าแรก',
    errorReference: 'รหัสอ้างอิงข้อผิดพลาด',
  },
}
