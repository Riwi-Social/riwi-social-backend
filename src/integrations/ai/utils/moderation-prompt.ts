import type {
  AiFewShotExample,
  AiModerationCategory,
  AiModerationResult,
  AiVerdict,
} from '../ports/ai-moderation.provider.port.js';
import { sanitizeTextForAi } from './pii-sanitizer.js';

const VALID_VERDICTS: ReadonlySet<AiVerdict> = new Set([
  'SAFE',
  'UNCERTAIN',
  'VIOLATION',
]);

const VALID_CATEGORIES: ReadonlySet<AiModerationCategory> = new Set([
  'VIOLENCE',
  'INSULTS',
  'EXPLICIT',
  'SPAM',
]);

export function buildModerationSystemPrompt(
  fewShotExamples?: readonly AiFewShotExample[],
): string {
  const baseInstructions = [
    'You are a strict content moderation classifier for Riwi Social, an educational developer community.',
    'Classify the given text into exactly one verdict:',
    '- SAFE: constructive, technical, academic, or normal community discussion.',
    '- UNCERTAIN: ambiguous, unclear sarcasm, or borderline text needing human review.',
    '- VIOLATION: hate speech, verbal aggression/insults, threats/violence, explicit adult content, or spam/scams.',
    'Respond strictly as compact JSON: {"verdict":"SAFE|UNCERTAIN|VIOLATION","category":"VIOLENCE|INSULTS|EXPLICIT|SPAM|null","confidence":0.0}.',
  ];

  if (!fewShotExamples || fewShotExamples.length === 0) {
    return baseInstructions.join('\n');
  }

  const examplesBlock = fewShotExamples
    .slice(0, 6)
    .map((example, idx) => {
      const cleanSnippet = sanitizeTextForAi(example.content).slice(0, 300);
      return `Example ${idx + 1}: text="${cleanSnippet}" -> humanVerdict=${example.humanVerdict}`;
    })
    .join('\n');

  return `${baseInstructions.join('\n')}\n\nRecent human moderation decisions:\n${examplesBlock}`;
}

export function buildModerationUserPrompt(sanitizedText: string): string {
  return `Evaluate the following community message for moderation:\n"""\n${sanitizedText}\n"""`;
}

export function parseModerationJsonResponse(
  rawOutput: string,
  providerName: string,
): AiModerationResult {
  const trimmed = rawOutput.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);

  if (!jsonMatch) {
    return {
      verdict: 'UNCERTAIN',
      confidence: 0,
      provider: providerName,
    };
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]) as {
      verdict?: unknown;
      category?: unknown;
      confidence?: unknown;
    };

    const normalizedVerdict =
      typeof parsed.verdict === 'string'
        ? (parsed.verdict.toUpperCase() as AiVerdict)
        : null;

    if (!normalizedVerdict || !VALID_VERDICTS.has(normalizedVerdict)) {
      return {
        verdict: 'UNCERTAIN',
        confidence: 0,
        provider: providerName,
      };
    }

    const normalizedCategory =
      typeof parsed.category === 'string'
        ? (parsed.category.toUpperCase() as AiModerationCategory)
        : undefined;

    const category =
      normalizedCategory && VALID_CATEGORIES.has(normalizedCategory)
        ? normalizedCategory
        : undefined;

    const rawConfidence =
      typeof parsed.confidence === 'number' &&
      Number.isFinite(parsed.confidence)
        ? parsed.confidence
        : 0.5;
    const confidence = Math.min(1, Math.max(0, rawConfidence));

    return {
      verdict: normalizedVerdict,
      ...(category ? { category } : {}),
      confidence,
      provider: providerName,
    };
  } catch {
    return {
      verdict: 'UNCERTAIN',
      confidence: 0,
      provider: providerName,
    };
  }
}
