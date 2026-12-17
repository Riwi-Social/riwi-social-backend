import { extname } from 'node:path';
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import sharp from 'sharp';

export interface S3EventRecordLite {
  s3: {
    bucket: { name: string };
    object: { key: string };
  };
}

export interface S3EventLite {
  Records: S3EventRecordLite[];
}

export interface ImageOptimizerLambdaOptions {
  s3Client?: S3Client;
  webpQuality?: number;
}

const DEFAULT_WEBP_QUALITY = 80;

export function buildOptimizedKey(rawKey: string): string {
  const decodedKey = decodeURIComponent(rawKey.replace(/\+/g, ' '));
  const withoutRawPrefix = decodedKey.replace(
    /^uploads\/raw\//,
    'uploads/optimized/',
  );
  const currentExt = extname(withoutRawPrefix);

  return currentExt
    ? `${withoutRawPrefix.slice(0, -currentExt.length)}.webp`
    : `${withoutRawPrefix}.webp`;
}

async function streamToBuffer(body: unknown): Promise<Buffer> {
  if (!body) {
    throw new Error('Empty S3 object body');
  }

  if (Buffer.isBuffer(body)) {
    return body;
  }

  if (
    typeof body === 'object' &&
    'transformToByteArray' in body &&
    typeof (body as { transformToByteArray: () => Promise<Uint8Array> })
      .transformToByteArray === 'function'
  ) {
    const bytes = await (
      body as { transformToByteArray: () => Promise<Uint8Array> }
    ).transformToByteArray();
    return Buffer.from(bytes);
  }

  throw new Error('Unsupported S3 object body stream');
}

function resolveS3Client(override?: S3Client): S3Client {
  if (override) {
    return override;
  }

  return new S3Client({
    region: process.env.AWS_REGION ?? 'us-east-1',
  });
}

function resolveWebpQuality(override?: number): number {
  if (
    typeof override === 'number' &&
    Number.isFinite(override) &&
    override > 0
  ) {
    return override;
  }

  const envQuality = Number(process.env.WEBP_QUALITY);
  if (Number.isFinite(envQuality) && envQuality > 0) {
    return envQuality;
  }

  return DEFAULT_WEBP_QUALITY;
}

export async function handler(
  event: S3EventLite,
  options?: ImageOptimizerLambdaOptions,
): Promise<void> {
  const s3Client = resolveS3Client(options?.s3Client);
  const quality = resolveWebpQuality(options?.webpQuality);

  for (const record of event.Records ?? []) {
    const bucket = record.s3.bucket.name;
    const rawKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));

    if (!rawKey.startsWith('uploads/raw/')) {
      continue;
    }

    const getResponse = await s3Client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: rawKey,
      }),
    );

    const sourceBuffer = await streamToBuffer(getResponse.Body);
    const optimizedBuffer = await sharp(sourceBuffer)
      .rotate()
      .webp({ quality })
      .toBuffer();

    const optimizedKey = buildOptimizedKey(rawKey);

    await s3Client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: optimizedKey,
        Body: optimizedBuffer,
        ContentType: 'image/webp',
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );
  }
}
