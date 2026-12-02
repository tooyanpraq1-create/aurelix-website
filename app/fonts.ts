import localFont from 'next/font/local'

/** Self-hosted fonts (no third-party requests). Archivo variable incl. width axis for expanded headings. */
export const archivo = localFont({
  src: [
    { path: '../node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2', style: 'normal' },
    { path: '../node_modules/@fontsource-variable/archivo/files/archivo-latin-ext-wdth-normal.woff2', style: 'normal' },
  ],
  weight: '100 900',
  variable: '--font-archivo',
  display: 'swap',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
  fallback: ['Arial', 'Helvetica', 'sans-serif'],
  adjustFontFallback: 'Arial',
})

export const plexThai = localFont({
  src: [
    { path: '../node_modules/@fontsource/ibm-plex-sans-thai/files/ibm-plex-sans-thai-thai-400-normal.woff2', weight: '400' },
    { path: '../node_modules/@fontsource/ibm-plex-sans-thai/files/ibm-plex-sans-thai-thai-500-normal.woff2', weight: '500' },
    { path: '../node_modules/@fontsource/ibm-plex-sans-thai/files/ibm-plex-sans-thai-thai-600-normal.woff2', weight: '600' },
    { path: '../node_modules/@fontsource/ibm-plex-sans-thai/files/ibm-plex-sans-thai-thai-700-normal.woff2', weight: '700' },
  ],
  variable: '--font-plex-thai',
  display: 'swap',
  preload: false,
  fallback: ['Tahoma', 'sans-serif'],
})

export const plexMono = localFont({
  src: [
    { path: '../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2', weight: '400' },
    { path: '../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2', weight: '500' },
  ],
  variable: '--font-plex-mono',
  display: 'swap',
  fallback: ['ui-monospace', 'monospace'],
})

export const fontVariables = `${archivo.variable} ${plexThai.variable} ${plexMono.variable}`
