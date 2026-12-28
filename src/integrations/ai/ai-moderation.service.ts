import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { PostStatus } from '../../shared/enums/domain.enums.js';
import {
  AI_MODERATION_PROVIDER_PORT,
  type AiFewShotExample,
  type AiModerationCategory,
  type AiModerationProvider,
  type AiVerdict,
} from './ports/ai-moderation.provider.port.js';
import { sanitizeTextForAi } from './utils/pii-sanitizer.js';

export const POST_MODERATION_TIMEOUT_MS = 2500;
export const CHAT_MODERATION_TIMEOUT_MS = 5000;

export interface PostModerationOutcome {
  readonly status: PostStatus;
  readonly verdict: AiVerdict;
  readonly category?: AiModerationCategory;
  readonly confidence: number;
  readonly provider: string;
  readonly reportedAt: Date | null;
  readonly timedOut: boolean;
  readonly failedSafe: boolean;
}

export interface ChatModerationOutcome {
  readonly isFlagged: boolean;
  readonly verdict: AiVerdict;
  readonly category?: AiModerationCategory;
  readonly confidence: number;
  readonly provider: string;
  readonly timedOut: boolean;
  readonly failedSafe: boolean;
}

class ModerationTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`AI moderation timed out after ${timeoutMs}ms`);
  }
}

export const AI_POST_TIMEOUT_TOKEN = Symbol('AI_POST_TIMEOUT_TOKEN');
export const AI_CHAT_TIMEOUT_TOKEN = Symbol('AI_CHAT_TIMEOUT_TOKEN');

@Injectable()
export class AiModerationService {
  private readonly logger = new Logger(AiModerationService.name);
  private readonly postTimeoutMs: number;
  private readonly chatTimeoutMs: number;

  constructor(
    @Inject(AI_MODERATION_PROVIDER_PORT)
    private readonly provider: AiModerationProvider,
    @Optional() @Inject(AI_POST_TIMEOUT_TOKEN) postTimeoutMs?: number,
    @Optional() @Inject(AI_CHAT_TIMEOUT_TOKEN) chatTimeoutMs?: number,
  ) {
    this.postTimeoutMs =
      postTimeoutMs ??
      this.resolvePositiveMs(
        process.env.AI_MODERATION_POST_TIMEOUT_MS,
        POST_MODERATION_TIMEOUT_MS,
      );
    this.chatTimeoutMs =
      chatTimeoutMs ??
      this.resolvePositiveMs(
        process.env.AI_MODERATION_CHAT_TIMEOUT_MS,
        CHAT_MODERATION_TIMEOUT_MS,
      );
  }

  /**
   * Synchronous preventive moderation for posts (HU-17 / RN-09).
   * Enforces a strict 2.5s timeout and fails safe to UNDER_REVIEW on errors/timeouts.
   */
  async evaluatePostContent(
    rawContent: string,
    fewShotExamples?: readonly AiFewShotExample[],
  ): Promise<PostModerationOutcome> {
    const sanitizedText = sanitizeTextForAi(rawContent);
    if (!sanitizedText) {
      return {
        status: PostStatus.UNDER_REVIEW,
        verdict: 'UNCERTAIN',
        confidence: 0,
        provider: this.provider.providerName,
        reportedAt: null,
        timedOut: false,
        failedSafe: false,
      };
    }

    const evaluation = await this.evaluateWithTimeout(
      sanitizedText,
      this.postTimeoutMs,
      fewShotExamples,
    );

    if (evaluation.verdict === 'SAFE') {
      return {
        status: PostStatus.PUBLISHED,
        verdict: evaluation.verdict,
        confidence: evaluation.confidence,
        provider: evaluation.provider,
        reportedAt: null,
        timedOut: false,
        failedSafe: false,
      };
    }

    if (evaluation.verdict === 'VIOLATION') {
      return {
        status: PostStatus.REPORTED,
        verdict: evaluation.verdict,
        ...(evaluation.category ? { category: evaluation.category } : {}),
        confidence: evaluation.confidence,
        provider: evaluation.provider,
        reportedAt: new Date(),
        timedOut: false,
        failedSafe: false,
      };
    }

    return {
      status: PostStatus.UNDER_REVIEW,
      verdict: 'UNCERTAIN',
      ...(evaluation.category ? { category: evaluation.category } : {}),
      confidence: evaluation.confidence,
      provider: evaluation.provider,
      reportedAt: null,
      timedOut: evaluation.timedOut,
      failedSafe: evaluation.failedSafe,
    };
  }

  /**
   * Asynchronous silent moderation helper for chat messages (HU-24 / RN-10).
   */
  async evaluateChatMessage(
    rawContent: string,
    fewShotExamples?: readonly AiFewShotExample[],
  ): Promise<ChatModerationOutcome> {
    const sanitizedText = sanitizeTextForAi(rawContent);
    if (!sanitizedText) {
      return {
        isFlagged: false,
        verdict: 'SAFE',
        confidence: 1,
        provider: this.provider.providerName,
        timedOut: false,
        failedSafe: false,
      };
    }

    const evaluation = await this.evaluateWithTimeout(
      sanitizedText,
      this.chatTimeoutMs,
      fewShotExamples,
    );

    return {
      isFlagged: evaluation.verdict === 'VIOLATION',
      verdict: evaluation.verdict,
      ...(evaluation.category ? { category: evaluation.category } : {}),
      confidence: evaluation.confidence,
      provider: evaluation.provider,
      timedOut: evaluation.timedOut,
      failedSafe: evaluation.failedSafe,
    };
  }

  private async evaluateWithTimeout(
    sanitizedText: string,
    timeoutMs: number,
    fewShotExamples?: readonly AiFewShotExample[],
  ): Promise<{
    verdict: AiVerdict;
    category?: AiModerationCategory;
    confidence: number;
    provider: string;
    timedOut: boolean;
    failedSafe: boolean;
  }> {
    const controller = new AbortController();
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const timeoutPromise = new Promise<never>((_, reject) => {
      timerId = setTimeout(() => {
        controller.abort();
        reject(new ModerationTimeoutError(timeoutMs));
      }, timeoutMs);
    });

    try {
      const result = await Promise.race([
        this.provider.evaluate({
          text: sanitizedText,
          fewShotExamples,
          signal: controller.signal,
        }),
        timeoutPromise,
      ]);

      return {
        ...result,
        timedOut: false,
        failedSafe: false,
      };
    } catch (error) {
      const timedOut = error instanceof ModerationTimeoutError;
      const reason =
        error instanceof Error ? error.message : 'Unknown AI error';
      this.logger.warn(
        `AI moderation fail-safe triggered (${this.provider.providerName}): ${reason}`,
      );

      return {
        verdict: 'UNCERTAIN',
        confidence: 0,
        provider: this.provider.providerName,
        timedOut,
        failedSafe: true,
      };
    } finally {
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
    }
  }

  private resolvePositiveMs(rawValue: string | undefined, fallback: number) {
    const parsed = Number(rawValue);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  }
}
