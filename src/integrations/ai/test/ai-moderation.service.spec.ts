import { describe, expect, it, vi } from 'vitest';
import { PostStatus } from '../../../shared/enums/domain.enums.js';
import { AiModerationService } from '../ai-moderation.service.js';
import type {
  AiModerationProvider,
  AiModerationRequest,
} from '../ports/ai-moderation.provider.port.js';
import { sanitizeTextForAi } from '../utils/pii-sanitizer.js';

describe('sanitizeTextForAi', () => {
  it('redacts emails, UUIDs, phone numbers and @mentions before sending to AI', () => {
    const raw =
      'Contactame en coder@riwi.io o +57 300 123 4567 con @mentor y ref 550e8400-e29b-41d4-a716-446655440000';

    const sanitized = sanitizeTextForAi(raw);

    expect(sanitized).not.toContain('coder@riwi.io');
    expect(sanitized).not.toContain('300 123 4567');
    expect(sanitized).not.toContain('@mentor');
    expect(sanitized).not.toContain('550e8400-e29b-41d4-a716-446655440000');
    expect(sanitized).toContain('[EMAIL]');
    expect(sanitized).toContain('[PHONE]');
    expect(sanitized).toContain('[USER]');
    expect(sanitized).toContain('[ID]');
  });
});

describe('AiModerationService', () => {
  it('maps SAFE verdict to PUBLISHED without reportedAt', async () => {
    const evaluateMock = vi.fn<AiModerationProvider['evaluate']>(async () => ({
      verdict: 'SAFE',
      confidence: 0.99,
      provider: 'external:gemini',
    }));
    const service = new AiModerationService({
      providerName: 'external:gemini',
      evaluate: evaluateMock,
    });

    const outcome = await service.evaluatePostContent(
      'Comparto mis apuntes de NestJS para el PI de @juan (juan@riwi.io)',
    );

    expect(outcome.status).toBe(PostStatus.PUBLISHED);
    expect(outcome.verdict).toBe('SAFE');
    expect(outcome.reportedAt).toBeNull();
    expect(outcome.failedSafe).toBe(false);
    expect(evaluateMock).toHaveBeenCalledTimes(1);
    const forwardedRequest = evaluateMock.mock.calls[0]?.[0];
    expect(forwardedRequest?.text).not.toContain('juan@riwi.io');
    expect(forwardedRequest?.text).not.toContain('@juan');
  });

  it('maps VIOLATION verdict to REPORTED with reportedAt timestamp', async () => {
    const service = new AiModerationService({
      providerName: 'bedrock',
      evaluate: vi.fn<AiModerationProvider['evaluate']>(async () => ({
        verdict: 'VIOLATION',
        category: 'INSULTS',
        confidence: 0.92,
        provider: 'bedrock',
      })),
    });

    const outcome = await service.evaluatePostContent('Texto ofensivo');

    expect(outcome.status).toBe(PostStatus.REPORTED);
    expect(outcome.verdict).toBe('VIOLATION');
    expect(outcome.category).toBe('INSULTS');
    expect(outcome.reportedAt).toBeInstanceOf(Date);
    expect(outcome.failedSafe).toBe(false);
  });

  it('fails safe to UNDER_REVIEW and aborts request when provider exceeds timeout', async () => {
    let wasAborted = false;
    const slowProvider: AiModerationProvider = {
      providerName: 'external:gemini',
      evaluate: (request: AiModerationRequest) =>
        new Promise((resolve) => {
          request.signal?.addEventListener('abort', () => {
            wasAborted = true;
          });
          setTimeout(() => {
            resolve({
              verdict: 'SAFE',
              confidence: 1,
              provider: 'external:gemini',
            });
          }, 250);
        }),
    };

    const service = new AiModerationService(slowProvider, 30, 50);
    const outcome = await service.evaluatePostContent('Texto lento');

    expect(wasAborted).toBe(true);
    expect(outcome.status).toBe(PostStatus.UNDER_REVIEW);
    expect(outcome.verdict).toBe('UNCERTAIN');
    expect(outcome.timedOut).toBe(true);
    expect(outcome.failedSafe).toBe(true);
  });

  it('fails safe to UNDER_REVIEW when provider throws an unexpected error', async () => {
    const service = new AiModerationService({
      providerName: 'external:openai',
      evaluate: vi.fn<AiModerationProvider['evaluate']>(async () => {
        throw new Error('Upstream 503');
      }),
    });

    const outcome = await service.evaluatePostContent('Publicacion normal');

    expect(outcome.status).toBe(PostStatus.UNDER_REVIEW);
    expect(outcome.verdict).toBe('UNCERTAIN');
    expect(outcome.timedOut).toBe(false);
    expect(outcome.failedSafe).toBe(true);
  });

  it('evaluates chat messages with silent flagging and fail-safe indicator', async () => {
    const violationService = new AiModerationService({
      providerName: 'mock',
      evaluate: vi.fn<AiModerationProvider['evaluate']>(async () => ({
        verdict: 'VIOLATION',
        category: 'INSULTS',
        confidence: 0.9,
        provider: 'mock',
      })),
    });

    const flagged = await violationService.evaluateChatMessage('Agresion');
    expect(flagged.isFlagged).toBe(true);
    expect(flagged.failedSafe).toBe(false);

    const errorService = new AiModerationService({
      providerName: 'mock',
      evaluate: vi.fn<AiModerationProvider['evaluate']>(async () => {
        throw new Error('Network error');
      }),
    });

    const failed = await errorService.evaluateChatMessage('Hola equipo');
    expect(failed.isFlagged).toBe(false);
    expect(failed.failedSafe).toBe(true);
  });
});
