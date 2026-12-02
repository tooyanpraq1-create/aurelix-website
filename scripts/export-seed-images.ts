/**
 * Converts the Blender renders in scripts/render/out/*.png into compact WebP seed assets
 * (scripts/seed-assets/images/*.webp) that are committed with the source code.
 * Usage: npx tsx scripts/export-seed-images.ts
 */
import { mkdir, readdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const SRC = path.join(process.cwd(), 'scripts/render/out')
const OUT = path.join(process.cwd(), 'scripts/seed-assets/images')

async function main() {
  await mkdir(OUT, { recursive: true })
  const files = (await readdir(SRC)).filter((f) => f.endsWith('.png')).sort()
  if (files.length === 0) throw new Error(`No PNG renders found in ${SRC}`)
  for (const file of files) {
    const name = file.replace(/\.png$/, '')
    const info = await sharp(path.join(SRC, file)).webp({ quality: 90, effort: 5 }).toFile(path.join(OUT, `${name}.webp`))
    console.log(`${name}.webp  ${info.width}×${info.height}  ${(info.size / 1024).toFixed(0)} KB`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
