import {
  S3Client,
  PutObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3'
import type { ChartFormat } from './render'

let _s3: S3Client | null = null

export function getS3(): S3Client {
  if (!_s3) {
    const accountId = process.env['R2_ACCOUNT_ID']
    const accessKeyId = process.env['R2_ACCESS_KEY_ID']
    const secretAccessKey = process.env['R2_SECRET_ACCESS_KEY']

    if (!accountId || !accessKeyId || !secretAccessKey) {
      throw new Error('R2 credentials not configured')
    }

    _s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    })
  }
  return _s3
}

const MIME_MAP: Record<ChartFormat, string> = {
  png: 'image/png',
  webp: 'image/webp',
  svg: 'image/svg+xml',
}

export async function uploadToR2(params: {
  key: string
  buffer: Buffer
  format: ChartFormat
}): Promise<string> {
  const s3 = getS3()
  const bucket = process.env['R2_BUCKET_NAME'] ?? 'chartkit-images'
  const publicUrl = process.env['R2_PUBLIC_URL'] ?? ''

  const contentType = MIME_MAP[params.format]

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.buffer,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  )

  return `${publicUrl}/${params.key}`
}

export async function fileExistsInR2(key: string): Promise<boolean> {
  const s3 = getS3()
  const bucket = process.env['R2_BUCKET_NAME'] ?? 'chartkit-images'

  try {
    await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }))
    return true
  } catch {
    return false
  }
}
