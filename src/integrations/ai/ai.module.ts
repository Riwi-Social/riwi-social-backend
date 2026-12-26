import { Module } from '@nestjs/common';
import { BedrockModerationAdapter } from './adapters/bedrock-moderation.adapter.js';
import { ExternalApiModerationAdapter } from './adapters/external-api-moderation.adapter.js';
import { MockModerationAdapter } from './adapters/mock-moderation.adapter.js';
import { AiModerationService } from './ai-moderation.service.js';
import {
  AI_MODERATION_PROVIDER_PORT,
  type AiModerationProvider,
} from './ports/ai-moderation.provider.port.js';

@Module({
  providers: [
    {
      provide: ExternalApiModerationAdapter,
      useFactory: () => new ExternalApiModerationAdapter(),
    },
    {
      provide: BedrockModerationAdapter,
      useFactory: () => new BedrockModerationAdapter(),
    },
    MockModerationAdapter,
    {
      provide: AI_MODERATION_PROVIDER_PORT,
      inject: [
        ExternalApiModerationAdapter,
        BedrockModerationAdapter,
        MockModerationAdapter,
      ],
      useFactory: (
        externalAdapter: ExternalApiModerationAdapter,
        bedrockAdapter: BedrockModerationAdapter,
        mockAdapter: MockModerationAdapter,
      ): AiModerationProvider => {
        const selected = (process.env.AI_MODERATION_PROVIDER ?? 'external')
          .trim()
          .toLowerCase();

        if (selected === 'bedrock') {
          return bedrockAdapter;
        }
        if (selected === 'mock') {
          return mockAdapter;
        }
        return externalAdapter;
      },
    },
    AiModerationService,
  ],
  exports: [AI_MODERATION_PROVIDER_PORT, AiModerationService],
})
export class AiModule {}
