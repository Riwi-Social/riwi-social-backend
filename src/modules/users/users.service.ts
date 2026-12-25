import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { Role, TlArea, UserStatus } from '../../shared/enums/domain.enums.js';
import type {
  BulkUploadRowErrorDto,
  BulkUploadSuccessResponseDto,
} from './dto/bulk-upload-response.dto.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import {
  USERS_REPOSITORY_PORT,
  type CreatedUserRecord,
  type CreateUserPersistenceInput,
  type UsersRepositoryPort,
} from './ports/users.repository.port.js';

const BCRYPT_SALT_ROUNDS = 10;
const MAX_BULK_ROWS = 200;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const REQUIRED_CSV_HEADERS = [
  'fullName',
  'email',
  'role',
  'documentNumber',
] as const;

interface ParsedCsvRow {
  rowNumber: number;
  fullName: string;
  email: string;
  role: string;
  documentNumber: string;
  tlArea: string;
  academicGroupId: string;
}

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY_PORT)
    private readonly usersRepository: UsersRepositoryPort,
  ) {}

  async findAll(): Promise<CreatedUserRecord[]> {
    return this.usersRepository.findAll();
  }

  async createUser(dto: CreateUserDto): Promise<CreatedUserRecord> {
    const email = dto.email.trim().toLowerCase();

    const existingEmails = await this.usersRepository.findExistingEmails([
      email,
    ]);
    if (existingEmails.includes(email)) {
      throw new ConflictException(`Email "${email}" is already registered.`);
    }

    const tlArea = this.resolveTlArea(dto.role, dto.tlArea ?? null);
    if (dto.role === Role.TL && !tlArea) {
      throw new BadRequestException('tlArea is required when role is TL.');
    }

    const academicGroupId = dto.academicGroupId ?? null;
    if (academicGroupId) {
      const existingGroups =
        await this.usersRepository.findExistingAcademicGroupIds([
          academicGroupId,
        ]);
      if (!existingGroups.includes(academicGroupId)) {
        throw new BadRequestException(
          `Academic group "${academicGroupId}" does not exist.`,
        );
      }
    }

    const passwordHash = await bcrypt.hash(
      dto.documentNumber.trim(),
      BCRYPT_SALT_ROUNDS,
    );

    return this.usersRepository.createOne({
      fullName: dto.fullName.trim(),
      email,
      passwordHash,
      role: dto.role,
      tlArea,
      status: UserStatus.ACTIVE,
      academicGroupId,
    });
  }

  async bulkUploadCsv(
    fileBuffer: Buffer,
  ): Promise<BulkUploadSuccessResponseDto> {
    const rawContent = fileBuffer.toString('utf-8').replace(/^\uFEFF/, '');
    const lines = rawContent
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (lines.length < 2) {
      throw new UnprocessableEntityException({
        message: 'Bulk upload failed. No users were created.',
        errors: [
          {
            row: 1,
            field: 'csv',
            value: '',
            reason:
              'CSV file must include a header row and at least one data row.',
          },
        ] satisfies BulkUploadRowErrorDto[],
      });
    }

    const headers = this.splitCsvLine(lines[0]);
    const normalizedHeaders = headers.map((h) => this.normalizeHeader(h));
    const missingHeaders = REQUIRED_CSV_HEADERS.filter(
      (required) => !normalizedHeaders.includes(this.normalizeHeader(required)),
    );
    if (missingHeaders.length > 0) {
      throw new UnprocessableEntityException({
        message: 'Bulk upload failed. No users were created.',
        errors: [
          {
            row: 1,
            field: 'csv',
            value: headers.join(','),
            reason: `Missing required CSV headers: ${missingHeaders.join(', ')}.`,
          },
        ] satisfies BulkUploadRowErrorDto[],
      });
    }

    const dataLines = lines.slice(1);
    if (dataLines.length > MAX_BULK_ROWS) {
      throw new UnprocessableEntityException({
        message: 'Bulk upload failed. No users were created.',
        errors: [
          {
            row: 1,
            field: 'csv',
            value: String(dataLines.length),
            reason: `CSV exceeds maximum limit of ${MAX_BULK_ROWS} users per upload.`,
          },
        ] satisfies BulkUploadRowErrorDto[],
      });
    }

    const parsedRows = this.parseRows(headers, dataLines);
    const errors: BulkUploadRowErrorDto[] = [];
    const seenEmails = new Set<string>();
    const candidateEmails: string[] = [];
    const candidateGroupIds: string[] = [];

    const validDrafts: Array<{
      rowNumber: number;
      fullName: string;
      email: string;
      role: Role;
      documentNumber: string;
      tlArea: TlArea | null;
      academicGroupId: string | null;
    }> = [];

    const roleValues = Object.values(Role) as string[];
    const tlAreaValues = Object.values(TlArea) as string[];

    for (const row of parsedRows) {
      let rowHasError = false;

      // fullName
      if (row.fullName.length < 2 || row.fullName.length > 150) {
        errors.push({
          row: row.rowNumber,
          field: 'fullName',
          value: row.fullName,
          reason: 'fullName must be between 2 and 150 characters.',
        });
        rowHasError = true;
      }

      // email
      const normalizedEmail = row.email.trim().toLowerCase();
      if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 180) {
        errors.push({
          row: row.rowNumber,
          field: 'email',
          value: row.email,
          reason: 'Invalid email format or exceeds 180 characters.',
        });
        rowHasError = true;
      } else if (seenEmails.has(normalizedEmail)) {
        errors.push({
          row: row.rowNumber,
          field: 'email',
          value: normalizedEmail,
          reason: 'Duplicate email within CSV file.',
        });
        rowHasError = true;
      } else {
        seenEmails.add(normalizedEmail);
        candidateEmails.push(normalizedEmail);
      }

      // role (normalizado a mayúsculas)
      const normalizedRole = row.role.trim().toUpperCase();
      let role: Role | null = null;
      if (!roleValues.includes(normalizedRole)) {
        errors.push({
          row: row.rowNumber,
          field: 'role',
          value: row.role,
          reason: `Invalid role. Allowed values: ${roleValues.join(', ')}.`,
        });
        rowHasError = true;
      } else {
        role = normalizedRole as Role;
      }

      // documentNumber (se usa como contraseña provisional)
      if (row.documentNumber.length < 8 || row.documentNumber.length > 10) {
        errors.push({
          row: row.rowNumber,
          field: 'documentNumber',
          value: row.documentNumber,
          reason: 'documentNumber must be between 8 and 10 characters.',
        });
        rowHasError = true;
      }

      // tlArea (normalizado a mayúsculas si viene informado)
      let resolvedTlArea: TlArea | null = null;
      const normalizedTlArea = row.tlArea.trim().toUpperCase();
      if (role === Role.TL) {
        if (!normalizedTlArea || !tlAreaValues.includes(normalizedTlArea)) {
          errors.push({
            row: row.rowNumber,
            field: 'tlArea',
            value: row.tlArea,
            reason: `tlArea is required for role TL. Allowed values: ${tlAreaValues.join(', ')}.`,
          });
          rowHasError = true;
        } else {
          resolvedTlArea = normalizedTlArea as TlArea;
        }
      }

      let academicGroupId: string | null = null;
      if (row.academicGroupId.length > 0) {
        if (!UUID_REGEX.test(row.academicGroupId)) {
          errors.push({
            row: row.rowNumber,
            field: 'academicGroupId',
            value: row.academicGroupId,
            reason: 'academicGroupId must be a valid UUID.',
          });
          rowHasError = true;
        } else {
          academicGroupId = row.academicGroupId;
          candidateGroupIds.push(academicGroupId);
        }
      }

      if (!rowHasError && role) {
        validDrafts.push({
          rowNumber: row.rowNumber,
          fullName: row.fullName,
          email: normalizedEmail,
          role,
          documentNumber: row.documentNumber,
          tlArea: resolvedTlArea,
          academicGroupId,
        });
      }
    }

    // Validación en bloque contra BD (correos y grupos académicos)
    const [existingEmails, existingGroupIds] = await Promise.all([
      this.usersRepository.findExistingEmails(candidateEmails),
      this.usersRepository.findExistingAcademicGroupIds(candidateGroupIds),
    ]);

    const existingEmailSet = new Set(existingEmails);
    const existingGroupSet = new Set(existingGroupIds);

    for (const draft of validDrafts) {
      if (existingEmailSet.has(draft.email)) {
        errors.push({
          row: draft.rowNumber,
          field: 'email',
          value: draft.email,
          reason: 'Email already exists in database.',
        });
      }
      if (
        draft.academicGroupId &&
        !existingGroupSet.has(draft.academicGroupId)
      ) {
        errors.push({
          row: draft.rowNumber,
          field: 'academicGroupId',
          value: draft.academicGroupId,
          reason: 'Academic group does not exist.',
        });
      }
    }

    if (errors.length > 0) {
      throw new UnprocessableEntityException({
        message: 'Bulk upload failed. No users were created.',
        errors: errors.sort((a, b) => a.row - b.row),
      });
    }

    const persistenceInputs: CreateUserPersistenceInput[] = await Promise.all(
      validDrafts.map(async (draft) => ({
        fullName: draft.fullName,
        email: draft.email,
        passwordHash: await bcrypt.hash(
          draft.documentNumber,
          BCRYPT_SALT_ROUNDS,
        ),
        role: draft.role,
        tlArea: draft.tlArea,
        status: UserStatus.ACTIVE,
        academicGroupId: draft.academicGroupId,
      })),
    );

    const createdUsers =
      await this.usersRepository.createManyAtomic(persistenceInputs);

    return {
      createdCount: createdUsers.length,
      users: createdUsers.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        tlArea: user.tlArea,
        status: user.status,
        academicGroupId: user.academicGroupId,
      })),
    };
  }

  private resolveTlArea(role: Role, tlArea: TlArea | null): TlArea | null {
    return role === Role.TL ? tlArea : null;
  }

  private normalizeHeader(header: string): string {
    return header.trim().toLowerCase().replaceAll('_', '').replaceAll(' ', '');
  }

  private parseRows(headers: string[], dataLines: string[]): ParsedCsvRow[] {
    const normalizedHeaders = headers.map((h) => this.normalizeHeader(h));
    const indexOf = (name: string) =>
      normalizedHeaders.indexOf(this.normalizeHeader(name));

    const fullNameIdx = indexOf('fullName');
    const emailIdx = indexOf('email');
    const roleIdx = indexOf('role');
    const documentNumberIdx = indexOf('documentNumber');
    const tlAreaIdx = indexOf('tlArea');
    const groupIdx = indexOf('academicGroupId');

    return dataLines.map((line, idx) => {
      const cols = this.splitCsvLine(line);
      return {
        rowNumber: idx + 2,
        fullName: fullNameIdx >= 0 ? (cols[fullNameIdx] ?? '').trim() : '',
        email: emailIdx >= 0 ? (cols[emailIdx] ?? '').trim() : '',
        role: roleIdx >= 0 ? (cols[roleIdx] ?? '').trim() : '',
        documentNumber:
          documentNumberIdx >= 0 ? (cols[documentNumberIdx] ?? '').trim() : '',
        tlArea: tlAreaIdx >= 0 ? (cols[tlAreaIdx] ?? '').trim() : '',
        academicGroupId: groupIdx >= 0 ? (cols[groupIdx] ?? '').trim() : '',
      };
    });
  }

  private splitCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  }
}
