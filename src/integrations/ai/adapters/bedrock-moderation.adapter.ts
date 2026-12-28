import {
  BedrockRuntimeClient,
  ConverseCommand,
} from '@aws-sdk/client-bedrock-runtime';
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

export interface BedrockModerationConfig {
  region: string;
  modelId: string;
}

export interface BedrockClientLike {
  send(
    command: ConverseCommand,
    options?: { abortSignal?: AbortSignal },
  ): Promise<{
    output?: {
      message?: {
        content?: Array<{ text?: string }>;
      };
    };
  }>;
}

const DEFAULT_BEDROCK_MODEL_ID = 'amazon.nova-micro-v1:0';

export const BEDROCK_AI_CONFIG_TOKEN = Symbol('BEDROCK_AI_CONFIG_TOKEN');
export const BEDROCK_AI_CLIENT_TOKEN = Symbol('BEDROCK_AI_CLIENT_TOKEN');

@Injectable()
export class BedrockModerationAdapter implements AiModerationProvider {
  readonly providerName = 'bedrock';
  private readonly config: BedrockModerationConfig;
  private readonly client: BedrockClientLike;

  constructor(
    @Optional()
    @Inject(BEDROCK_AI_CONFIG_TOKEN)
    config?: Partial<BedrockModerationConfig>,
    @Optional()
    @Inject(BEDROCK_AI_CLIENT_TOKEN)
    client?: BedrockClientLike,
  ) {
    this.config = {
      region:
        config?.region ??
        process.env.AI_MODERATION_BEDROCK_REGION ??
        process.env.AWS_REGION ??
        'us-east-2',
      modelId:
        config?.modelId ??
        process.env.AI_MODERATION_BEDROCK_MODEL ??
        DEFAULT_BEDROCK_MODEL_ID,
    };

    this.client =
      client ??
      new BedrockRuntimeClient({
        region: this.config.region,
      });
  }

  async evaluate(request: AiModerationRequest): Promise<AiModerationResult> {
    const command = new ConverseCommand({
      modelId: this.config.modelId,
      system: [{ text: buildModerationSystemPrompt(request.fewShotExamples) }],
      messages: [
        {
          role: 'user',
          content: [{ text: buildModerationUserPrompt(request.text) }],
        },
      ],
      inferenceConfig: {
        temperature: 0,
        maxTokens: 150,
      },
    });

    const response = await this.client.send(command, {
      abortSignal: request.signal,
    });

    const rawText =
      response.output?.message?.content
        ?.map((block) => block.text ?? '')
        .join('\n') ?? '';

    return parseModerationJsonResponse(rawText, this.providerName);
  }
}
