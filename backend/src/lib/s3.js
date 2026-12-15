import crypto from 'node:crypto'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import sharp from 'sharp'

const client = new S3Client({ region: process.env.AWS_REGION })

// Product photos are shown as WebP copies (much smaller files). The original
// upload is always kept at products/<name>.<ext>; its WebP copy is saved at
// products/webp/<name>.webp. Same settings as the one-off bulk conversion.
const WEBP_OPTIONS = { quality: 85, effort: 4, smartSubsample: true }
const CACHE_CONTROL = 'public, max-age=31536000, immutable'

function bucket() {
  if (!process.env.AWS_S3_BUCKET) throw new Error('AWS_S3_BUCKET is not set')
  return process.env.AWS_S3_BUCKET
}

const publicUrl = key => `https://${bucket()}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`

// Saves the original photo, then (for PNG and JPEG) a WebP copy, and returns
// the link to show: the WebP copy, or the original if the copy couldn't be made.
export async function uploadImageToS3(buffer, type) {
  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`
  const key = `products/${name}${type.ext}`
  await client.send(new PutObjectCommand({
    Bucket: bucket(),
    Key: key,
    Body: buffer,
    ContentType: type.mime,
  }))
  if (type.mime === 'image/webp') return publicUrl(key)

  try {
    const webp = await sharp(buffer).webp(WEBP_OPTIONS).toBuffer()
    const webpKey = `products/webp/${name}.webp`
    await client.send(new PutObjectCommand({
      Bucket: bucket(),
      Key: webpKey,
      Body: webp,
      ContentType: 'image/webp',
      CacheControl: CACHE_CONTROL,
    }))
    return publicUrl(webpKey)
  } catch (err) {
    console.error(`WebP copy failed for ${key}: ${err.message}`)
    return publicUrl(key)
  }
}
