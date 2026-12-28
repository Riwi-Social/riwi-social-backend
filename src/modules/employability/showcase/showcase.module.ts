import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TalentShortlistItem } from './entities/talent-shortlist-item.entity.js';
import { TalentShortlist } from './entities/talent-shortlist.entity.js';
import { ShortlistTokenGuard } from './guards/shortlist-token.guard.js';
import { SHOWCASE_REPOSITORY_PORT } from './ports/showcase.repository.port.js';
import { ShowcaseController } from './showcase.controller.js';
import { ShowcaseService } from './showcase.service.js';
import { TypeOrmShowcaseRepository } from './typeorm-showcase.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([TalentShortlist, TalentShortlistItem])],
  controllers: [ShowcaseController],
  providers: [
    ShowcaseService,
    ShortlistTokenGuard,
    TypeOrmShowcaseRepository,
    {
      provide: SHOWCASE_REPOSITORY_PORT,
      useExisting: TypeOrmShowcaseRepository,
    },
  ],
  exports: [ShowcaseService, ShortlistTokenGuard, SHOWCASE_REPOSITORY_PORT],
})
export class ShowcaseModule {}
