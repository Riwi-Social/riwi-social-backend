export type AiVerdict = 'SAFE' | 'UNCERTAIN' | 'VIOLATION';

export type AiModerationCategory = 'VIOLENCE' | 'INSULTS' | 'EXPLICIT' | 'SPAM';

export interface AiFewShotExample {
  readonly content: string;
  readonly humanVerdict: AiVerdict;
}

export interface AiModerationRequest {
  readonly text: string;
  readonly fewShotExamples?: readonly AiFewShotExample[];
  readonly signal?: AbortSignal;
}

export interface AiModerationResult {
  readonly verdict: AiVerdict;
  readonly category?: AiModerationCategory;
  readonly confidence: number;
  readonly provider: string;
}

export const AI_MODERATION_PROVIDER_PORT = Symbol(
  'AI_MODERATION_PROVIDER_PORT',
);

export interface AiModerationProvider {
  readonly providerName: string;
  evaluate(request: AiModerationRequest): Promise<AiModerationResult>;
}
