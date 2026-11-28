import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
export const uploadDir = path.resolve(here, '..', '..', process.env.UPLOAD_DIR || 'uploads')
fs.mkdirSync(uploadDir, { recursive: true })

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

// The extension is chosen from the bytes, never from the uploaded filename.
const IMAGE_TYPES = [
  {
    ext: '.jpg',
    mime: 'image/jpeg',
    matches: b => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: '.png',
    mime: 'image/png',
    matches: b => b.length >= 8 && b.subarray(0, 8).equals(PNG_SIGNATURE),
  },
  {
    ext: '.webp',
    mime: 'image/webp',
    matches: b => b.length >= 12
      && b.subarray(0, 4).toString('ascii') === 'RIFF'
      && b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
]

export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer)) return null
  return IMAGE_TYPES.find(type => type.matches(buffer)) ?? null
}

export function saveImage(buffer, type) {
  const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${type.ext}`
  fs.writeFileSync(path.join(uploadDir, filename), buffer)
  return filename
}
