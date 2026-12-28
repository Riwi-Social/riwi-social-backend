import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CreateShowcaseSelectionsDto } from './dto/create-showcase-selections.dto.js';
import {
  ShowcaseResponseDto,
  ShowcaseSelectionsResponseDto,
} from './dto/showcase-response.dto.js';
import {
  ShortlistTokenGuard,
  type ShowcaseRequest,
} from './guards/shortlist-token.guard.js';
import { ShowcaseService } from './showcase.service.js';

@ApiTags('Showcase')
@UseGuards(ShortlistTokenGuard)
@Controller('showcase')
export class ShowcaseController {
  constructor(private readonly showcaseService: ShowcaseService) {}

  @Get(':token')
  @ApiOperation({
    summary:
      'Retrieve public corporate shortlist candidates by cryptographic share token',
  })
  @ApiOkResponse({ type: ShowcaseResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Invalid, revoked, or expired shortlist token',
  })
  getShowcase(@Req() req: ShowcaseRequest): Promise<ShowcaseResponseDto> {
    return this.showcaseService.getShowcase(req.shortlist!);
  }

  @Post(':token/selections')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Persist candidates selected for interview and notify Employability Admin',
  })
  @ApiOkResponse({ type: ShowcaseSelectionsResponseDto })
  @ApiUnauthorizedResponse({
    description: 'Invalid, revoked, or expired shortlist token',
  })
  @ApiBadRequestResponse({
    description: 'Selected candidate does not belong to this shortlist',
  })
  saveSelections(
    @Req() req: ShowcaseRequest,
    @Body() dto: CreateShowcaseSelectionsDto,
  ): Promise<ShowcaseSelectionsResponseDto> {
    return this.showcaseService.saveSelections(req.shortlist!, dto.coderIds);
  }
}
