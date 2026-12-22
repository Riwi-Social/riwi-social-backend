const MAX_AI_TEXT_LENGTH = 4000;

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const UUID_REGEX =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi;
const PHONE_REGEX = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const MENTION_REGEX = /(^|\s)@[a-zA-Z0-9._-]+/g;

/**
 * Strips common PII patterns before sending user-authored text to external AI providers.
 */
export function sanitizeTextForAi(rawText: string): string {
  const redacted = rawText
    .replace(EMAIL_REGEX, '[EMAIL]')
    .replace(UUID_REGEX, '[ID]')
    .replace(PHONE_REGEX, '[PHONE]')
    .replace(MENTION_REGEX, '$1[USER]')
    .replace(/\s+/g, ' ')
    .trim();

  if (redacted.length <= MAX_AI_TEXT_LENGTH) {
    return redacted;
  }

  return redacted.slice(0, MAX_AI_TEXT_LENGTH).trimEnd();
}
