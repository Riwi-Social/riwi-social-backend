import { Injectable } from '@nestjs/common';
import type {
  AiModerationProvider,
  AiModerationRequest,
  AiModerationResult,
} from '../ports/ai-moderation.provider.port.js';

const VIOLATION_MARKERS = ['__violation__', 'idiota', 'estupido', 'amenaza'];
const UNCERTAIN_MARKERS = ['__uncertain__'];

@Injectable()
export class MockModerationAdapter implements AiModerationProvider {
  readonly providerName = 'mock';

  async evaluate(request: AiModerationRequest): Promise<AiModerationResult> {
    const normalized = request.text.toLowerCase();

    if (VIOLATION_MARKERS.some((marker) => normalized.includes(marker))) {
      return {
        verdict: 'VIOLATION',
        category: 'INSULTS',
        confidence: 0.95,
        provider: this.providerName,
      };
    }

    if (UNCERTAIN_MARKERS.some((marker) => normalized.includes(marker))) {
      return {
        verdict: 'UNCERTAIN',
        confidence: 0.45,
        provider: this.providerName,
      };
    }

    return {
      verdict: 'SAFE',
      confidence: 0.98,
      provider: this.providerName,
    };
  }
}
