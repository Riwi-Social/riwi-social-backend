import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Role } from '../../shared/enums/domain.enums.js';
import {
  BulkUploadFailureResponseDto,
  BulkUploadSuccessResponseDto,
} from './dto/bulk-upload-response.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UsersService } from './users.service.js';

const MAX_CSV_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_CSV_MIMES = new Set([
  'text/csv',
  'application/csv',
  'text/plain',
  'application/vnd.ms-excel',
]);

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'List all users (Admin only)' })
  @ApiOkResponse({ description: 'Users listed successfully' })
  findAll() {
    return this.usersService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Create a single user (Admin only)' })
  @ApiBody({ type: CreateUserDto })
  @ApiCreatedResponse({ description: 'User created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input or missing tlArea' })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  create(@Body() dto: CreateUserDto) {
    return this.usersService.createUser(dto);
  }

  @Post('bulk-upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_CSV_BYTES },
      fileFilter: (_req, file, cb) => {
        const isCsvName = file.originalname.toLowerCase().endsWith('.csv');
        const isCsvMime = ALLOWED_CSV_MIMES.has(file.mimetype.toLowerCase());

        if (!isCsvName && !isCsvMime) {
          return cb(
            new BadRequestException('Uploaded file must be a valid .csv file.'),
            false,
          );
        }

        cb(null, true);
      },
    }),
  )
  @ApiOperation({
    summary: 'Bulk upload users via CSV in an atomic transaction (Admin only)',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description:
            'CSV file with headers: fullName,email,role,documentNumber,tlArea,academicGroupId',
        },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'All CSV users created atomically',
    type: BulkUploadSuccessResponseDto,
  })
  @ApiResponse({
    status: 422,
    description: 'Validation or duplicate errors; no users were created',
    type: BulkUploadFailureResponseDto,
  })
  bulkUpload(@UploadedFile() file?: Express.Multer.File) {
    if (!file || !file.buffer) {
      throw new BadRequestException('CSV file is required under field "file".');
    }

    return this.usersService.bulkUploadCsv(file.buffer);
  }
}
