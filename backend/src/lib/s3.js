import crypto from 'node:crypto'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'

const client = new S3Client({ region: process.env.AWS_REGION })

function bucket() {
  if (!process.env.AWS_S3_BUCKET) throw new Error('AWS_S3_BUCKET is not set')
  return process.env.AWS_S3_BUCKET
}

export async function uploadImageToS3(buffer, type) {
  const key = `products/${Date.now()}-${crypto.randomBytes(8).toString('hex')}${type.ext}`
  await client.send(new PutObjectCommand({
    Bucket: bucket(),
    Key: key,
    Body: buffer,
    ContentType: type.mime,
  }))
  return `https://${bucket()}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`
}
