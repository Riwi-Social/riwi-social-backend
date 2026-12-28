import { Inject, Injectable, Optional } from '@nestjs/common';
import type {
  AiModerationProvider,
  AiModerationRequest,
  AiModerationResult,
} from '../ports/ai-moderation.provider.port.js';
import {
  buildModerationSystemPrompt,
  buildModerationUserPrompt,
  parseModerationJsonResponse,
} from '../utils/moderation-prompt.js';

export type ExternalAiVendor = 'gemini' | 'openai' | 'groq';

export interface ExternalApiModerationConfig {
  vendor: ExternalAiVendor;
  apiKey?: string;
  model: string;
  apiUrl?: string;
}

type FetchLike = typeof fetch;

const DEFAULT_MODELS: Record<ExternalAiVendor, string> = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o-mini',
  groq: 'llama-3.1-8b-instant',
};

export const EXTERNAL_AI_CONFIG_TOKEN = Symbol('EXTERNAL_AI_CONFIG_TOKEN');
export const EXTERNAL_AI_FETCH_TOKEN = Symbol('EXTERNAL_AI_FETCH_TOKEN');

@Injectable()
export class ExternalApiModerationAdapter implements AiModerationProvider {
  readonly providerName: string;
  private readonly config: ExternalApiModerationConfig;
  private readonly fetchFn: FetchLike;

  constructor(
    @Optional()
    @Inject(EXTERNAL_AI_CONFIG_TOKEN)
    config?: Partial<ExternalApiModerationConfig>,
    @Optional()
    @Inject(EXTERNAL_AI_FETCH_TOKEN)
    fetchFn: FetchLike = fetch,
  ) {
    const vendor = this.resolveVendor(
      config?.vendor ?? process.env.AI_MODERATION_EXTERNAL_VENDOR,
    );

    this.config = {
      vendor,
      apiKey: config?.apiKey ?? process.env.AI_MODERATION_API_KEY,
      model:
        config?.model ??
        process.env.AI_MODERATION_MODEL ??
        DEFAULT_MODELS[vendor],
      apiUrl: config?.apiUrl ?? process.env.AI_MODERATION_API_URL,
    };
    this.providerName = `external:${this.config.vendor}`;
    this.fetchFn = fetchFn;
  }

  async evaluate(request: AiModerationRequest): Promise<AiModerationResult> {
    const apiKey = this.config.apiKey?.trim();
    if (!apiKey) {
      throw new Error(
        'AI_MODERATION_API_KEY is not configured for external moderation provider.',
      );
    }

    const systemPrompt = buildModerationSystemPrompt(request.fewShotExamples);
    const userPrompt = buildModerationUserPrompt(request.text);

    const rawText =
      this.config.vendor === 'gemini'
        ? await this.callGemini(
            apiKey,
            systemPrompt,
            userPrompt,
            request.signal,
          )
        : await this.callOpenAiCompatible(
            apiKey,
            systemPrompt,
            userPrompt,
            request.signal,
          );

    return parseModerationJsonResponse(rawText, this.providerName);
  }

  private async callGemini(
    apiKey: string,
    systemPrompt: string,
    userPrompt: string,
    signal?: AbortSignal,
  ): Promise<string> {
    const endpoint =
      this.config.apiUrl?.trim() ||
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.config.model)}:generateContent`;

    const response = await this.fetchFn(endpoint, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`External Gemini API error (${response.status})`);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    return payload.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  }

  private async callOpenAiCompatible(
    apiKey: string,
    systemPrompt: string,
    userPrompt: string,
    signal?: AbortSignal,
  ): Promise<string> {
    const defaultUrl =
      this.config.vendor === 'groq'
        ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'https://api.openai.com/v1/chat/completions';

    const endpoint = this.config.apiUrl?.trim() || defaultUrl;

    const response = await this.fetchFn(endpoint, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(
        `External ${this.config.vendor} API error (${response.status})`,
      );
    }

    const payload = (await response.json()) as {
      choices?: Array<{
        message?: { content?: string | null };
      }>;
    };

    return payload.choices?.[0]?.message?.content ?? '';
  }

  private resolveVendor(rawVendor?: string): ExternalAiVendor {
    const normalized = rawVendor?.trim().toLowerCase();
    if (normalized === 'openai' || normalized === 'groq') {
      return normalized;
    }
    return 'gemini';
  }
}
