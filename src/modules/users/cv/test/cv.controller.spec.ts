import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PdfGeneratorService } from '../../../../integrations/pdf/pdf-generator.service.js';
import { Role, UserStatus } from '../../../../shared/enums/domain.enums.js';
import { CvAccessGuard } from '../cv-access.guard.js';
import { CvController } from '../cv.controller.js';
import { CvService } from '../cv.service.js';
import { CV_DATA_PORT } from '../ports/cv-data.port.js';

const OWNER_ID = '11111111-1111-4111-8111-111111111111';
const jwt = new JwtService({ secret: 'test-secret' });

describe('GET /users/:id/cv', () => {
  let app: INestApplication;
  const findProfile = vi.fn();

  beforeAll(async () => {
    findProfile.mockResolvedValue({
      fullName: 'María Peña',
      githubUrl: null,
      linkedinUrl: null,
      bioEs: 'Hola',
      bioEn: null,
      avatarUrl: null,
      skills: ['TypeScript'],
      projects: [],
      badges: [],
    });
    const moduleRef = await Test.createTestingModule({
      controllers: [CvController],
      providers: [
        CvService,
        CvAccessGuard,
        PdfGeneratorService,
        { provide: JwtService, useValue: jwt },
        {
          provide: CV_DATA_PORT,
          useValue: { findProfile, findShortlistGrant: vi.fn() },
        },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const token = () =>
    jwt.signAsync({
      sub: OWNER_ID,
      role: Role.CODER,
      status: UserStatus.ACTIVE,
    });

  it('returns a downloadable PDF with the expected headers', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/users/${OWNER_ID}/cv?lang=en`)
      .set('Authorization', `Bearer ${await token()}`)
      .buffer(true)
      .parse((r, cb) => {
        const chunks: Buffer[] = [];
        r.on('data', (c: Buffer) => chunks.push(c));
        r.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);

    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="cv-maria-pena-en.pdf"',
    );
    expect((res.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('defaults to Spanish when lang is omitted', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/users/${OWNER_ID}/cv`)
      .set('Authorization', `Bearer ${await token()}`)
      .expect(200);
    expect(res.headers['content-disposition']).toContain('-es.pdf');
  });

  it('rejects an invalid lang with 400', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/users/${OWNER_ID}/cv?lang=fr`)
      .set('Authorization', `Bearer ${await token()}`)
      .expect(400);
  });

  it('returns 401 without credentials', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/users/${OWNER_ID}/cv`)
      .expect(401);
  });

  it('returns 403 for another CODER', async () => {
    const other = await jwt.signAsync({
      sub: '22222222-2222-4222-8222-222222222222',
      role: Role.CODER,
      status: UserStatus.ACTIVE,
    });
    await request(app.getHttpServer())
      .get(`/api/v1/users/${OWNER_ID}/cv`)
      .set('Authorization', `Bearer ${other}`)
      .expect(403);
  });
});
