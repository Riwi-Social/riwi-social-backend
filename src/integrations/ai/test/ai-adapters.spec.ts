import { describe, expect, it, vi } from 'vitest';
import {
  BedrockModerationAdapter,
  type BedrockClientLike,
} from '../adapters/bedrock-moderation.adapter.js';
import { ExternalApiModerationAdapter } from '../adapters/external-api-moderation.adapter.js';
import { MockModerationAdapter } from '../adapters/mock-moderation.adapter.js';
import { parseModerationJsonResponse } from '../utils/moderation-prompt.js';

describe('AI Moderation Prompt & Adapters', () => {
  it('falls back safely to UNCERTAIN on malformed LLM output', () => {
    const parsed = parseModerationJsonResponse('not valid json', 'test');
    expect(parsed).toEqual({
      verdict: 'UNCERTAIN',
      confidence: 0,
      provider: 'test',
    });
  });

  it('evaluates via ExternalApiModerationAdapter (Gemini) with few-shot examples', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => {
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: '{"verdict":"SAFE","category":null,"confidence":0.97}',
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      );
    });

    const adapter = new ExternalApiModerationAdapter(
      {
        vendor: 'gemini',
        apiKey: 'test-key',
        model: 'gemini-2.5-flash',
      },
      fetchMock,
    );

    const result = await adapter.evaluate({
      text: 'Excelente proyecto integrador',
      fewShotExamples: [{ content: 'Buen avance', humanVerdict: 'SAFE' }],
    });

    expect(result.verdict).toBe('SAFE');
    expect(result.provider).toBe('external:gemini');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('throws when AI_MODERATION_API_KEY is missing in ExternalApiModerationAdapter', async () => {
    const adapter = new ExternalApiModerationAdapter({
      vendor: 'openai',
      apiKey: '',
    });

    await expect(adapter.evaluate({ text: 'hola' })).rejects.toThrow(
      /AI_MODERATION_API_KEY/,
    );
  });

  it('evaluates via BedrockModerationAdapter using ConverseCommand response', async () => {
    const sendMock = vi.fn<BedrockClientLike['send']>(async () => ({
      output: {
        message: {
          content: [
            {
              text: '{"verdict":"VIOLATION","category":"SPAM","confidence":0.88}',
            },
          ],
        },
      },
    }));

    const adapter = new BedrockModerationAdapter(
      { region: 'us-east-2', modelId: 'amazon.nova-micro-v1:0' },
      { send: sendMock },
    );

    const controller = new AbortController();
    const result = await adapter.evaluate({
      text: 'Compra seguidores aqui',
      signal: controller.signal,
    });

    expect(result).toEqual({
      verdict: 'VIOLATION',
      category: 'SPAM',
      confidence: 0.88,
      provider: 'bedrock',
    });
    expect(sendMock).toHaveBeenCalledTimes(1);
  });

  it('supports deterministic local testing with MockModerationAdapter', async () => {
    const adapter = new MockModerationAdapter();
    expect((await adapter.evaluate({ text: 'Hola clan' })).verdict).toBe(
      'SAFE',
    );
    expect(
      (await adapter.evaluate({ text: 'Prueba __uncertain__' })).verdict,
    ).toBe('UNCERTAIN');
    expect(
      (await adapter.evaluate({ text: 'Prueba __violation__' })).verdict,
    ).toBe('VIOLATION');
  });
});
