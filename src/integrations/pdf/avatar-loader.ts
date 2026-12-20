import { isIP } from 'node:net';
import sharp from 'sharp';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 3000;
const AVATAR_SIZE_PX = 240;

function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (isIP(host) === 0) return false;
  return (
    /^(127\.|10\.|0\.|169\.254\.|192\.168\.)/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === '::1' ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('fe80')
  );
}

/**
 * Downloads an avatar and converts it to PNG (PDFKit does not read WebP).
 * Returns null on any failure so the CV is still generated without a photo.
 * Only public https URLs are fetched, to avoid SSRF through a user-controlled
 * avatar_url.
 */
export async function loadAvatarPng(
  avatarUrl: string | null,
): Promise<Buffer | null> {
  if (!avatarUrl) return null;
  try {
    const url = new URL(avatarUrl);
    if (url.protocol !== 'https:' || isBlockedHost(url.hostname)) return null;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      redirect: 'error',
    });
    if (!response.ok) return null;

    const declared = Number(response.headers.get('content-length') ?? 0);
    if (declared > MAX_AVATAR_BYTES) return null;
    const raw = Buffer.from(await response.arrayBuffer());
    if (raw.length > MAX_AVATAR_BYTES) return null;

    return await sharp(raw)
      .resize(AVATAR_SIZE_PX, AVATAR_SIZE_PX, { fit: 'cover' })
      .png()
      .toBuffer();
  } catch {
    return null;
  }
}
