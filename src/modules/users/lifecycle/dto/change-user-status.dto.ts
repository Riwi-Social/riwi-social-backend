import { ApiProperty } from '@nestjs/swagger';
import { Equals } from 'class-validator';
import { UserStatus } from '../../../../shared/enums/domain.enums.js';

export class ChangeUserStatusDto {
  @ApiProperty({ enum: [UserStatus.INACTIVE], example: UserStatus.INACTIVE })
  @Equals(UserStatus.INACTIVE)
  status!: UserStatus.INACTIVE;
}
